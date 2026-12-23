import 'dotenv/config';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import app from '../../app';
import { prisma } from '../../config/prisma';
import { auth } from '../../lib/auth';
import { PORTAL_TYPES, ROLES, USER_STATUSES } from '../../shared/constants/roles';

let server: Server;
let baseUrl = '';

const DH_EMAIL = 'test.supervisor.dh@dbu.edu.et';
const STUDENT_EMAIL = 'test.supervisor.student@dbu.edu.et';
const MENTOR_EMAIL = 'test.supervisor.mentor@dbu.edu.et';
const SUPERVISOR_EMAIL = 'test.supervisor.sup@example.com';
const TEST_COMPANY_NAME = 'Test Supervisor Tech PLC';
const TEST_PASS = 'TestPass@1234';

let dhId = '';
let studentId = '';
let mentorId = '';
let supervisorId = '';
let companyId = '';
let placementId = '';
let createdTaskId = '';
let finalReportId = '';

let dhCookie = '';
let studentCookie = '';
let supervisorCookie = '';

function extractSessionCookie(setCookieHeaders: string[]): string {
  const tokenCookie = setCookieHeaders.find((c) =>
    c.startsWith('better-auth.session_token=')
  );
  assert.ok(tokenCookie, 'Expected better-auth.session_token in Set-Cookie');
  return tokenCookie.split(';')[0];
}

async function createActiveUser(params: {
  name: string;
  email: string;
  identifier: string;
  role: (typeof ROLES)[keyof typeof ROLES];
  portalType?: (typeof PORTAL_TYPES)[keyof typeof PORTAL_TYPES];
  companyId?: string;
}) {
  const res = await auth.api.signUpEmail({
    body: {
      name: params.name,
      email: params.email,
      password: TEST_PASS,
      identifier: params.identifier,
      role: params.role,
      portalType: params.portalType ?? PORTAL_TYPES.INSIDER,
      status: USER_STATUSES.ACTIVE,
      companyId: params.companyId,
    },
  });
  assert.ok(res?.user, `Failed to create ${params.email}`);
  await prisma.user.update({
    where: { id: res.user.id },
    data: { emailVerified: true, status: USER_STATUSES.ACTIVE },
  });
  return res.user.id;
}

