import 'dotenv/config';
import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import type { NextFunction, Request, Response } from 'express';
import { auth } from '../../lib/auth';
import { PORTAL_TYPES, ROLES, USER_STATUSES } from '../../shared/constants/roles';
import { authenticateSession } from '../../shared/middleware/auth.middleware';
import { requireRole } from '../../shared/middleware/rbac.middleware';
import { AppError } from '../../shared/utils/AppError';
import {
  getAssignedStudentCount,
  getMentorDashboardSummary,
  getNextSupervisionVisit,
  getPendingWeeklyReportsCount,
} from './mentor.service';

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
    const req = { headers: {} } as Request;
    let passedError: unknown = null;

    try {
      await authenticateSession(req, {} as Response, ((err?: unknown) => {
        passedError = err ?? null;
      }) as NextFunction);

      assert.ok(passedError instanceof AppError);
      assert.equal(passedError.statusCode, 401);
      assert.equal(passedError.code, 'UNAUTHENTICATED');
    } finally {
      getSessionMock.mock.restore();
    }
  });

  it('rejects non-MENTOR users with 403 FORBIDDEN', () => {
    const guard = requireRole([ROLES.MENTOR]);
    const req = {
      user: {
        id: 'stu-1',
        name: 'Test Student',
        email: 'student@dbu.edu.et',
        identifier: 'UGR/0001/14',
        role: ROLES.STUDENT,
        portalType: PORTAL_TYPES.INSIDER,
        status: USER_STATUSES.ACTIVE,
        phoneNumber: null,
        companyId: null,
      },
    } as Request;
    let passedError: unknown = null;

    guard(req, {} as Response, ((err?: unknown) => {
      passedError = err ?? null;
    }) as NextFunction);

    assert.ok(passedError instanceof AppError);
    assert.equal(passedError.statusCode, 403);
    assert.equal(passedError.code, 'FORBIDDEN');
  });

  it('allows authenticated MENTOR users and attaches req.user', async () => {
    const getSessionMock = mock.method(auth.api, 'getSession', async () => ({
      user: {
        id: 'mentor-1',
        name: 'Dr Samuel Abera',
        email: 'samuel@dbu.edu.et',
        identifier: 'STAFF/001/26',
        role: ROLES.MENTOR,
        portalType: PORTAL_TYPES.INSIDER,
        status: USER_STATUSES.ACTIVE,
        phoneNumber: null,
        companyId: null,
      },
      session: {
        id: 'sess-2',
        token: 'tok-2',
        expiresAt: new Date(Date.now() + 60000),
        userId: 'mentor-1',
      },
    }) as never);
    const req = { headers: {} } as Request;
    let authError: unknown = null;

    try {
      await authenticateSession(req, {} as Response, ((err?: unknown) => {
        authError = err ?? null;
      }) as NextFunction);

      assert.equal(authError, null);
      assert.equal(req.user?.id, 'mentor-1');
      assert.equal(req.user?.role, ROLES.MENTOR);

      let roleError: unknown = null;
      requireRole([ROLES.MENTOR])(req, {} as Response, ((err?: unknown) => {
        roleError = err ?? null;
      }) as NextFunction);
      assert.equal(roleError, null);
    } finally {
      getSessionMock.mock.restore();
    }
  });
});
