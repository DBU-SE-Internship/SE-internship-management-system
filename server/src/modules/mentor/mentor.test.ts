import 'dotenv/config';
import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../../config/prisma';
import { auth } from '../../lib/auth';
import { PORTAL_TYPES, ROLES, USER_STATUSES } from '../../shared/constants/roles';
import { authenticateSession } from '../../shared/middleware/auth.middleware';
import { requireRole } from '../../shared/middleware/rbac.middleware';
import { AppError } from '../../shared/utils/AppError';
import { getMentorAttendanceOverview } from './mentor-attendance.service';
import {
  addReportComment,
  listMentorReports,
  reviewMentorReport,
  signOrSubmitFinalReport,
} from './mentor-reports.service';
import {
  completeSupervisionVisit,
  createSupervisionVisit,
  getAssignedStudentCount,
  getMentorDashboardSummary,
  getNextSupervisionVisit,
  getPendingWeeklyReportsCount,
  getStudentProgressDetail,
  getStudentProgressOverview,
  listSupervisionVisits,
  requestAdditionalProgressInfo,
  submitProgressFeedback,
  updateSupervisionVisit,
} from './mentor.service';

const futureVisitDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);

function stubPrismaDelegate(
  key: 'placement' | 'supervisionVisit' | 'attendance',
  stub: Record<string, unknown>
): () => void {
  Object.defineProperty(prisma, key, {
    value: stub,
    configurable: true,
    writable: true,
  });
  return () => {
    delete (prisma as unknown as Record<string, unknown>)[key];
  };
}

function buildFakePlacement(overrides: Partial<{
  id: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  companyName: string;
  supervisorName: string;
  status: string;
  hasTask: boolean;
  daysAgo: number;
  evalScore: number;
}> = {}) {
  const daysAgo = overrides.daysAgo ?? 2;
  const submittedAt = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);

  return {
    id: overrides.id ?? 'plc-1',
    studentId: overrides.studentId ?? 'stu-01',
    status: overrides.status ?? 'ACTIVE',
    student: {
      id: overrides.studentId ?? 'stu-01',
      name: overrides.studentName ?? 'Abebe Bikila',
      identifier: overrides.studentIdentifier ?? 'UGR/1401/14',
    },
    company: {
      name: overrides.companyName ?? 'Ethio Telecom IT Division',
    },
    supervisor: {
      id: 'sup-01',
      name: overrides.supervisorName ?? 'Dawit Tadesse',
    },
    supervisorTasks: overrides.hasTask === false
      ? []
      : [
          {
            id: `task-${overrides.studentId ?? 'stu-01'}`,
            title: 'Implemented REST endpoint',
            projectName: 'Backend',
            taskType: 'TASK',
            maxScore: 100,
            status: 'REVIEWED',
            updatedAt: submittedAt,
            submissions: [
              {
                submittedAt,
                status: 'APPROVED',
                submissionText: 'Completed endpoint and unit tests.',
                repositoryUrl: null,
                liveDemoUrl: null,
              },
            ],
            evaluation: {
              id: `eval-${overrides.studentId ?? 'stu-01'}`,
              awardedScore: overrides.evalScore ?? 90,
              feedback: 'Good work',
              evaluatedAt: submittedAt,
            },
          },
        ],
    supervisorEvaluations: [],
  };
}