async function loginAs(email: string): Promise<string> {
  const res = await fetch(`${baseUrl}/api/portal-auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: TEST_PASS }),
  });
  assert.equal(res.status, 200, `Expected 200 login for ${email}`);
  return extractSessionCookie(res.headers.getSetCookie());
}

async function cleanupTestData() {
  const testEmails = [DH_EMAIL, STUDENT_EMAIL, MENTOR_EMAIL, SUPERVISOR_EMAIL];
  const users = await prisma.user.findMany({
    where: { email: { in: testEmails } },
    select: { id: true },
  });
  const userIds = users.map((u) => u.id);

  if (userIds.length > 0) {
    await prisma.supervisorFinalReport.deleteMany({
      where: {
        OR: [{ supervisorId: { in: userIds } }, { studentId: { in: userIds } }],
      },
    });
    await prisma.supervisorMonthlyReport.deleteMany({
      where: {
        OR: [{ supervisorId: { in: userIds } }, { studentId: { in: userIds } }],
      },
    });
    await prisma.supervisorEvaluation.deleteMany({
      where: {
        OR: [{ supervisorId: { in: userIds } }, { studentId: { in: userIds } }],
      },
    });
    await prisma.attendance.deleteMany({
      where: {
        OR: [{ supervisorId: { in: userIds } }, { studentId: { in: userIds } }],
      },
    });
    await prisma.supervisorTask.deleteMany({
      where: {
        OR: [{ supervisorId: { in: userIds } }, { studentId: { in: userIds } }],
      },
    });
    await prisma.placement.deleteMany({
      where: {
        OR: [
          { studentId: { in: userIds } },
          { mentorId: { in: userIds } },
          { supervisorId: { in: userIds } },
        ],
      },
    });
    await prisma.studentProfile.deleteMany({
      where: { userId: { in: userIds } },
    });
    await prisma.mentorProfile.deleteMany({
      where: { userId: { in: userIds } },
    });
    await prisma.industrySupervisorProfile.deleteMany({
      where: { userId: { in: userIds } },
    });
    await prisma.session.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.account.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  }

  await prisma.company.deleteMany({
    where: { name: TEST_COMPANY_NAME },
  });
}

const VALID_DBU_SCORES = {
  ethicalBehavior: 4,
  reliability: 4.5,
  dedication: 4,
  effectiveCommunication: 4,
  teamCooperation: 4,
  professionalTools: 4,
  taskCompletion: 4.5,
  problemSolving: 4,
  professionalDevelopment: 4,
  innovationAwareness: 4,
  technicalSkills: 4.5,
  organizationalSkills: 4,
  timelyProjectDelivery: 13,
  projectQuality: 21.5,
};

describe('Supervisor Module Integration Tests', () => {
  before(async () => {
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => resolve());
    });
    const addr = server.address();
    assert.ok(addr && typeof addr === 'object');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    await cleanupTestData();

    const company = await prisma.company.create({
      data: {
        name: TEST_COMPANY_NAME,
        industrySector: 'Software Engineering',
        address: 'Debre Berhan, Ethiopia',
      },
    });
    companyId = company.id;

    dhId = await createActiveUser({
      name: 'Test Supervisor DH',
      email: DH_EMAIL,
      identifier: 'DH-SUP-TEST-01',
      role: ROLES.DEPARTMENT_HEAD,
    });
    studentId = await createActiveUser({
      name: 'Test Supervisor Student',
      email: STUDENT_EMAIL,
      identifier: 'DBU-SUP-TEST-01',
      role: ROLES.STUDENT,
    });
    mentorId = await createActiveUser({
      name: 'Test Supervisor Mentor',
      email: MENTOR_EMAIL,
      identifier: 'MEN-SUP-TEST-01',
      role: ROLES.MENTOR,
    });
    supervisorId = await createActiveUser({
      name: 'Test Industry Supervisor',
      email: SUPERVISOR_EMAIL,
      identifier: 'SUP-TEST-01',
      role: ROLES.SUPERVISOR,
      portalType: PORTAL_TYPES.OUTSIDER,
      companyId,
    });

    await prisma.studentProfile.create({
      data: {
        userId: studentId,
        studentId: 'DBU-SUP-TEST-01',
        firstName: 'Test',
        lastName: 'Student',
        department: 'SE',
        program: 'REGULAR',
        batch: '2026',
        cgpa: 3.6,
      },
    });

    const placement = await prisma.placement.create({
      data: {
        studentId,
        companyId,
        mentorId,
        supervisorId,
        assignedById: dhId,
        academicYear: '2026/27',
        status: 'ACTIVE',
        startDate: new Date('2026-10-01T00:00:00.000Z'),
        endDate: new Date('2027-02-01T00:00:00.000Z'),
      },
    });
    placementId = placement.id;

    dhCookie = await loginAs(DH_EMAIL);
    studentCookie = await loginAs(STUDENT_EMAIL);
    supervisorCookie = await loginAs(SUPERVISOR_EMAIL);
  });

  after(async () => {
    await cleanupTestData();
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
  });

  it('enforces authentication and OUTSIDER/SUPERVISOR RBAC guards', async () => {
    const unauth = await fetch(`${baseUrl}/api/supervisor/dashboard`);
    assert.equal(unauth.status, 401);

    const wrongRole = await fetch(`${baseUrl}/api/supervisor/dashboard`, {
      headers: { Cookie: studentCookie },
    });
    assert.equal(wrongRole.status, 403);

    const valid = await fetch(`${baseUrl}/api/supervisor/students`, {
      headers: { Cookie: supervisorCookie },
    });
    assert.equal(valid.status, 200);
    const body = (await valid.json()) as {
      success: boolean;
      data: Array<{ studentId: string }>;
    };
    assert.equal(body.success, true);
    assert.ok(body.data.some((s) => s.studentId === studentId));
  });

  it('creates and lists supervisor tasks cleanly', async () => {
    const createRes = await fetch(`${baseUrl}/api/supervisor/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: supervisorCookie,
      },
      body: JSON.stringify({
        assignmentScope: 'SPECIFIC_STUDENT',
        studentId,
        taskType: 'TASK',
        title: 'Integration Test API Task',
        instructions: 'Implement and verify the integration test endpoint.',
      }),
    });
    assert.equal(createRes.status, 201);
    const createBody = (await createRes.json()) as {
      success: boolean;
      data: { createdCount: number; tasks: Array<{ id: string }> };
    };
    assert.equal(createBody.success, true);
    assert.equal(createBody.data.createdCount, 1);
    createdTaskId = createBody.data.tasks[0].id;

    const listRes = await fetch(`${baseUrl}/api/supervisor/tasks`, {
      headers: { Cookie: supervisorCookie },
    });
    assert.equal(listRes.status, 200);
    const listBody = (await listRes.json()) as {
      data: Array<{ id: string; title: string }>;
    };
    assert.ok(listBody.data.some((t) => t.id === createdTaskId));
  });

  it('records attendance on a Monday-Friday placement day and queries notifications without 422', async () => {
    const attRes = await fetch(`${baseUrl}/api/supervisor/attendance`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: supervisorCookie,
      },
      body: JSON.stringify({
        studentId,
        date: '2026-10-05',
        status: 'PRESENT',
      }),
    });
    assert.equal(attRes.status, 200);

    const notifRes = await fetch(
      `${baseUrl}/api/supervisor/notifications?unreadOnly=false`,
      {
        headers: { Cookie: supervisorCookie },
      }
    );
    assert.equal(notifRes.status, 200);
  });

  it('submits monthly evaluation, stores monthly PDF in DB, locks evaluation/attendance, and exposes non-zero sub-scores (DEF-003)', async () => {
    const monthlyRes = await fetch(
      `${baseUrl}/api/supervisor/evaluations/${studentId}/monthly/1/submit`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: supervisorCookie,
        },
        body: JSON.stringify({
          monthLabel: 'Month 1',
          signatureName: 'Test Industry Supervisor',
          scores: VALID_DBU_SCORES,
        }),
      }
    );
    assert.equal(monthlyRes.status, 200);

    const monthlyPdfRes = await fetch(
      `${baseUrl}/api/supervisor/department-head/monthly-reports/${studentId}/1/pdf`,
      { headers: { Cookie: dhCookie } }
    );
    assert.equal(monthlyPdfRes.status, 200);
    assert.equal(monthlyPdfRes.headers.get('content-type'), 'application/pdf');
    const monthlyPdfBuf = Buffer.from(await monthlyPdfRes.arrayBuffer());
    assert.ok(monthlyPdfBuf.toString('latin1').startsWith('%PDF-1.4'));

    const submitEvalRes = await fetch(
      `${baseUrl}/api/supervisor/evaluations/${studentId}/submit`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: supervisorCookie,
        },
        body: JSON.stringify({
          comment: 'Strong overall internship performance across all criteria.',
        }),
      }
    );
    assert.equal(submitEvalRes.status, 200);

    const listEvalRes = await fetch(`${baseUrl}/api/supervisor/evaluations`, {
      headers: { Cookie: supervisorCookie },
    });
    assert.equal(listEvalRes.status, 200);
    const evalList = (await listEvalRes.json()) as {
      data: Array<{
        studentId: string;
        attendanceScore: number;
        dailyContributionsScore: number;
        finalProjectScore: number;
        totalPercentage: number;
        status: string;
      }>;
    };
    const row = evalList.data.find((e) => e.studentId === studentId);
    assert.ok(row, 'Expected evaluation row for test student');
    assert.equal(row.status, 'SUBMITTED');
    assert.ok(row.attendanceScore > 0);
    assert.ok(row.dailyContributionsScore > 0);
    assert.ok(row.finalProjectScore > 0);
    assert.ok(row.totalPercentage > 0);

    // Attendance must be locked once evaluation is SUBMITTED
    const lockedAttRes = await fetch(`${baseUrl}/api/supervisor/attendance`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: supervisorCookie,
      },
      body: JSON.stringify({
        studentId,
        date: '2026-10-06',
        status: 'PRESENT',
      }),
    });
    assert.ok(lockedAttRes.status >= 400);
  });

  it('submits final report, stores 2-page PDF in DB, and serves it to Department Head', async () => {
    const submitFinalRes = await fetch(
      `${baseUrl}/api/supervisor/final-reports/${studentId}/submit`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: supervisorCookie,
        },
        body: JSON.stringify({
          completionSummary:
            'Intern completed the full backend and testing deliverables successfully.',
          tasksOverview:
            'Completed all assigned engineering tasks on schedule.',
          attendanceOverview:
            'Maintained consistent Monday to Friday workplace attendance.',
          strengths:
            'Strong TypeScript architecture, debugging, and team collaboration.',
          areasForImprovement:
            'Continue practicing early scope estimation for large features.',
          recommendation:
            'Strongly recommended for graduation and full-time engineering roles.',
          dbuAssessment: {
            organizationBenefit:
              'Automated core API endpoints and improved test coverage.',
            functionalArea: 'Backend Engineering',
            functionalAreaStrengths:
              'Strong TypeScript, Prisma, and REST API design skills.',
            overallExperienceRating: 'EXCELLENT',
            observedDevelopment:
              'Grew steadily in automated testing and code quality.',
            completedProjectsSummary:
              'Supervisor API Integration: Delivered tested modules.',
            projectRating: 'VERY_GOOD',
            wouldEmployAgain: 'YES',
            employAgainReason: 'Reliable and fast learner.',
          },
        }),
      }
    );
    assert.equal(submitFinalRes.status, 200);

    const dbFinal = await prisma.supervisorFinalReport.findUnique({
      where: { placementId },
      select: { id: true, pdfContent: true, pdfFileName: true },
    });
    assert.ok(dbFinal?.pdfContent, 'Expected pdfContent stored in DB');
    assert.ok(dbFinal?.pdfFileName?.endsWith('.pdf'));
    finalReportId = dbFinal.id;

    const headPdfRes = await fetch(
      `${baseUrl}/api/department-head/reports/submissions/supervisor/${finalReportId}/file`,
      { headers: { Cookie: dhCookie } }
    );
    assert.equal(headPdfRes.status, 200);
    assert.equal(headPdfRes.headers.get('content-type'), 'application/pdf');
    const headPdfBuf = Buffer.from(await headPdfRes.arrayBuffer());
    assert.ok(headPdfBuf.toString('latin1').startsWith('%PDF-1.4'));
  });
});
