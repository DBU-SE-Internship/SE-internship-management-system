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
let studentCookie = '';
let mentorId = '';
let companyId = '';
const testPrefix = `dh-student-api-${process.pid}-${Date.now()}`;
const fixtureUserIds: string[] = [];

function extractSessionCookie(setCookieHeaders: string[]): string {
  const tokenCookie = setCookieHeaders.find((cookie) =>
    cookie.startsWith('better-auth.session_token=')
  );
  assert.ok(tokenCookie, 'Expected better-auth.session_token in Set-Cookie');
  return tokenCookie.split(';')[0];
}

async function createLogin(input: {
  key: string;
  role: typeof ROLES.DEPARTMENT_HEAD | typeof ROLES.STUDENT;
}): Promise<{ id: string; cookie: string }> {
  const email = `${testPrefix}-${input.key}@example.test`;
  const password = `Test-${Date.now()}-${input.key}!`;
  const identifier = `${testPrefix}-${input.key}`;
  const created = await auth.api.signUpEmail({
    body: {
      name: `Test ${input.key}`,
      email,
      password,
      identifier,
      role: input.role,
      portalType: PORTAL_TYPES.INSIDER,
      status: USER_STATUSES.ACTIVE,
    },
  });
  assert.ok(created?.user, `Failed to create ${input.key} fixture user`);
  const userId = created.user.id;
  fixtureUserIds.push(userId);

  await prisma.user.update({
    where: { id: userId },
    data: { emailVerified: true, status: USER_STATUSES.ACTIVE },
  });

  const response = await fetch(`${baseUrl}/api/portal-auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(response.status, 200);
  return {
    id: userId,
    cookie: extractSessionCookie(response.headers.getSetCookie()),
  };
}

async function createStudentFixture(input: {
  key: string;
  firstName: string;
  lastName: string;
  studentId: string;
  batch: string;
}): Promise<string> {
  const user = await prisma.user.create({
    data: {
      name: `${input.firstName} ${input.lastName}`,
      identifier: input.studentId,
      email: `${testPrefix}-${input.key}@example.test`,
      phoneNumber: '+251911000001',
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
      status: USER_STATUSES.ACTIVE,
      studentProfile: {
        create: {
          studentId: input.studentId,
          firstName: input.firstName,
          lastName: input.lastName,
          gender: 'FEMALE',
          department: 'SE',
          program: 'REGULAR',
          batch: input.batch,
          enrollmentStatus: 'ACTIVE',
        },
      },
    },
    select: { id: true },
  });
  fixtureUserIds.push(user.id);
  return user.id;
}

async function cleanupFixtures(): Promise<void> {
  const ids = [...fixtureUserIds];
  if (ids.length > 0) {
    await prisma.placement.deleteMany({
      where: { studentId: { in: ids } },
    });
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
    fixtureUserIds.length = 0;
  }
  if (companyId) {
    await prisma.company.deleteMany({ where: { id: companyId } });
    companyId = '';
  }
  departmentHeadId = '';
  mentorId = '';
}

describe('Department Head student management API', () => {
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

    const departmentHead = await createLogin({
      key: 'department-head',
      role: ROLES.DEPARTMENT_HEAD,
    });
    departmentHeadId = departmentHead.id;
    departmentHeadCookie = departmentHead.cookie;

    const student = await createLogin({
      key: 'unauthorized-student',
      role: ROLES.STUDENT,
    });
    studentCookie = student.cookie;

    const mentor = await prisma.user.create({
      data: {
        name: 'Dr. Mentor Fixture',
        identifier: `${testPrefix}-mentor`,
        email: `${testPrefix}-mentor@example.test`,
        role: ROLES.MENTOR,
        portalType: PORTAL_TYPES.INSIDER,
        status: USER_STATUSES.ACTIVE,
        mentorProfile: {
          create: {
            title: 'Dr',
            firstName: 'Mentor',
            lastName: 'Fixture',
          },
        },
      },
      select: { id: true },
    });
    mentorId = mentor.id;
    fixtureUserIds.push(mentorId);

    const company = await prisma.company.create({
      data: {
        name: `${testPrefix} Company`,
        industrySector: 'Software',
        address: 'Test Address',
      },
      select: { id: true },
    });
    companyId = company.id;

    const assignedStudentId = await createStudentFixture({
      key: 'assigned',
      firstName: 'Aster',
      lastName: 'Abebe',
      studentId: `${testPrefix}-DBU-A`,
      batch: '2022',
    });
    const historicalStudentId = await createStudentFixture({
      key: 'historical',
      firstName: 'Birtukan',
      lastName: 'Zerihun',
      studentId: `${testPrefix}-DBU-B`,
      batch: '2022',
    });
    await createStudentFixture({
      key: 'unassigned',
      firstName: 'Kidist',
      lastName: 'Tadesse',
      studentId: `${testPrefix}-DBU-C`,
      batch: '2022',
    });
    await createStudentFixture({
      key: 'other-year',
      firstName: 'Dawit',
      lastName: 'Bekele',
      studentId: `${testPrefix}-DBU-D`,
      batch: '2021',
    });

    await prisma.placement.createMany({
      data: [
        {
          studentId: assignedStudentId,
          companyId,
          mentorId,
          academicYear: '2026/27',
          startDate: new Date('2026-09-01T00:00:00.000Z'),
          endDate: new Date('2027-06-30T00:00:00.000Z'),
          status: 'ACTIVE',
          assignedById: departmentHeadId,
        },
        {
          studentId: historicalStudentId,
          companyId,
          mentorId,
          academicYear: '2025/26',
          startDate: new Date('2025-09-01T00:00:00.000Z'),
          endDate: new Date('2026-06-30T00:00:00.000Z'),
          status: 'COMPLETED',
          assignedById: departmentHeadId,
        },
      ],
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

  it('requires Department Head authorization', async () => {
    const unauthenticated = await fetch(`${baseUrl}/api/department-head/students`);
    assert.equal(unauthenticated.status, 401);

    const studentResponse = await fetch(`${baseUrl}/api/department-head/students`, {
      headers: { Cookie: studentCookie },
    });
    assert.equal(studentResponse.status, 403);
  });

  it('combines name search, academic-year, assignment filters, and pagination', async () => {
    const assignedQuery = new URLSearchParams({
      search: 'Aster Abebe',
      academicYear: '2022',
      mentorAssignmentStatus: 'ASSIGNED',
    });
    const assignedResponse = await fetch(
      `${baseUrl}/api/department-head/students?${assignedQuery}`,
      { headers: { Cookie: departmentHeadCookie } }
    );
    const assignedBody = (await assignedResponse.json()) as {
      success: boolean;
      data: Array<{
        studentId: string;
        academicYear: string;
        mentorAssignmentStatus: string;
        assignedMentor: { id: string; name: string } | null;
        cgpa: number | null;
      }>;
      pagination: { totalItems: number };
    };

    assert.equal(assignedResponse.status, 200);
    assert.equal(assignedBody.success, true);
    assert.equal(assignedBody.pagination.totalItems, 1);
    assert.equal(assignedBody.data[0].studentId, `${testPrefix}-DBU-A`);
    assert.equal(assignedBody.data[0].academicYear, '2022');
    assert.equal(assignedBody.data[0].mentorAssignmentStatus, 'ASSIGNED');
    assert.deepEqual(assignedBody.data[0].assignedMentor, {
      id: mentorId,
      name: 'Mentor Fixture',
    });
    assert.equal(assignedBody.data[0].cgpa, null);

    const studentIdSearch = await fetch(
      `${baseUrl}/api/department-head/students?${new URLSearchParams({
        search: `${testPrefix}-DBU-A`,
      })}`,
      { headers: { Cookie: departmentHeadCookie } }
    );
    const studentIdSearchBody = (await studentIdSearch.json()) as {
      data: Array<{ studentId: string }>;
      pagination: { totalItems: number };
    };
    assert.equal(studentIdSearch.status, 200);
    assert.equal(studentIdSearchBody.pagination.totalItems, 1);
    assert.equal(studentIdSearchBody.data[0].studentId, `${testPrefix}-DBU-A`);

    const unassignedQuery = new URLSearchParams({
      academicYear: '2022',
      mentorAssignmentStatus: 'NOT_ASSIGNED',
      limit: '1',
    });
    const firstPageResponse = await fetch(
      `${baseUrl}/api/department-head/students?${unassignedQuery}`,
      { headers: { Cookie: departmentHeadCookie } }
    );
    const firstPageBody = (await firstPageResponse.json()) as {
      data: Array<{ studentId: string; mentorAssignmentStatus: string }>;
      pagination: {
        totalItems: number;
        hasNextPage: boolean;
        hasPrevPage: boolean;
      };
    };
    assert.equal(firstPageResponse.status, 200);
    assert.equal(firstPageBody.pagination.totalItems, 2);
    assert.equal(firstPageBody.pagination.hasNextPage, true);
    assert.equal(firstPageBody.pagination.hasPrevPage, false);
    assert.equal(firstPageBody.data[0].mentorAssignmentStatus, 'NOT_ASSIGNED');

    unassignedQuery.set('page', '2');
    const secondPageResponse = await fetch(
      `${baseUrl}/api/department-head/students?${unassignedQuery}`,
      { headers: { Cookie: departmentHeadCookie } }
    );
    const secondPageBody = (await secondPageResponse.json()) as {
      data: Array<{ studentId: string }>;
      pagination: { hasNextPage: boolean; hasPrevPage: boolean };
    };
    assert.equal(secondPageResponse.status, 200);
    assert.equal(secondPageBody.pagination.hasNextPage, false);
    assert.equal(secondPageBody.pagination.hasPrevPage, true);
    assert.notEqual(firstPageBody.data[0].studentId, secondPageBody.data[0].studentId);
  });

  it('returns student profile and current mentor details without inventing GPA data', async () => {
    const response = await fetch(
      `${baseUrl}/api/department-head/students/${encodeURIComponent(`${testPrefix}-DBU-A`)}`,
      { headers: { Cookie: departmentHeadCookie } }
    );
    const body = (await response.json()) as {
      success: boolean;
      data: {
        studentId: string;
        fullName: string;
        gender: string;
        email: string;
        phoneNumber: string | null;
        department: string;
        program: string;
        academicYear: string;
        cgpa: number | null;
        studentStatus: string;
        accountStatus: string;
        mentorAssignmentStatus: string;
        assignedMentor: { id: string; name: string } | null;
      };
    };

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.studentId, `${testPrefix}-DBU-A`);
    assert.equal(body.data.fullName, 'Aster Abebe');
    assert.equal(body.data.gender, 'FEMALE');
    assert.equal(body.data.email, `${testPrefix}-assigned@example.test`);
    assert.equal(body.data.phoneNumber, '+251911000001');
    assert.equal(body.data.department, 'SE');
    assert.equal(body.data.program, 'REGULAR');
    assert.equal(body.data.academicYear, '2022');
    assert.equal(body.data.cgpa, null);
    assert.equal(body.data.studentStatus, 'ACTIVE');
    assert.equal(body.data.accountStatus, 'ACTIVE');
    assert.equal(body.data.mentorAssignmentStatus, 'ASSIGNED');
    assert.equal(body.data.assignedMentor?.id, mentorId);
  });

  it('returns a validation error for invalid filters and 404 for an unknown student ID', async () => {
    const invalidQuery = await fetch(
      `${baseUrl}/api/department-head/students?page=0`,
      { headers: { Cookie: departmentHeadCookie } }
    );
    assert.equal(invalidQuery.status, 422);

    const missingStudent = await fetch(
      `${baseUrl}/api/department-head/students/${encodeURIComponent(`${testPrefix}-missing`)}`,
      { headers: { Cookie: departmentHeadCookie } }
    );
    assert.equal(missingStudent.status, 404);
  });
});
