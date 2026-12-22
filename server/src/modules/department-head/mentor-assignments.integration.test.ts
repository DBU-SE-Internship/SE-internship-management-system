import 'dotenv/config';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import app from '../../app';
import { prisma } from '../../config/prisma';
import { auth } from '../../lib/auth';
import { PORTAL_TYPES, ROLES, USER_STATUSES } from '../../shared/constants/roles';

let server: Server | undefined;
let baseUrl = '';
let departmentHeadId = '';
let departmentHeadCookie = '';
let noLimitMentorId = '';
let limitedMentorId = '';
let fullMentorId = '';
let inactiveMentorId = '';
const testPrefix = `dh-mentor-assign-${process.pid}-${Date.now()}`;
const fixtureUserIds: string[] = [];
const studentCodes = new Map<string, string>();

function extractSessionCookie(setCookieHeaders: string[]): string {
  const tokenCookie = setCookieHeaders.find((cookie) =>
    cookie.startsWith('better-auth.session_token=')
  );
  assert.ok(tokenCookie, 'Expected better-auth.session_token in Set-Cookie');
  return tokenCookie.split(';')[0];
}

async function createFixtureLogin(): Promise<void> {
  const email = `${testPrefix}-dh@example.test`;
  const password = `Test-${Date.now()}-DeptHead!`;
  const created = await auth.api.signUpEmail({
    body: {
      name: 'Test Department Head',
      email,
      password,
      identifier: `${testPrefix}-dh`,
      role: ROLES.DEPARTMENT_HEAD,
      portalType: PORTAL_TYPES.INSIDER,
      status: USER_STATUSES.ACTIVE,
    },
  });
  assert.ok(created?.user, 'Failed to create Department Head fixture');
  departmentHeadId = created.user.id;
  fixtureUserIds.push(departmentHeadId);

  await prisma.user.update({
    where: { id: departmentHeadId },
    data: { emailVerified: true, status: USER_STATUSES.ACTIVE },
  });
  const loginResponse = await fetch(`${baseUrl}/api/portal-auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(loginResponse.status, 200);
  departmentHeadCookie = extractSessionCookie(
    loginResponse.headers.getSetCookie()
  );
}

async function createStudent(key: string): Promise<string> {
  const studentCode = `${testPrefix}-ST-${key}`;
  const student = await prisma.user.create({
    data: {
      name: `Student ${key}`,
      identifier: studentCode,
      email: `${testPrefix}-${key}@example.test`,
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
      status: USER_STATUSES.ACTIVE,
      studentProfile: {
        create: {
          studentId: studentCode,
          firstName: 'Student',
          lastName: key,
          department: 'SE',
          program: 'REGULAR',
          batch: '2022',
        },
      },
    },
    select: { id: true },
  });
  fixtureUserIds.push(student.id);
  studentCodes.set(key, studentCode);
  return student.id;
}

async function createMentor(input: {
  key: string;
  status?: typeof USER_STATUSES.ACTIVE | typeof USER_STATUSES.INACTIVE;
  capacityEnabled: boolean;
  maximumStudents: number | null;
}): Promise<string> {
  const mentor = await prisma.user.create({
    data: {
      name: `Dr. Mentor ${input.key}`,
      identifier: `${testPrefix}-MENTOR-${input.key}`,
      email: `${testPrefix}-mentor-${input.key}@example.test`,
      role: ROLES.MENTOR,
      portalType: PORTAL_TYPES.INSIDER,
      status: input.status ?? USER_STATUSES.ACTIVE,
      mentorProfile: {
        create: {
          title: 'Dr',
          firstName: 'Mentor',
          lastName: input.key,
          capacityEnabled: input.capacityEnabled,
          maximumStudents: input.maximumStudents,
        },
      },
    },
    select: { id: true },
  });
  fixtureUserIds.push(mentor.id);
  return mentor.id;
}

async function assign(
  studentCode: string,
  mentorId: string
): Promise<Response> {
  return fetch(
    `${baseUrl}/api/department-head/students/${encodeURIComponent(studentCode)}/mentor-assignment`,
    {
      method: 'POST',
      headers: {
        Cookie: departmentHeadCookie,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ mentorId }),
    }
  );
}

async function reassign(
  studentCode: string,
  mentorId: string
): Promise<Response> {
  return fetch(
    `${baseUrl}/api/department-head/students/${encodeURIComponent(studentCode)}/mentor-assignment/reassign`,
    {
      method: 'POST',
      headers: {
        Cookie: departmentHeadCookie,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ mentorId }),
    }
  );
}

async function cleanupFixtures(): Promise<void> {
  const ids = [...fixtureUserIds];
  if (ids.length > 0) {
    await prisma.studentMentorAssignment.deleteMany({
      where: {
        OR: [
          { studentId: { in: ids } },
          { mentorId: { in: ids } },
          { assignedById: { in: ids } },
        ],
      },
    });
    await prisma.placement.deleteMany({
      where: {
        OR: [{ studentId: { in: ids } }, { mentorId: { in: ids } }],
      },
    });
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
    fixtureUserIds.length = 0;
  }
  studentCodes.clear();
}

describe('Department Head mentor assignment APIs', () => {
  before(async () => {
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const address = server?.address();
        if (address && typeof address === 'object') {
          baseUrl = `http://127.0.0.1:${address.port}`;
        }
        resolve();
      });
    });

    await createFixtureLogin();

    noLimitMentorId = await createMentor({
      key: 'no-limit',
      capacityEnabled: false,
      maximumStudents: null,
    });
    limitedMentorId = await createMentor({
      key: 'limited',
      capacityEnabled: true,
      maximumStudents: 1,
    });
    fullMentorId = await createMentor({
      key: 'full',
      capacityEnabled: true,
      maximumStudents: 1,
    });
    inactiveMentorId = await createMentor({
      key: 'inactive',
      status: USER_STATUSES.INACTIVE,
      capacityEnabled: false,
      maximumStudents: null,
    });

    const alreadyAssignedStudentId = await createStudent('already-assigned');
    await createStudent('no-limit-success');
    await createStudent('duplicate-race');
    await createStudent('capacity-race-a');
    await createStudent('capacity-race-b');
    await createStudent('inactive-target');
    await createStudent('full-target');

    await prisma.studentMentorAssignment.create({
      data: {
        studentId: alreadyAssignedStudentId,
        mentorId: fullMentorId,
        assignedById: departmentHeadId,
      },
    });
  });

  after(async () => {
    await cleanupFixtures();
    await prisma.$disconnect();
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server?.close((error) => (error ? reject(error) : resolve()));
      });
    }
  });

  it('requires Department Head authorization for retrieval and assignment', async () => {
    const availableMentorsResponse = await fetch(
      `${baseUrl}/api/department-head/mentors/available`
    );
    assert.equal(availableMentorsResponse.status, 401);

    const studentCode = studentCodes.get('inactive-target');
    assert.ok(studentCode);
    const assignmentResponse = await fetch(
      `${baseUrl}/api/department-head/students/${encodeURIComponent(studentCode)}/mentor-assignment`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mentorId: noLimitMentorId }),
      }
    );
    assert.equal(assignmentResponse.status, 401);

    const reassignResponse = await fetch(
      `${baseUrl}/api/department-head/students/${encodeURIComponent(studentCode)}/mentor-assignment/reassign`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mentorId: noLimitMentorId }),
      }
    );
    assert.equal(reassignResponse.status, 401);
  });

  it('lists only active mentors who can accept assignments with current workload', async () => {
    const response = await fetch(
      `${baseUrl}/api/department-head/mentors/available?${new URLSearchParams({
        search: testPrefix,
        limit: '1',
      })}`,
      { headers: { Cookie: departmentHeadCookie } }
    );
    const body = (await response.json()) as {
      success: boolean;
      data: Array<{
        mentorId: string;
        availabilityStatus: string;
        currentlyAssignedStudents: number;
        workloadCapacity: number | null;
        remainingCapacity: number | null;
      }>;
      pagination: {
        totalItems: number;
        hasNextPage: boolean;
        hasPrevPage: boolean;
      };
    };

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.pagination.totalItems, 2);
    assert.equal(body.data.length, 1);
    assert.equal(body.pagination.hasNextPage, true);
    assert.equal(body.pagination.hasPrevPage, false);

    const limitedMentor = await fetch(
      `${baseUrl}/api/department-head/mentors/available?${new URLSearchParams({
        search: `${testPrefix}-MENTOR-limited`,
      })}`,
      { headers: { Cookie: departmentHeadCookie } }
    );
    const limitedBody = (await limitedMentor.json()) as {
      data: Array<{
        mentorId: string;
        availabilityStatus: string;
        currentlyAssignedStudents: number;
        workloadCapacity: number | null;
        remainingCapacity: number | null;
      }>;
    };
    assert.equal(limitedMentor.status, 200);
    assert.deepEqual(limitedBody.data[0], {
      mentorId: limitedMentorId,
      staffId: `${testPrefix}-MENTOR-limited`,
      fullName: 'Mentor limited',
      availabilityStatus: 'AVAILABLE',
      currentlyAssignedStudents: 0,
      workloadCapacity: 1,
      remainingCapacity: 1,
    });

    const allAvailableResponse = await fetch(
      `${baseUrl}/api/department-head/mentors/available?limit=100`,
      { headers: { Cookie: departmentHeadCookie } }
    );
    const allAvailableBody = (await allAvailableResponse.json()) as {
      data: Array<{
        mentorId: string;
        availabilityStatus: string;
        workloadCapacity: number | null;
        remainingCapacity: number | null;
      }>;
    };
    const availableIds = new Set(
      allAvailableBody.data.map((mentor) => mentor.mentorId)
    );
    assert.equal(availableIds.has(noLimitMentorId), true);
    assert.equal(availableIds.has(fullMentorId), false);
    assert.equal(availableIds.has(inactiveMentorId), false);
    const noLimitMentor = allAvailableBody.data.find(
      (mentor) => mentor.mentorId === noLimitMentorId
    );
    assert.deepEqual(
      {
        availabilityStatus: noLimitMentor?.availabilityStatus,
        workloadCapacity: noLimitMentor?.workloadCapacity,
        remainingCapacity: noLimitMentor?.remainingCapacity,
      },
      {
        availabilityStatus: 'NO_LIMIT',
        workloadCapacity: null,
        remainingCapacity: null,
      }
    );
  });

  it('creates an active assignment for an eligible mentor without a capacity limit', async () => {
    const studentCode = studentCodes.get('no-limit-success');
    assert.ok(studentCode);
    const response = await assign(studentCode, noLimitMentorId);
    const body = (await response.json()) as {
      success: boolean;
      data: {
        student: { studentId: string };
        mentor: { id: string };
        assignedBy: { id: string };
        status: string;
        currentlyAssignedStudents: number;
        assignedAt: string;
      };
    };

    assert.equal(response.status, 201);
    assert.equal(body.success, true);
    assert.equal(body.data.student.studentId, studentCode);
    assert.equal(body.data.mentor.id, noLimitMentorId);
    assert.equal(body.data.assignedBy.id, departmentHeadId);
    assert.equal(body.data.status, 'ACTIVE');
    assert.equal(body.data.currentlyAssignedStudents, 1);
    assert.ok(body.data.assignedAt);
  });

  it('rejects duplicate, missing, inactive, and at-capacity assignments', async () => {
    const duplicateStudentCode = studentCodes.get('no-limit-success');
    const inactiveStudentCode = studentCodes.get('inactive-target');
    const fullStudentCode = studentCodes.get('full-target');
    assert.ok(duplicateStudentCode);
    assert.ok(inactiveStudentCode);
    assert.ok(fullStudentCode);

    const duplicate = await assign(duplicateStudentCode, limitedMentorId);
    assert.equal(duplicate.status, 409);

    const missingMentor = await assign(
      inactiveStudentCode,
      `${testPrefix}-missing-mentor`
    );
    assert.equal(missingMentor.status, 404);

    const inactiveMentor = await assign(inactiveStudentCode, inactiveMentorId);
    assert.equal(inactiveMentor.status, 409);

    const fullMentor = await assign(fullStudentCode, fullMentorId);
    assert.equal(fullMentor.status, 409);

    const missingStudent = await assign(
      `${testPrefix}-missing-student`,
      noLimitMentorId
    );
    assert.equal(missingStudent.status, 404);
  });

  it('prevents concurrent duplicate assignments and capacity overflow', async () => {
    const duplicateRaceCode = studentCodes.get('duplicate-race');
    const capacityRaceACode = studentCodes.get('capacity-race-a');
    const capacityRaceBCode = studentCodes.get('capacity-race-b');
    assert.ok(duplicateRaceCode);
    assert.ok(capacityRaceACode);
    assert.ok(capacityRaceBCode);

    const duplicateResults = await Promise.all([
      assign(duplicateRaceCode, noLimitMentorId),
      assign(duplicateRaceCode, limitedMentorId),
    ]);
    assert.deepEqual(
      duplicateResults.map((response) => response.status).sort(),
      [201, 409]
    );

    const capacityResults = await Promise.all([
      assign(capacityRaceACode, limitedMentorId),
      assign(capacityRaceBCode, limitedMentorId),
    ]);
    assert.deepEqual(
      capacityResults.map((response) => response.status).sort(),
      [201, 409]
    );
    assert.equal(
      await prisma.studentMentorAssignment.count({
        where: { mentorId: limitedMentorId, status: 'ACTIVE' },
      }),
      1
    );
  });

  it('reassigns an active student and preserves the previous assignment history', async () => {
    const studentCode = studentCodes.get('already-assigned');
    assert.ok(studentCode);
    const previousAssignment = await prisma.studentMentorAssignment.findFirst({
      where: {
        student: { is: { identifier: studentCode } },
        mentorId: fullMentorId,
        status: 'ACTIVE',
      },
      select: { id: true },
    });
    assert.ok(previousAssignment);

    const fullMentorResponse = await reassign(studentCode, limitedMentorId);
    assert.equal(fullMentorResponse.status, 409);
    const unchangedAssignment = await prisma.studentMentorAssignment.findFirst({
      where: {
        student: { is: { identifier: studentCode } },
        status: 'ACTIVE',
      },
      select: { mentorId: true },
    });
    assert.equal(unchangedAssignment?.mentorId, fullMentorId);

    const sameMentorResponse = await reassign(studentCode, fullMentorId);
    assert.equal(sameMentorResponse.status, 409);

    const targetWorkloadBefore = await prisma.studentMentorAssignment.count({
      where: { mentorId: noLimitMentorId, status: 'ACTIVE' },
    });
    const response = await reassign(studentCode, noLimitMentorId);
    const body = (await response.json()) as {
      success: boolean;
      data: {
        mentor: { id: string };
        assignedBy: { id: string };
        status: string;
        currentlyAssignedStudents: number;
      };
    };
    assert.equal(response.status, 201);
    assert.equal(body.success, true);
    assert.equal(body.data.mentor.id, noLimitMentorId);
    assert.equal(body.data.assignedBy.id, departmentHeadId);
    assert.equal(body.data.status, 'ACTIVE');
    assert.equal(
      body.data.currentlyAssignedStudents,
      targetWorkloadBefore + 1
    );

    const history = await prisma.studentMentorAssignment.findMany({
      where: { student: { is: { identifier: studentCode } } },
      orderBy: { createdAt: 'asc' },
      select: { id: true, mentorId: true, status: true, endedAt: true },
    });
    assert.equal(history.length, 2);
    assert.equal(history[0].id, previousAssignment.id);
    assert.equal(history[0].mentorId, fullMentorId);
    assert.equal(history[0].status, 'ENDED');
    assert.ok(history[0].endedAt);
    assert.equal(history[1].mentorId, noLimitMentorId);
    assert.equal(history[1].status, 'ACTIVE');
    assert.equal(history[1].endedAt, null);
  });
});