describe('Mentor Dashboard Data Accuracy & Authorization (#73)', () => {
  it('returns accurate assigned student and active placement counts (#66)', async () => {
    const restore = stubPrismaDelegate('placement', {
      findMany: async () => [
        { studentId: 'stu-01', status: 'ACTIVE' },
        { studentId: 'stu-02', status: 'ASSIGNED' },
        { studentId: 'stu-03', status: 'COMPLETED' },
      ],
    });

    try {
      const result = await getAssignedStudentCount('mentor-test-1');
      assert.equal(result.mentorId, 'mentor-test-1');
      assert.equal(result.assignedStudentsCount, 3);
      assert.equal(result.activePlacementsCount, 2);
    } finally {
      restore();
    }
  });

  it('returns pending weekly reports count (#67)', async () => {
    const restore = stubPrismaDelegate('placement', {
      findMany: async () => [{ studentId: 'stu-01' }],
    });

    try {
      const result = await getPendingWeeklyReportsCount('mentor-test-1');
      assert.equal(result.mentorId, 'mentor-test-1');
      assert.equal(result.pendingWeeklyReportsCount, 0);
    } finally {
      restore();
    }
  });

  it('returns earliest upcoming non-cancelled supervision visit (#68)', async () => {
    const restore = stubPrismaDelegate('supervisionVisit', {
      findMany: async () => [
        {
          id: 'vis-302',
          mentorId: 'mentor-test-1',
          scheduledAt: futureVisitDate,
          purpose: 'Midterm check',
          location: 'CBE Tech Hub',
          status: 'CONFIRMED',
          student: { id: 'stu-02', name: 'Sara Mekonnen', identifier: 'UGR/1428/14' },
          placement: { company: { name: 'CBE' } },
          supervisor: { name: 'Tigist Hailu' },
        },
      ],
    });

    try {
      const nextVisit = await getNextSupervisionVisit('mentor-test-1');
      assert.ok(nextVisit);
      assert.equal(nextVisit.id, 'vis-302');
      assert.equal(nextVisit.studentName, 'Sara Mekonnen');
      assert.equal(nextVisit.status, 'CONFIRMED');
      assert.ok(new Date(nextVisit.scheduledAt).getTime() > Date.now());
    } finally {
      restore();
    }
  });

  it('aggregates full dashboard summary for the mentor (#64)', async () => {
    const restorePlacement = stubPrismaDelegate('placement', {
      findMany: async () => [{ studentId: 'stu-01', status: 'ACTIVE' }],
    });
    const restoreVisit = stubPrismaDelegate('supervisionVisit', {
      findMany: async () => [],
    });

    try {
      const summary = await getMentorDashboardSummary('mentor-test-1');
      assert.equal(summary.mentorId, 'mentor-test-1');
      assert.equal(summary.assignedStudentsCount, 1);
      assert.equal(summary.pendingWeeklyReportsCount, 0);
      assert.equal(summary.nextVisit, null);
    } finally {
      restorePlacement();
      restoreVisit();
    }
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
    } finally {
      getSessionMock.mock.restore();
    }
  });
});

describe('Mentor Progress Monitoring, Feedback & Accuracy (#74 / #83)', () => {
  it('returns progress overview and flags DELAYED and INSUFFICIENT students (#75, #78)', async () => {
    const restore = stubPrismaDelegate('placement', {
      findMany: async () => [
        buildFakePlacement({ studentId: 'stu-01', daysAgo: 2, evalScore: 90 }),
        buildFakePlacement({ studentId: 'stu-03', daysAgo: 15, evalScore: 50 }),
        buildFakePlacement({ studentId: 'stu-04', hasTask: false }),
      ],
    });

    try {
      const all = await getStudentProgressOverview('mentor-test-1');
      assert.equal(all.length, 3);

      const delayed = await getStudentProgressOverview('mentor-test-1', {
        status: 'DELAYED',
      });
      assert.ok(delayed.some((s) => s.studentId === 'stu-03'));

      const insufficient = await getStudentProgressOverview('mentor-test-1', {
        status: 'INSUFFICIENT',
      });
      assert.ok(insufficient.some((s) => s.studentId === 'stu-04'));
    } finally {
      restore();
    }
  });

  it('retrieves activities and supervisor updates for an assigned student (#76, #77)', async () => {
    const restore = stubPrismaDelegate('placement', {
      findFirst: async () => buildFakePlacement({ studentId: 'stu-01' }),
    });

    try {
      const detail = await getStudentProgressDetail('mentor-test-1', 'stu-01');
      assert.equal(detail.studentId, 'stu-01');
      assert.ok(detail.activities.length > 0);
      assert.ok(detail.supervisorUpdates.length > 0);
    } finally {
      restore();
    }
  });

  it('throws 404 NOT_FOUND for an unassigned or unknown student', async () => {
    const restore = stubPrismaDelegate('placement', {
      findFirst: async () => null,
    });

    try {
      await assert.rejects(
        () => getStudentProgressDetail('mentor-test-1', 'unknown-stu'),
        (err: unknown) => err instanceof AppError && err.statusCode === 404
      );
    } finally {
      restore();
    }
  });

  it('persists mentor progress feedback and additional info requests (#79, #80)', async () => {
    const restore = stubPrismaDelegate('placement', {
      findFirst: async () => buildFakePlacement({ studentId: 'stu-02' }),
    });

    try {
      const feedback = await submitProgressFeedback(
        'mentor-test-1',
        'Dr Samuel',
        'stu-02',
        { comment: 'Great UI progress this week.', rating: 'EXCELLENT' }
      );
      assert.equal(feedback.rating, 'EXCELLENT');

      const infoReq = await requestAdditionalProgressInfo(
        'mentor-test-1',
        'Dr Samuel',
        'stu-02',
        { target: 'SUPERVISOR', message: 'Please share initial onboarding tasks.' }
      );
      assert.equal(infoReq.target, 'SUPERVISOR');

      const detail = await getStudentProgressDetail('mentor-test-1', 'stu-02');
      assert.ok(detail.feedbackHistory.some((f) => f.id === feedback.id));
      assert.ok(detail.infoRequests.some((r) => r.id === infoReq.id));
    } finally {
      restore();
    }
  });
});

