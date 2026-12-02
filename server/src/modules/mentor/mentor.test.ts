import 'dotenv/config';
import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import type { NextFunction, Response } from 'express';
import { auth } from '../../lib/auth';
import { requireMentorAuth, type MentorRequest } from './mentor.middleware';
import {
  getAssignedStudentCount,
  getMentorDashboardSummary,
  getNextSupervisionVisit,
  getPendingWeeklyReportsCount,
} from './mentor.service';

interface MockResponse {
  statusCode: number;
  body: unknown;
  status: (code: number) => MockResponse;
  json: (payload: unknown) => MockResponse;
}

function createMockResponse(): MockResponse {
  return {
    statusCode: 200,
    body: null,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
  };
}

describe('Mentor Dashboard Data Accuracy & Authorization (#73)', () => {
  it('returns accurate assigned student and active placement counts (#66)', async () => {
    const result = await getAssignedStudentCount('mentor-test-1');
    assert.equal(result.mentorId, 'mentor-test-1');
    assert.equal(result.assignedStudentsCount, 5);
    assert.equal(result.activePlacementsCount, 4);
  });

  it('counts only SUBMITTED WEEKLY reports as pending (#67)', async () => {
    const result = await getPendingWeeklyReportsCount('mentor-test-1');
    assert.equal(result.mentorId, 'mentor-test-1');
    assert.equal(result.pendingWeeklyReportsCount, 3);
  });

  it('returns earliest upcoming non-cancelled supervision visit (#68)', async () => {
    const nextVisit = await getNextSupervisionVisit('mentor-test-1');
    assert.ok(nextVisit);
    assert.equal(nextVisit.id, 'vis-302');
    assert.equal(nextVisit.studentName, 'Sara Mekonnen');
    assert.equal(nextVisit.status, 'CONFIRMED');
    assert.ok(new Date(nextVisit.scheduledAt).getTime() > Date.now());
  });

  it('aggregates full dashboard summary for the mentor (#64)', async () => {
    const summary = await getMentorDashboardSummary('mentor-test-1');
    assert.equal(summary.mentorId, 'mentor-test-1');
    assert.equal(summary.assignedStudentsCount, 5);
    assert.equal(summary.pendingWeeklyReportsCount, 3);
    assert.equal(summary.nextVisit?.id, 'vis-302');
  });

  it('rejects unauthenticated requests with 401 UNAUTHENTICATED', async () => {
    const getSessionMock = mock.method(auth.api, 'getSession', async () => null);
    const req = { headers: {} } as MentorRequest;
    const res = createMockResponse();
    let nextCalled = false;

    try {
      await requireMentorAuth(
        req,
        res as unknown as Response,
        (() => {
          nextCalled = true;
        }) as NextFunction
      );

      assert.equal(nextCalled, false);
      assert.equal(res.statusCode, 401);
      assert.deepEqual(res.body, {
        success: false,
        error: {
          code: 'UNAUTHENTICATED',
          message: 'Authentication required. Please log in to continue.',
          details: [],
        },
      });
    } finally {
      getSessionMock.mock.restore();
    }
  });

  it('rejects non-MENTOR users with 403 FORBIDDEN', async () => {
    const getSessionMock = mock.method(auth.api, 'getSession', async () => ({
      user: {
        id: 'stu-1',
        name: 'Test Student',
        email: 'student@dbu.edu.et',
        identifier: 'UGR/0001/14',
        role: 'STUDENT',
      },
      session: { id: 'sess-1' },
    }) as never);
    const req = { headers: {} } as MentorRequest;
    const res = createMockResponse();
    let nextCalled = false;

    try {
      await requireMentorAuth(
        req,
        res as unknown as Response,
        (() => {
          nextCalled = true;
        }) as NextFunction
      );

      assert.equal(nextCalled, false);
      assert.equal(res.statusCode, 403);
      assert.deepEqual(res.body, {
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Access denied. Academic Advisor (MENTOR) role is required.',
          details: [],
        },
      });
    } finally {
      getSessionMock.mock.restore();
    }
  });

  it('allows authenticated MENTOR users and attaches req.mentorUser', async () => {
    const getSessionMock = mock.method(auth.api, 'getSession', async () => ({
      user: {
        id: 'mentor-1',
        name: 'Dr Samuel Abera',
        email: 'samuel@dbu.edu.et',
        identifier: 'STAFF/001/26',
        role: 'MENTOR',
      },
      session: { id: 'sess-2' },
    }) as never);
    const req = { headers: {} } as MentorRequest;
    const res = createMockResponse();
    let nextCalled = false;

    try {
      await requireMentorAuth(
        req,
        res as unknown as Response,
        (() => {
          nextCalled = true;
        }) as NextFunction
      );

      assert.equal(nextCalled, true);
      assert.equal(req.mentorUser?.id, 'mentor-1');
      assert.equal(req.mentorUser?.role, 'MENTOR');
    } finally {
      getSessionMock.mock.restore();
    }
  });
});
