import 'dotenv/config';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import app from '../../app';
import { prisma } from '../../config/prisma';
import { PORTAL_TYPES, ROLES, USER_STATUSES } from '../../shared/constants/roles';

let server: Server | undefined;
let baseUrl = '';
let departmentHeadCookie = '';
let departmentHeadId = '';
let mentorId = '';
let companyId = '';
const testPrefix = `dh-assignment-overview-${process.pid}-${Date.now()}`;
const fixtureUserIds: string[] = [];
const fixtureUserIdsByKey = new Map<string, string>();

function extractSessionCookie(setCookieHeaders: string[]): string {
  const tokenCookie = setCookieHeaders.find((cookie) =>
    cookie.startsWith('better-auth.session_token=')
  );
  assert.ok(tokenCookie, 'Expected better-auth.session_token in Set-Cookie');
  return tokenCookie.split(';')[0];
}

async function cleanupFixtures(): Promise<void> {
  if (fixtureUserIds.length > 0) {
    await prisma.studentMentorAssignment.deleteMany({
      where: {
        OR: [
          { studentId: { in: fixtureUserIds } },
          ...(mentorId ? [{ mentorId }] : []),
        ],
      },
    });
  }
  if (mentorId) {
    await prisma.placement.deleteMany({ where: { mentorId } });
  }
  if (companyId) {
    await prisma.company.deleteMany({ where: { id: companyId } });
  }
  if (fixtureUserIds.length > 0) {
    await prisma.user.deleteMany({ where: { id: { in: fixtureUserIds } } });
    fixtureUserIds.length = 0;
    fixtureUserIdsByKey.clear();
  }
  mentorId = '';
  companyId = '';
}

async function createFixtureUser(input: {
  key: string;
  role: typeof ROLES.MENTOR | typeof ROLES.STUDENT;
  studentProfile?: boolean;
  mentorProfile?: boolean;
  firstName?: string;
  lastName?: string;
  studentId?: string;
}): Promise<string> {
  const firstName = input.firstName ?? 'Test';
  const lastName = input.lastName ?? input.key;
  const user = await prisma.user.create({
    data: {
      name: `${firstName} ${lastName}`,
      identifier: `${testPrefix}-${input.key}`,
      email: `${testPrefix}-${input.key}@example.test`,
      role: input.role,
      portalType: PORTAL_TYPES.INSIDER,
      status: USER_STATUSES.ACTIVE,
      ...(input.studentProfile
        ? {
            studentProfile: {
              create: {
                studentId: input.studentId ?? `${testPrefix}-${input.key}`,
                firstName,
                lastName,
                department: 'SE',
                program: 'REGULAR',
                batch: '2022',
              },
            },
          }
        : {}),
      ...(input.mentorProfile
        ? {
            mentorProfile: {
              create: {
                title: 'Dr',
                firstName,
                lastName,
              },
            },
          }
        : {}),
    },
    select: { id: true },
  });
  fixtureUserIds.push(user.id);
  fixtureUserIdsByKey.set(input.key, user.id);
  return user.id;
}

async function createPlacement(input: {
  studentId: string;
  academicYear: string;
  status: 'ASSIGNED' | 'ACTIVE' | 'COMPLETED' | 'TERMINATED';
}): Promise<string> {
  const placement = await prisma.placement.create({
    data: {
      studentId: input.studentId,
      companyId,
      mentorId,
      academicYear: input.academicYear,
      startDate: new Date('2026-09-01T00:00:00.000Z'),
      endDate: new Date('2027-06-30T00:00:00.000Z'),
      status: input.status,
      assignedById: departmentHeadId,
    },
    select: { id: true },
  });
  return placement.id;
}

async function createMentorAssignment(input: {
  studentId: string;
  status: 'ACTIVE' | 'ENDED';
}): Promise<void> {
  await prisma.studentMentorAssignment.create({
    data: {
      studentId: input.studentId,
      mentorId,
      assignedById: departmentHeadId,
      status: input.status,
      ...(input.status === 'ENDED'
        ? { endedAt: new Date('2026-06-30T00:00:00.000Z') }
        : {}),
    },
  });
}