describe('Mentor Supervision Visit Management (FR-7)', () => {
  const sampleVisitRecord = {
    id: 'vis-101',
    placementId: 'plc-1',
    mentorId: 'mentor-test-1',
    supervisorId: 'sup-01',
    scheduledAt: futureVisitDate,
    purpose: 'Mid-internship workplace review',
    location: 'Ethio Telecom HQ',
    status: 'SCHEDULED',
    supervisorNote: null,
    proposedRescheduleAt: null,
    respondedAt: null,
    observations: null,
    recommendations: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    student: { id: 'stu-01', name: 'Abebe Bikila', identifier: 'UGR/1401/14' },
    placement: { company: { name: 'Ethio Telecom IT Division' } },
    supervisor: { name: 'Dawit Tadesse' },
  };

  it('schedules a new supervision visit for an assigned student (FR-7.1 - FR-7.4)', async () => {
    const restorePlacement = stubPrismaDelegate('placement', {
      findFirst: async () => ({
        id: 'plc-1',
        studentId: 'stu-01',
        supervisorId: 'sup-01',
      }),
    });
    const restoreVisit = stubPrismaDelegate('supervisionVisit', {
      create: async () => sampleVisitRecord,
    });

    try {
      const created = await createSupervisionVisit('mentor-test-1', {
        studentId: 'stu-01',
        scheduledAt: futureVisitDate.toISOString(),
        purpose: 'Mid-internship workplace review',
        location: 'Ethio Telecom HQ',
      });
      assert.equal(created.id, 'vis-101');
      assert.equal(created.status, 'SCHEDULED');
      assert.equal(created.supervisorName, 'Dawit Tadesse');
    } finally {
      restorePlacement();
      restoreVisit();
    }
  });

  it('rejects scheduling in the past or when no supervisor is assigned', async () => {
    await assert.rejects(
      () =>
        createSupervisionVisit('mentor-test-1', {
          studentId: 'stu-01',
          scheduledAt: new Date(Date.now() - 60_000).toISOString(),
          purpose: 'Past visit',
          location: 'HQ',
        }),
      (err: unknown) => err instanceof AppError && err.statusCode === 400
    );

    const restorePlacement = stubPrismaDelegate('placement', {
      findFirst: async () => ({
        id: 'plc-1',
        studentId: 'stu-01',
        supervisorId: null,
      }),
    });
    try {
      await assert.rejects(
        () =>
          createSupervisionVisit('mentor-test-1', {
            studentId: 'stu-01',
            scheduledAt: futureVisitDate.toISOString(),
            purpose: 'Missing supervisor check',
            location: 'HQ',
          }),
        (err: unknown) => err instanceof AppError && err.statusCode === 400
      );
    } finally {
      restorePlacement();
    }
  });

  it('lists visits, reschedules/cancels, and records completion observations (FR-7.6 - FR-7.10)', async () => {
    let currentStatus = 'SCHEDULED';
    const restoreVisit = stubPrismaDelegate('supervisionVisit', {
      findMany: async () => [sampleVisitRecord],
      findFirst: async () => ({ id: 'vis-101', status: currentStatus }),
      update: async ({ data }: { data: Record<string, unknown> }) => ({
        ...sampleVisitRecord,
        ...data,
      }),
    });

    try {
      const visits = await listSupervisionVisits('mentor-test-1');
      assert.equal(visits.length, 1);

      const rescheduled = await updateSupervisionVisit('mentor-test-1', 'vis-101', {
        action: 'RESCHEDULE',
        scheduledAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
      });
      assert.equal(rescheduled.status, 'SCHEDULED');

      await assert.rejects(
        () =>
          completeSupervisionVisit('mentor-test-1', 'vis-101', {
            observations: 'Attempted before confirmation.',
            recommendations: 'Should fail.',
          }),
        (err: unknown) => err instanceof AppError && err.code === 'INVALID_STATE'
      );

      currentStatus = 'CONFIRMED';
      const completed = await completeSupervisionVisit('mentor-test-1', 'vis-101', {
        observations: 'Student is integrating well with the backend team.',
        recommendations: 'Continue weekly API code reviews.',
      });
      assert.equal(completed.status, 'COMPLETED');
      assert.ok(completed.observations?.includes('backend team'));
    } finally {
      restoreVisit();
    }
  });
});

