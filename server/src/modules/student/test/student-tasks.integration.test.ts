import 'dotenv/config';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import app from '../../../app';
import { prisma } from '../../../config/prisma';
import { auth } from '../../../lib/auth';
import { PORTAL_TYPES, ROLES, USER_STATUSES } from '../../../shared/constants/roles';

let server: Server;
let baseUrl = '';

const TEST_PASSWORD = 'TaskTest@12345';
const TEST_COMPANY_NAME = 'DBU Task Integration Corp';

const EMAILS = {
  studentA: 'task.test.student.a@dbu.edu.et',
  studentB: 'task.test.student.b@dbu.edu.et',
  supervisor: 'task.test.supervisor@example.com',
  deptHead: 'task.test.dh@dbu.edu.et',
} as const;

const IDS = {
  studentA: '',
  studentB: '',
  supervisor: '',
  deptHead: '',
  company: '',
  placementA: '',
  taskAssigned: '',
  taskReviewed: '',
};

const COOKIES = {
  studentA: '',
  studentB: '',
  supervisor: '',
};

function extractSessionCookie(setCookieHeaders: string[]): string {
  const tokenCookie = setCookieHeaders.find((c) =>
    c.startsWith('better-auth.session_token=')
  );
  assert.ok(tokenCookie, 'Expected better-auth.session_token in Set-Cookie');
  return tokenCookie.split(';')[0];
}

async function createUser(input: {
  name: string;
  email: string;
  identifier: string;
  companyId?: string;
  role: (typeof ROLES)[keyof typeof ROLES];
  portalType: (typeof PORTAL_TYPES)[keyof typeof PORTAL_TYPES];
}): Promise<string> {
  const created = await auth.api.signUpEmail({
    body: {
      name: input.name,
      email: input.email,
      password: TEST_PASSWORD,
      identifier: input.identifier,
      role: input.role,
      portalType: input.portalType,
      status: USER_STATUSES.ACTIVE,
    },
  });

  assert.ok(created?.user, `Failed to provision ${input.email}`);

  await prisma.user.update({
    where: { id: created.user.id },
    data: {
      emailVerified: true,
      status: USER_STATUSES.ACTIVE,
      companyId: input.companyId ?? null,
    },
  });

  return created.user.id;
}

