import 'dotenv/config';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import app from '../../../app';
import { prisma } from '../../../config/prisma';
import { auth } from '../../../lib/auth';
import { PORTAL_TYPES, ROLES, USER_STATUSES } from '../../../shared/constants/roles';
import type { StudentAssignedTaskDTO } from '../types';

let server: Server;
let baseUrl = '';

const TEST_PASSWORD = 'PlacementTask@1234';
const TEST_COMPANY_NAME = 'DBU Placement Task Corp';

const EMAILS = {
  studentA: 'ptask.test.student.a@dbu.edu.et',
  studentB: 'ptask.test.student.b@dbu.edu.et',
  mentor: 'ptask.test.mentor@dbu.edu.et',
  supervisor: 'ptask.test.supervisor@example.com',
  deptHead: 'ptask.test.dh@dbu.edu.et',
} as const;

const IDS = {
  studentA: '',
  studentB: '',
  mentor: '',
  supervisor: '',
  deptHead: '',
  company: '',
  placementA: '',
  workplaceTask: '',
  academicTask: '',
  completedTask: '',
};

const COOKIES = {
  studentA: '',
  studentB: '',
  mentor: '',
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
  await prisma.task.deleteMany({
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

describe('Student Assigned Task Management (#235-#242)', () => {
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
      name: 'Dept Head Tasks',
      email: EMAILS.deptHead,
      identifier: 'DH-PTASK-01',
      role: ROLES.DEPARTMENT_HEAD,
      portalType: PORTAL_TYPES.INSIDER,
    });

    IDS.studentA = await createUser({
      name: 'Placement Task Student A',
      email: EMAILS.studentA,
      identifier: 'DBU-PTASK-01',
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
    });

    IDS.studentB = await createUser({
      name: 'Placement Task Student B',
      email: EMAILS.studentB,
      identifier: 'DBU-PTASK-02',
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
    });

    IDS.mentor = await createUser({
      name: 'Solomon Girma',
      email: EMAILS.mentor,
      identifier: 'STAFF-PTASK-01',
      role: ROLES.MENTOR,
      portalType: PORTAL_TYPES.INSIDER,
    });

    await prisma.mentorProfile.create({
      data: {
        userId: IDS.mentor,
        title: 'Dr',
        firstName: 'Solomon',
        lastName: 'Girma',
      },
    });

    IDS.supervisor = await createUser({
      name: 'Martha Alemu',
      email: EMAILS.supervisor,
      identifier: 'SUP-PTASK-01',
      companyId: IDS.company,
      role: ROLES.SUPERVISOR,
      portalType: PORTAL_TYPES.OUTSIDER,
    });

    const placementA = await prisma.placement.create({
      data: {
        studentId: IDS.studentA,
        companyId: IDS.company,
        mentorId: IDS.mentor,
        supervisorId: IDS.supervisor,
        academicYear: '2026/27',
        startDate: new Date('2026-11-01T00:00:00.000Z'),
        endDate: new Date('2027-02-28T00:00:00.000Z'),
        status: 'ACTIVE',
        assignedById: IDS.deptHead,
      },
    });
    IDS.placementA = placementA.id;

    const workplaceTask = await prisma.task.create({
      data: {
        placementId: IDS.placementA,
        studentId: IDS.studentA,
        assignedById: IDS.supervisor,
        taskType: 'WORKPLACE',
        title: 'Build Auth Endpoints',
        description: 'Implement role guards and integration tests.',
        dueDate: new Date('2026-12-20T00:00:00.000Z'),
        status: 'PENDING',
        requiresArtifact: true,
      },
    });
    IDS.workplaceTask = workplaceTask.id;

    const academicTask = await prisma.task.create({
      data: {
        placementId: IDS.placementA,
        studentId: IDS.studentA,
        assignedById: IDS.mentor,
        taskType: 'ACADEMIC_REVIEW',
        title: 'Prepare Interim Defense Outline',
        description: 'Draft problem statement and architecture overview.',
        status: 'PENDING',
        requiresArtifact: false,
      },
    });
    IDS.academicTask = academicTask.id;

    const completedTask = await prisma.task.create({
      data: {
        placementId: IDS.placementA,
        studentId: IDS.studentA,
        assignedById: IDS.mentor,
        taskType: 'ACADEMIC_REVIEW',
        title: 'Orientation Checklist',
        description: 'Completed internship orientation.',
        status: 'COMPLETED',
        completedAt: new Date(),
      },
    });
    IDS.completedTask = completedTask.id;

    COOKIES.studentA = await loginUnified(EMAILS.studentA);
    COOKIES.studentB = await loginUnified(EMAILS.studentB);
    COOKIES.mentor = await loginUnified(EMAILS.mentor);
  });

  after(async () => {
    await cleanupTestData();
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('retrieves active placement tasks with assigner attribution and supports taskType & status filters (#236, #238)', async () => {
    const allRes = await fetch(`${baseUrl}/api/student/tasks`, {
      headers: { Cookie: COOKIES.studentA },
    });
    assert.equal(allRes.status, 200);
    const allBody = (await allRes.json()) as { data: StudentAssignedTaskDTO[] };
    assert.equal(allBody.data.length, 3);

    const academicRes = await fetch(
      `${baseUrl}/api/student/tasks?taskType=ACADEMIC_REVIEW&status=PENDING`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(academicRes.status, 200);
    const academicBody = (await academicRes.json()) as {
      data: StudentAssignedTaskDTO[];
    };
    assert.equal(academicBody.data.length, 1);
    assert.equal(academicBody.data[0].id, IDS.academicTask);
    assert.equal(academicBody.data[0].assignedByName, 'Dr Solomon Girma');
    assert.equal(academicBody.data[0].assignedByRole, 'MENTOR');

    // Student B has no active placement -> receives empty array
    const bRes = await fetch(`${baseUrl}/api/student/tasks`, {
      headers: { Cookie: COOKIES.studentB },
    });
    assert.equal(bRes.status, 200);
    const bBody = (await bRes.json()) as { data: StudentAssignedTaskDTO[] };
    assert.equal(bBody.data.length, 0);
  });

  it('enforces valid task status transitions, completion notes, required artifacts, and ownership (#239-#242)', async () => {
    // 1. Invalid transition PENDING -> SUBMITTED skipped IN_PROGRESS -> 409
    const skipRes = await fetch(
      `${baseUrl}/api/student/tasks/${IDS.workplaceTask}/progress`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: COOKIES.studentA,
        },
        body: JSON.stringify({
          status: 'SUBMITTED',
          studentNote: 'Trying to skip in-progress.',
          attachmentUrl: 'https://github.com/dbu/task',
        }),
      }
    );
    assert.equal(skipRes.status, 409);

    // 2. Valid transition PENDING -> IN_PROGRESS
    const startRes = await fetch(
      `${baseUrl}/api/student/tasks/${IDS.workplaceTask}/progress`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: COOKIES.studentA,
        },
        body: JSON.stringify({ status: 'IN_PROGRESS' }),
      }
    );
    assert.equal(startRes.status, 200);
    const startBody = (await startRes.json()) as {
      data: StudentAssignedTaskDTO;
    };
    assert.equal(startBody.data.status, 'IN_PROGRESS');
    assert.ok(startBody.data.startedAt);

    // 3. Submitting without required artifact URL fails with 422
    const missingArtifactRes = await fetch(
      `${baseUrl}/api/student/tasks/${IDS.workplaceTask}/progress`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: COOKIES.studentA,
        },
        body: JSON.stringify({
          status: 'SUBMITTED',
          studentNote: 'Completed implementation without artifact link.',
        }),
      }
    );
    assert.equal(missingArtifactRes.status, 422);

    // 4. Attempting to tamper with immutable assignment fields fails Zod .strict() (422)
    const tamperRes = await fetch(
      `${baseUrl}/api/student/tasks/${IDS.workplaceTask}/progress`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: COOKIES.studentA,
        },
        body: JSON.stringify({
          status: 'SUBMITTED',
          title: 'Hacked Title',
          studentNote: 'Attempting to change title.',
          attachmentUrl: 'https://github.com/dbu/task',
        }),
      }
    );
    assert.equal(tamperRes.status, 422);

    // 5. Valid transition IN_PROGRESS -> SUBMITTED with completion note & artifact URL
    const submitRes = await fetch(
      `${baseUrl}/api/student/tasks/${IDS.workplaceTask}/progress`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: COOKIES.studentA,
        },
        body: JSON.stringify({
          status: 'SUBMITTED',
          studentNote: 'Implemented RBAC guards and passed all HTTP tests.',
          attachmentUrl: 'https://github.com/dbu-seims/auth-pr-1',
        }),
      }
    );
    assert.equal(submitRes.status, 200);
    const submitBody = (await submitRes.json()) as {
      data: StudentAssignedTaskDTO;
    };
    assert.equal(submitBody.data.status, 'SUBMITTED');
    assert.equal(
      submitBody.data.attachmentUrl,
      'https://github.com/dbu-seims/auth-pr-1'
    );
    assert.ok(submitBody.data.submittedAt);

    // 6. COMPLETED task cannot transition backwards -> 409
    const completedEditRes = await fetch(
      `${baseUrl}/api/student/tasks/${IDS.completedTask}/progress`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: COOKIES.studentA,
        },
        body: JSON.stringify({ status: 'IN_PROGRESS' }),
      }
    );
    assert.equal(completedEditRes.status, 409);

    // 7. Cross-student read/modify denied with 403; non-student role denied with 403
    const crossRead = await fetch(
      `${baseUrl}/api/student/tasks/${IDS.academicTask}`,
      { headers: { Cookie: COOKIES.studentB } }
    );
    assert.equal(crossRead.status, 403);

    const crossModify = await fetch(
      `${baseUrl}/api/student/tasks/${IDS.academicTask}/progress`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: COOKIES.studentB,
        },
        body: JSON.stringify({ status: 'IN_PROGRESS' }),
      }
    );
    assert.equal(crossModify.status, 403);

    const mentorAttempt = await fetch(`${baseUrl}/api/student/tasks`, {
      headers: { Cookie: COOKIES.mentor },
    });
    assert.equal(mentorAttempt.status, 403);
  });
});