describe('Mentor Attendance Monitoring (FR-5)', () => {
  it('computes weekly/monthly summaries and flags repeated absences & lateness (FR-5.1 - FR-5.5)', async () => {
    const today = new Date();
    const restorePlacement = stubPrismaDelegate('placement', {
      findMany: async () => [
        {
          id: 'plc-2',
          student: { id: 'stu-02', name: 'Sara Mekonnen', identifier: 'UGR/1428/14' },
          company: { name: 'Commercial Bank of Ethiopia - Tech Hub' },
          supervisor: { id: 'sup-02', name: 'Tigist Hailu' },
        },
      ],
    });
    const restoreAttendance = stubPrismaDelegate('attendance', {
      findMany: async () => [
        {
          id: 'att-1',
          placementId: 'plc-2',
          studentId: 'stu-02',
          date: today,
          status: 'ABSENT',
          remark: 'Unexcused absence',
          student: { id: 'stu-02', name: 'Sara Mekonnen', identifier: 'UGR/1428/14' },
          placement: { company: { name: 'Commercial Bank of Ethiopia - Tech Hub' } },
          supervisor: { id: 'sup-02', name: 'Tigist Hailu' },
        },
        {
          id: 'att-2',
          placementId: 'plc-2',
          studentId: 'stu-02',
          date: today,
          status: 'ABSENT',
          remark: null,
          student: { id: 'stu-02', name: 'Sara Mekonnen', identifier: 'UGR/1428/14' },
          placement: { company: { name: 'Commercial Bank of Ethiopia - Tech Hub' } },
          supervisor: { id: 'sup-02', name: 'Tigist Hailu' },
        },
        {
          id: 'att-3',
          placementId: 'plc-2',
          studentId: 'stu-02',
          date: today,
          status: 'ABSENT',
          remark: null,
          student: { id: 'stu-02', name: 'Sara Mekonnen', identifier: 'UGR/1428/14' },
          placement: { company: { name: 'Commercial Bank of Ethiopia - Tech Hub' } },
          supervisor: { id: 'sup-02', name: 'Tigist Hailu' },
        },
        {
          id: 'att-4',
          placementId: 'plc-2',
          studentId: 'stu-02',
          date: today,
          status: 'PRESENT',
          remark: null,
          student: { id: 'stu-02', name: 'Sara Mekonnen', identifier: 'UGR/1428/14' },
          placement: { company: { name: 'Commercial Bank of Ethiopia - Tech Hub' } },
          supervisor: { id: 'sup-02', name: 'Tigist Hailu' },
        },
      ],
    });

    try {
      const overview = await getMentorAttendanceOverview('mentor-test-1');
      assert.equal(overview.records.length, 4);
      assert.equal(overview.summaries.length, 1);
      assert.equal(overview.warningsCount, 1);
      assert.equal(overview.summaries[0].monthly.absent, 3);
      assert.ok(
        overview.summaries[0].warningReasons.some((w) => w.includes('Repeated absences'))
      );
    } finally {
      restorePlacement();
      restoreAttendance();
    }
  });

  it('rejects invalid date range where dateFrom > dateTo', async () => {
    await assert.rejects(
      () =>
        getMentorAttendanceOverview('mentor-test-1', {
          dateFrom: '2026-12-10',
          dateTo: '2026-12-01',
        }),
      (err: unknown) => err instanceof AppError && err.statusCode === 400
    );
  });
});