describe('Department Head mentor assignment overview API', () => {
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

    const loginResponse = await fetch(`${baseUrl}/api/portal-auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: process.env.SEED_DH_EMAIL || 'head.se@dbu.edu.et',
        password: process.env.SEED_DH_PASSWORD || 'Admin@12345',
      }),
    });
    assert.equal(loginResponse.status, 200);
    departmentHeadCookie = extractSessionCookie(loginResponse.headers.getSetCookie());

    const departmentHead = await prisma.user.findUnique({
      where: { email: process.env.SEED_DH_EMAIL || 'head.se@dbu.edu.et' },
      select: { id: true },
    });
    assert.ok(departmentHead, 'Expected seeded Department Head user');
    departmentHeadId = departmentHead.id;

    const mentor = await createFixtureUser({
      key: 'mentor',
      role: ROLES.MENTOR,
      mentorProfile: true,
      firstName: 'Mentor',
      lastName: 'Fixture',
    });
    mentorId = mentor;

    const company = await prisma.company.create({
      data: {
        name: `${testPrefix} Company`,
        industrySector: 'Software',
        address: 'Test Address',
      },
      select: { id: true },
    });
    companyId = company.id;

    const firstStudent = await createFixtureUser({
      key: 'student-a',
      role: ROLES.STUDENT,
      studentProfile: true,
      firstName: 'Aster',
      lastName: 'Abebe',
      studentId: `${testPrefix}-DBU-A`,
    });
    const secondStudent = await createFixtureUser({
      key: 'student-b',
      role: ROLES.STUDENT,
      studentProfile: true,
      firstName: 'Birtukan',
      lastName: 'Zerihun',
      studentId: `${testPrefix}-DBU-B`,
    });
    const nonStudentWithProfile = await createFixtureUser({
      key: 'wrong-role',
      role: ROLES.MENTOR,
      studentProfile: true,
      firstName: 'Not',
      lastName: 'Student',
    });
    const studentWithoutProfile = await createFixtureUser({
      key: 'no-profile',
      role: ROLES.STUDENT,
    });

    await createPlacement({
      studentId: firstStudent,
      academicYear: '2026/27',
      status: 'ASSIGNED',
    });
    await createPlacement({
      studentId: secondStudent,
      academicYear: '2025/26',
      status: 'COMPLETED',
    });
    await createPlacement({
      studentId: nonStudentWithProfile,
      academicYear: '2026/27',
      status: 'ACTIVE',
    });
    await createPlacement({
      studentId: studentWithoutProfile,
      academicYear: '2026/27',
      status: 'ACTIVE',
    });
    await createMentorAssignment({
      studentId: firstStudent,
      status: 'ACTIVE',
    });
    await createMentorAssignment({
      studentId: secondStudent,
      status: 'ENDED',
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

  it('requires an authenticated Department Head session', async () => {
    const response = await fetch(
      `${baseUrl}/api/department-head/mentors/${mentorId}/assigned-students`
    );
    assert.equal(response.status, 401);
  });

  it('returns only valid student assignments with search, filters, and pagination', async () => {
    const query = new URLSearchParams({
      search: testPrefix,
      limit: '1',
    });
    const firstResponse = await fetch(
      `${baseUrl}/api/department-head/mentors/${mentorId}/assigned-students?${query}`,
      { headers: { Cookie: departmentHeadCookie } }
    );
    const firstBody = (await firstResponse.json()) as {
      success: boolean;
      data: Array<{
        student: { studentId: string; name: string; department: string; batch: string; cgpa: number | null };
        assignment: {
          academicYear: string;
          status: string;
          startDate: string;
          endDate: string;
          assignedBy: { id: string; name: string };
        };
        company: { id: string; name: string };
      }>;
      pagination: { totalItems: number; hasNextPage: boolean; hasPrevPage: boolean };
    };

    assert.equal(firstResponse.status, 200);
    assert.equal(firstBody.success, true);
    assert.equal(firstBody.data.length, 1);
    assert.ok(
      [`${testPrefix}-DBU-A`, `${testPrefix}-DBU-B`].includes(
        firstBody.data[0].student.studentId
      )
    );
    assert.equal(firstBody.data[0].student.department, 'SE');
    assert.equal(firstBody.data[0].student.batch, '2022');
    assert.equal(firstBody.data[0].student.cgpa, null);
    assert.ok(firstBody.data[0].assignment.startDate);
    assert.ok(firstBody.data[0].assignment.endDate);
    assert.equal(firstBody.data[0].assignment.assignedBy.id, departmentHeadId);
    assert.equal(firstBody.data[0].company.id, companyId);
    assert.equal(firstBody.pagination.totalItems, 2);
    assert.equal(firstBody.pagination.hasNextPage, true);
    assert.equal(firstBody.pagination.hasPrevPage, false);

    query.set('page', '2');
    const secondPageResponse = await fetch(
      `${baseUrl}/api/department-head/mentors/${mentorId}/assigned-students?${query}`,
      { headers: { Cookie: departmentHeadCookie } }
    );
    const secondPageBody = (await secondPageResponse.json()) as {
      data: Array<{ student: { studentId: string } }>;
      pagination: { hasNextPage: boolean; hasPrevPage: boolean };
    };

    assert.equal(secondPageResponse.status, 200);
    assert.equal(secondPageBody.data.length, 1);
    assert.notEqual(
      firstBody.data[0].student.studentId,
      secondPageBody.data[0].student.studentId
    );
    assert.equal(secondPageBody.pagination.hasNextPage, false);
    assert.equal(secondPageBody.pagination.hasPrevPage, true);

    query.set('page', '1');
    query.set('academicYear', '2025/26');
    query.set('status', 'COMPLETED');
    query.delete('limit');
    const secondResponse = await fetch(
      `${baseUrl}/api/department-head/mentors/${mentorId}/assigned-students?${query}`,
      { headers: { Cookie: departmentHeadCookie } }
    );
    const secondBody = (await secondResponse.json()) as {
      data: Array<{ student: { studentId: string }; assignment: { status: string } }>;
      pagination: { totalItems: number };
    };

    assert.equal(secondResponse.status, 200);
    assert.equal(secondBody.pagination.totalItems, 1);
    assert.equal(secondBody.data[0].student.studentId, `${testPrefix}-DBU-B`);
    assert.equal(secondBody.data[0].assignment.status, 'COMPLETED');

    const currentResponse = await fetch(
      `${baseUrl}/api/department-head/mentors/${mentorId}/assigned-students?${new URLSearchParams({
        search: testPrefix,
        currentOnly: 'true',
      })}`,
      { headers: { Cookie: departmentHeadCookie } }
    );
    const currentBody = (await currentResponse.json()) as {
      data: Array<{ assignment: { status: string } }>;
      pagination: { totalItems: number };
    };
    assert.equal(currentResponse.status, 200);
    assert.equal(currentBody.pagination.totalItems, 1);
    assert.equal(currentBody.data[0].assignment.status, 'ASSIGNED');
  });

  it('returns 404 when the requested mentor does not exist or is not a mentor', async () => {
    const response = await fetch(
      `${baseUrl}/api/department-head/mentors/${encodeURIComponent('missing-mentor')}/assigned-students`,
      { headers: { Cookie: departmentHeadCookie } }
    );
    const body = (await response.json()) as {
      success: boolean;
      error: { code: string };
    };

    assert.equal(response.status, 404);
    assert.equal(body.success, false);
    assert.equal(body.error.code, 'NOT_FOUND');
  });

  it('calculates workload and capacity availability from active mentor assignments', async () => {
    const workloadUrl = `${baseUrl}/api/department-head/mentors/workload?${new URLSearchParams({
      search: `${testPrefix}-mentor`,
    })}`;
    const readWorkload = async () => {
      const response = await fetch(workloadUrl, {
        headers: { Cookie: departmentHeadCookie },
      });
      const body = (await response.json()) as {
        data: Array<{
          mentorId: string;
          currentlyAssignedStudents: number;
          availability: {
            capacityEnabled: boolean;
            status: string;
            maximumStudents: number | null;
            canAcceptAdditionalStudents: boolean;
          };
        }>;
        pagination: { totalItems: number };
      };
      assert.equal(response.status, 200);
      assert.equal(body.pagination.totalItems, 1);
      assert.equal(body.data[0].mentorId, mentorId);
      return body.data[0];
    };

    const firstStudentId = fixtureUserIdsByKey.get('student-a');
    const secondStudentId = fixtureUserIdsByKey.get('student-b');
    assert.ok(firstStudentId);
    assert.ok(secondStudentId);

    const duplicatePlacementId = await createPlacement({
      studentId: firstStudentId,
      academicYear: '2026/27',
      status: 'ACTIVE',
    });

    try {
      const initialWorkload = await readWorkload();
      assert.equal(initialWorkload.currentlyAssignedStudents, 1);
      assert.deepEqual(initialWorkload.availability, {
        capacityEnabled: false,
        status: 'NO_LIMIT',
        maximumStudents: null,
        canAcceptAdditionalStudents: true,
      });

      await prisma.studentMentorAssignment.updateMany({
        where: { mentorId, studentId: secondStudentId },
        data: { status: 'ACTIVE', endedAt: null },
      });
      const updatedWorkload = await readWorkload();
      assert.equal(updatedWorkload.currentlyAssignedStudents, 2);

      const updateCapacity = async (capacityEnabled: boolean, maximumStudents?: number) =>
        fetch(`${baseUrl}/api/department-head/mentors/${mentorId}/capacity`, {
          method: 'PATCH',
          headers: {
            Cookie: departmentHeadCookie,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            capacityEnabled,
            ...(maximumStudents !== undefined ? { maximumStudents } : {}),
          }),
        });

      const availableResponse = await updateCapacity(true, 3);
      const availableBody = (await availableResponse.json()) as {
        data: { availability: { status: string; canAcceptAdditionalStudents: boolean } };
      };
      assert.equal(availableResponse.status, 200);
      assert.deepEqual(availableBody.data.availability, {
        capacityEnabled: true,
        maximumStudents: 3,
        status: 'AVAILABLE',
        canAcceptAdditionalStudents: true,
      });

      const belowWorkloadResponse = await updateCapacity(true, 1);
      const belowWorkloadBody = (await belowWorkloadResponse.json()) as {
        success: boolean;
        error: { code: string };
      };
      assert.equal(belowWorkloadResponse.status, 409);
      assert.equal(belowWorkloadBody.success, false);
      assert.equal(belowWorkloadBody.error.code, 'CONFLICT');

      const atCapacityResponse = await updateCapacity(true, 2);
      const atCapacityBody = (await atCapacityResponse.json()) as {
        data: { availability: { status: string; canAcceptAdditionalStudents: boolean } };
      };
      assert.equal(atCapacityResponse.status, 200);
      assert.deepEqual(atCapacityBody.data.availability, {
        capacityEnabled: true,
        maximumStudents: 2,
        status: 'AT_CAPACITY',
        canAcceptAdditionalStudents: false,
      });

      await prisma.mentorProfile.update({
        where: { userId: mentorId },
        data: { maximumStudents: 1 },
      });
      const overCapacityWorkload = await readWorkload();
      assert.equal(overCapacityWorkload.currentlyAssignedStudents, 2);
      assert.equal(overCapacityWorkload.availability.status, 'OVER_CAPACITY');
      assert.equal(
        overCapacityWorkload.availability.canAcceptAdditionalStudents,
        false
      );

      const noLimitResponse = await updateCapacity(false);
      const noLimitBody = (await noLimitResponse.json()) as {
        data: { availability: { capacityEnabled: boolean; maximumStudents: number | null; status: string } };
      };
      assert.equal(noLimitResponse.status, 200);
      assert.deepEqual(noLimitBody.data.availability, {
        capacityEnabled: false,
        maximumStudents: 1,
        status: 'NO_LIMIT',
        canAcceptAdditionalStudents: true,
      });

      const inactiveFilterResponse = await fetch(
        `${baseUrl}/api/department-head/mentors/workload?${new URLSearchParams({
          search: `${testPrefix}-mentor`,
          accountStatus: 'INACTIVE',
        })}`,
        { headers: { Cookie: departmentHeadCookie } }
      );
      const inactiveFilterBody = (await inactiveFilterResponse.json()) as {
        data: unknown[];
        pagination: { totalItems: number };
      };
      assert.equal(inactiveFilterResponse.status, 200);
      assert.equal(inactiveFilterBody.data.length, 0);
      assert.equal(inactiveFilterBody.pagination.totalItems, 0);
    } finally {
      await prisma.studentMentorAssignment.updateMany({
        where: { mentorId, studentId: secondStudentId },
        data: {
          status: 'ENDED',
          endedAt: new Date('2026-06-30T00:00:00.000Z'),
        },
      });
      await prisma.placement.deleteMany({
        where: { id: duplicatePlacementId },
      });
    }
  });

  it('returns dashboard totals derived from persisted mentors and active assignments', async () => {
    const [response, expectedMentors, assignedStudents] = await Promise.all([
      fetch(`${baseUrl}/api/department-head/mentors/overview`, {
        headers: { Cookie: departmentHeadCookie },
      }),
      prisma.mentorProfile.count({
        where: {
          user: {
            is: { role: ROLES.MENTOR, portalType: PORTAL_TYPES.INSIDER },
          },
        },
      }),
      prisma.studentMentorAssignment.findMany({
        where: {
          status: 'ACTIVE',
          student: {
            is: {
              role: ROLES.STUDENT,
              portalType: PORTAL_TYPES.INSIDER,
              studentProfile: { isNot: null },
            },
          },
        },
        select: { studentId: true },
      }),
    ]);
    const body = (await response.json()) as {
      success: boolean;
      data: { totalMentors: number; totalAssignedStudents: number };
    };

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.totalMentors, expectedMentors);
    assert.equal(body.data.totalAssignedStudents, assignedStudents.length);
  });
});