async function loginUnified(email: string): Promise<string> {
  const res = await fetch(`${baseUrl}/api/portal-auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: TEST_PASSWORD }),
  });
  assert.equal(res.status, 200, `Expected 200 login for ${email}`);
  return extractSessionCookie(res.headers.getSetCookie());
}

async function cleanupTestData(): Promise<void> {
  await prisma.taskEvaluation.deleteMany({
    where: { student: { email: { in: [EMAILS.studentA, EMAILS.studentB] } } },
  });
  await prisma.taskSubmission.deleteMany({
    where: { student: { email: { in: [EMAILS.studentA, EMAILS.studentB] } } },
  });
  await prisma.supervisorTask.deleteMany({
    where: { student: { email: { in: [EMAILS.studentA, EMAILS.studentB] } } },
  });
  await prisma.placement.deleteMany({
    where: { student: { email: { in: [EMAILS.studentA, EMAILS.studentB] } } },
  });
  await prisma.user.deleteMany({
    where: { email: { in: Object.values(EMAILS) } },
  });
  await prisma.company.deleteMany({
    where: { name: TEST_COMPANY_NAME },
  });
}

describe('Student Assigned Supervisor Tasks & Submission Workflow (FR-ST-11)', () => {
  before(async () => {
    await cleanupTestData();

    server = app.listen(0);
    await new Promise<void>((resolve) => {
      server.once('listening', () => resolve());
    });
    const address = server.address();
    if (!address || typeof address === 'string') {
      throw new Error('Failed to bind HTTP server.');
    }
    baseUrl = `http://127.0.0.1:${address.port}`;

    const company = await prisma.company.create({
      data: {
        name: TEST_COMPANY_NAME,
        industrySector: 'Software Engineering',
        address: 'Addis Ababa',
        partnershipStatus: 'ACTIVE',
      },
    });
    IDS.company = company.id;

    IDS.deptHead = await createUser({
      name: 'Task Dept Head',
      email: EMAILS.deptHead,
      identifier: 'DH-TASK-901',
      role: ROLES.DEPARTMENT_HEAD,
      portalType: PORTAL_TYPES.INSIDER,
    });

    IDS.studentA = await createUser({
      name: 'Task Student A',
      email: EMAILS.studentA,
      identifier: 'DBU-TASK-901',
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
    });

    await prisma.studentProfile.create({
      data: {
        userId: IDS.studentA,
        studentId: 'DBU-TASK-901',
        firstName: 'Task',
        lastName: 'Student',
        department: 'SE',
        program: 'REGULAR',
        batch: '2016',
        enrollmentStatus: 'ACTIVE',
      },
    });

    IDS.studentB = await createUser({
      name: 'Task Student B',
      email: EMAILS.studentB,
      identifier: 'DBU-TASK-902',
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
    });

    IDS.supervisor = await createUser({
      name: 'Task Supervisor',
      email: EMAILS.supervisor,
      identifier: 'SUP-TASK-901',
      companyId: IDS.company,
      role: ROLES.SUPERVISOR,
      portalType: PORTAL_TYPES.OUTSIDER,
    });

    const placementA = await prisma.placement.create({
      data: {
        studentId: IDS.studentA,
        companyId: IDS.company,
        supervisorId: IDS.supervisor,
        academicYear: '2026/27',
        startDate: new Date('2026-11-01T00:00:00.000Z'),
        endDate: new Date('2027-02-28T00:00:00.000Z'),
        status: 'ACTIVE',
        assignedById: IDS.deptHead,
      },
    });
    IDS.placementA = placementA.id;

    const assignedTask = await prisma.supervisorTask.create({
      data: {
        placementId: IDS.placementA,
        supervisorId: IDS.supervisor,
        studentId: IDS.studentA,
        taskType: 'TASK',
        projectName: 'Core Portal',
        title: 'Build Student Tasks UI',
        instructions: 'Display supervisor tasks and allow versioned submission.',
        maxScore: 25,
        status: 'ASSIGNED',
      },
    });
    IDS.taskAssigned = assignedTask.id;

    const reviewedTask = await prisma.supervisorTask.create({
      data: {
        placementId: IDS.placementA,
        supervisorId: IDS.supervisor,
        studentId: IDS.studentA,
        taskType: 'PROJECT',
        title: 'Completed Setup Task',
        instructions: 'Initial environment onboarding.',
        maxScore: 10,
        status: 'REVIEWED',
      },
    });
    IDS.taskReviewed = reviewedTask.id;

    COOKIES.studentA = await loginUnified(EMAILS.studentA);
    COOKIES.studentB = await loginUnified(EMAILS.studentB);
    COOKIES.supervisor = await loginUnified(EMAILS.supervisor);
  });

  after(async () => {
    await cleanupTestData();
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('lists student-scoped assigned tasks, uploads attachment, records versioned submission, and blocks unauthorized/locked submissions', async () => {
    // 1. Unauthenticated / supervisor calls rejected on student task endpoints
    const unauth = await fetch(`${baseUrl}/api/supervisor/student/tasks`);
    assert.equal(unauth.status, 401);

    const supAttempt = await fetch(`${baseUrl}/api/supervisor/student/tasks`, {
      headers: { Cookie: COOKIES.supervisor },
    });
    assert.equal(supAttempt.status, 403);

    // 2. Student B sees 0 tasks (strict placement isolation)
    const listBRes = await fetch(`${baseUrl}/api/supervisor/student/tasks`, {
      headers: { Cookie: COOKIES.studentB },
    });
    assert.equal(listBRes.status, 200);
    const listBBody = (await listBRes.json()) as { data: unknown[] };
    assert.equal(listBBody.data.length, 0);

    // 3. Student A retrieves both assigned tasks
    const listARes = await fetch(`${baseUrl}/api/supervisor/student/tasks`, {
      headers: { Cookie: COOKIES.studentA },
    });
    assert.equal(listARes.status, 200);
    const listABody = (await listARes.json()) as {
      data: Array<{ id: string; status: string; canSubmit: boolean }>;
    };
    assert.equal(listABody.data.length, 2);

    // 4. Upload attachment for task deliverable
    const uploadRes = await fetch(
      `${baseUrl}/api/supervisor/student/tasks/attachments`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/pdf',
          'X-File-Name': 'deliverable-v1.pdf',
          Cookie: COOKIES.studentA,
        },
        body: Buffer.from('%PDF-1.4 task deliverable'),
      }
    );
    assert.equal(uploadRes.status, 201);
    const uploadBody = (await uploadRes.json()) as {
      data: {
        attachmentName: string;
        attachmentUrl: string;
        attachmentMimeType: string;
        attachmentSizeBytes: number;
      };
    };

    // 5. Submit deliverable for assigned task -> status transitions to SUBMITTED (v1)
    const submitRes = await fetch(
      `${baseUrl}/api/supervisor/student/tasks/${IDS.taskAssigned}/submissions`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: COOKIES.studentA,
        },
        body: JSON.stringify({
          submissionText: 'Completed student task UI and verification.',
          repositoryUrl: 'https://github.com/dbu-seims/student-tasks',
          liveDemoUrl: 'https://seims-demo.example.com/student/tasks',
          attachmentName: uploadBody.data.attachmentName,
          attachmentUrl: uploadBody.data.attachmentUrl,
          attachmentMimeType: uploadBody.data.attachmentMimeType,
          attachmentSizeBytes: uploadBody.data.attachmentSizeBytes,
        }),
      }
    );
    assert.equal(submitRes.status, 201);
    const submitBody = (await submitRes.json()) as {
      data: {
        status: string;
        submissions: Array<{ version: number; repositoryUrl: string | null }>;
      };
    };
    assert.equal(submitBody.data.status, 'SUBMITTED');
    assert.equal(submitBody.data.submissions.length, 1);
    assert.equal(submitBody.data.submissions[0].version, 1);

    // 6. Student B cannot submit work for Student A's task (403)
    const crossSubmit = await fetch(
      `${baseUrl}/api/supervisor/student/tasks/${IDS.taskAssigned}/submissions`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: COOKIES.studentB,
        },
        body: JSON.stringify({
          submissionText: 'Unauthorized cross-student attempt.',
        }),
      }
    );
    assert.equal(crossSubmit.status, 403);

    // 7. Submitting to REVIEWED task is blocked with 409 CONFLICT
    const lockedSubmit = await fetch(
      `${baseUrl}/api/supervisor/student/tasks/${IDS.taskReviewed}/submissions`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: COOKIES.studentA,
        },
        body: JSON.stringify({
          submissionText: 'Attempting to edit already reviewed task.',
        }),
      }
    );
    assert.equal(lockedSubmit.status, 409);
  });
});