describe('Mentor Report Management (FR-4)', () => {
  it('approves, reopens, and requests revisions on weekly reports (FR-4.1 - FR-4.5)', async () => {
    const restorePlacement = stubPrismaDelegate('placement', {
      findMany: async () => [
        {
          id: 'plc-1',
          student: { id: 'stu-01', name: 'Abebe Bikila', identifier: 'UGR/1401/14' },
          company: { name: 'Ethio Telecom IT Division' },
        },
      ],
    });

    try {
      const weekly = await listMentorReports('mentor-reports-1', { category: 'WEEKLY' });
      assert.ok(weekly.length > 0);
      const targetId = weekly[0].id;

      const commented = await addReportComment('mentor-reports-1', 'Dr Samuel', targetId, {
        comment: 'Please verify API endpoint examples.',
      });
      assert.ok(commented.comments.some((c) => c.comment.includes('API endpoint')));

      const approved = await reviewMentorReport('mentor-reports-1', 'Dr Samuel', targetId, {
        action: 'APPROVE',
      });
      assert.equal(approved.status, 'APPROVED');

      const reopened = await reviewMentorReport('mentor-reports-1', 'Dr Samuel', targetId, {
        action: 'REOPEN',
      });
      assert.equal(reopened.status, 'SUBMITTED');

      const revised = await reviewMentorReport('mentor-reports-1', 'Dr Samuel', targetId, {
        action: 'REQUEST_REVISION',
        comment: 'Add test coverage summary before approval.',
      });
      assert.equal(revised.status, 'REVISION_REQUESTED');
    } finally {
      restorePlacement();
    }
  });

  it('requires digital signature before submitting final report to department (FR-4.7, FR-4.8)', async () => {
    const restorePlacement = stubPrismaDelegate('placement', {
      findMany: async () => [
        {
          id: 'plc-1',
          student: { id: 'stu-01', name: 'Abebe Bikila', identifier: 'UGR/1401/14' },
          company: { name: 'Ethio Telecom IT Division' },
        },
      ],
    });

    try {
      const finals = await listMentorReports('mentor-reports-2', { category: 'FINAL' });
      assert.equal(finals.length, 1);
      const finalId = finals[0].id;

      await assert.rejects(
        () =>
          signOrSubmitFinalReport(
            'mentor-reports-2',
            'Dr Samuel',
            'STAFF/001/26',
            finalId,
            { action: 'SUBMIT_TO_DEPARTMENT' }
          ),
        (err: unknown) => err instanceof AppError && err.code === 'INVALID_STATE'
      );

      const signed = await signOrSubmitFinalReport(
        'mentor-reports-2',
        'Dr Samuel',
        'STAFF/001/26',
        finalId,
        { action: 'SIGN', signatureName: 'Prof. Samuel Abera' }
      );
      assert.equal(signed.status, 'APPROVED');
      assert.equal(signed.digitalSignature?.signedByName, 'Prof. Samuel Abera');

      const submitted = await signOrSubmitFinalReport(
        'mentor-reports-2',
        'Dr Samuel',
        'STAFF/001/26',
        finalId,
        { action: 'SUBMIT_TO_DEPARTMENT' }
      );
      assert.equal(submitted.status, 'SUBMITTED_TO_DEPARTMENT');
    } finally {
      restorePlacement();
    }
  });
});
