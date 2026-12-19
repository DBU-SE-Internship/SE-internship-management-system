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
let sourceCapacityId = '';
let targetCapacityId = '';
let openCapacityId = '';
let openCompanyId = '';
const testPrefix = `dh-student-api-${process.pid}-${Date.now()}`;
const testBatch = String(new Date().getFullYear() + 5 + (process.pid % 6_000));
const legacyBatchYear = String(Number(testBatch) - 1);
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
  cgpa?: number;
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
          cgpa: input.cgpa ?? null,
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
      where: { studentId: { in: ids } },
    });
  }
  const fixtureCompanies = await prisma.company.findMany({
    where: { name: { startsWith: `${testPrefix}-placement-` } },
    select: { id: true },
  });
  if (fixtureCompanies.length > 0) {
    await prisma.companyCapacity.deleteMany({
      where: { companyId: { in: fixtureCompanies.map((company) => company.id) } },
    });
    await prisma.company.deleteMany({
      where: { id: { in: fixtureCompanies.map((company) => company.id) } },
    });
  }
  if (ids.length > 0) {
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
    fixtureUserIds.length = 0;
  }
  sourceCapacityId = '';
  targetCapacityId = '';
  openCapacityId = '';
  openCompanyId = '';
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

    const assignedStudentId = await createStudentFixture({
      key: 'assigned',
      firstName: 'Aster',
      lastName: 'Abebe',
      studentId: `${testPrefix}-DBU-A`,
      batch: testBatch,
      cgpa: 3.82,
    });
    const historicalStudentId = await createStudentFixture({
      key: 'historical',
      firstName: 'Birtukan',
      lastName: 'Zerihun',
      studentId: `${testPrefix}-DBU-B`,
      batch: testBatch,
    });
    await createStudentFixture({
      key: 'unassigned',
      firstName: 'Kidist',
      lastName: 'Tadesse',
      studentId: `${testPrefix}-DBU-C`,
      batch: testBatch,
    });
    await createStudentFixture({
      key: 'other-year',
      firstName: 'Dawit',
      lastName: 'Bekele',
      studentId: `${testPrefix}-DBU-D`,
      batch: `${legacyBatchYear} E.C.`,
    });

    await prisma.studentMentorAssignment.createMany({
      data: [
        {
          studentId: assignedStudentId,
          mentorId,
          status: 'ACTIVE',
          assignedById: departmentHeadId,
        },
        {
          studentId: historicalStudentId,
          mentorId,
          status: 'ENDED',
          endedAt: new Date('2026-06-30T00:00:00.000Z'),
          assignedById: departmentHeadId,
        },
      ],
    });

    const companyNames = ['source', 'target', 'open'].map(
      (key) => `${testPrefix}-placement-${key}`
    );
    const companies = await Promise.all(
      companyNames.map((name) =>
        prisma.company.create({
          data: {
            name,
            industrySector: 'Software Engineering',
            address: 'Test Address',
          },
          select: { id: true },
        })
      )
    );
    const [sourceCapacity, targetCapacity, openCapacity] = await Promise.all(
      companies.map((company, index) =>
        prisma.companyCapacity.create({
          data: {
            companyId: company.id,
            title: `Internship ${index + 1}`,
            academicYear: testBatch,
            totalSlots: 1,
            remainingSlots: 0,
            status: 'APPROVED',
            createdById: departmentHeadId,
          },
          select: { id: true },
        })
      )
    );
    sourceCapacityId = sourceCapacity.id;
    targetCapacityId = targetCapacity.id;
    openCapacityId = openCapacity.id;
    openCompanyId = companies[2].id;

    const fixturePlacements = [
      { studentId: assignedStudentId, companyId: companies[0].id, capacityId: sourceCapacityId },
      { studentId: historicalStudentId, companyId: companies[1].id, capacityId: targetCapacityId },
    ];
    await prisma.placement.createMany({
      data: fixturePlacements.map((placement) => ({
        ...placement,
        academicYear: testBatch,
        startDate: new Date(`${testBatch}-09-01T00:00:00.000Z`),
        endDate: new Date(`${Number(testBatch) + 1}-01-31T00:00:00.000Z`),
        status: 'ASSIGNED',
        assignedById: departmentHeadId,
      })),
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

  it('updates only the student account status and preserves enrollment and placement data', async () => {
    const studentId = `${testPrefix}-DBU-C`;
    const response = await fetch(
      `${baseUrl}/api/department-head/students/${encodeURIComponent(studentId)}/status`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: departmentHeadCookie,
        },
        body: JSON.stringify({ status: USER_STATUSES.INACTIVE }),
      }
    );
    assert.equal(response.status, 200);

    const student = await prisma.studentProfile.findUnique({
      where: { studentId },
      select: {
        enrollmentStatus: true,
        user: { select: { id: true, status: true } },
      },
    });
    assert.ok(student);
    assert.equal(student.user.status, USER_STATUSES.INACTIVE);
    assert.equal(student.enrollmentStatus, 'ACTIVE');
    assert.equal(
      await prisma.placement.count({ where: { studentId: student.user.id } }),
      0
    );

    const reactivateResponse = await fetch(
      `${baseUrl}/api/department-head/students/${encodeURIComponent(studentId)}/status`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: departmentHeadCookie,
        },
        body: JSON.stringify({ status: USER_STATUSES.ACTIVE }),
      }
    );
    assert.equal(reactivateResponse.status, 200);
  });

  it('combines name search, academic-year, assignment filters, and pagination', async () => {
    const assignedQuery = new URLSearchParams({
      search: `${testPrefix}-DBU-A`,
      academicYear: testBatch,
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
    assert.equal(assignedBody.data[0].academicYear, testBatch);
    assert.equal(assignedBody.data[0].mentorAssignmentStatus, 'ASSIGNED');
    assert.deepEqual(assignedBody.data[0].assignedMentor, {
      id: mentorId,
      name: 'Mentor Fixture',
    });
    assert.equal(assignedBody.data[0].cgpa, 3.82);

    const legacyBatchYearResponse = await fetch(
      `${baseUrl}/api/department-head/students?${new URLSearchParams({
        academicYear: legacyBatchYear,
      })}`,
      { headers: { Cookie: departmentHeadCookie } }
    );
    const legacyBatchYearBody = (await legacyBatchYearResponse.json()) as {
      data: Array<{ studentId: string; academicYear: string }>;
      pagination: { totalItems: number };
    };
    assert.equal(legacyBatchYearResponse.status, 200);
    assert.equal(legacyBatchYearBody.pagination.totalItems, 1);
    assert.equal(legacyBatchYearBody.data[0].studentId, `${testPrefix}-DBU-D`);
    assert.equal(
      legacyBatchYearBody.data[0].academicYear,
      `${legacyBatchYear} E.C.`
    );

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
      academicYear: testBatch,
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

  it('supports capacity-safe manual internship switching and unassignment', async () => {
    const optionsResponse = await fetch(
      `${baseUrl}/api/department-head/students/${encodeURIComponent(`${testPrefix}-DBU-A`)}/placement-options`,
      { headers: { Cookie: departmentHeadCookie } }
    );
    const optionsBody = (await optionsResponse.json()) as {
      data: Array<{
        capacityId: string;
        companyId: string;
        companyName: string;
        title: string;
        academicYear: string;
        totalCapacity: number;
        currentlyAssignedStudents: number;
        remainingCapacity: number;
      }>;
    };
    assert.equal(optionsResponse.status, 200);
    assert.deepEqual(optionsBody.data, [
      {
        capacityId: openCapacityId,
        companyId: openCompanyId,
        companyName: `${testPrefix}-placement-open`,
        title: 'Internship 3',
        academicYear: testBatch,
        totalCapacity: 1,
        currentlyAssignedStudents: 0,
        remainingCapacity: 1,
      },
    ]);

    const fullCapacityResponse = await fetch(
      `${baseUrl}/api/department-head/students/${encodeURIComponent(`${testPrefix}-DBU-A`)}/placement`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: departmentHeadCookie,
        },
        body: JSON.stringify({ capacityId: targetCapacityId }),
      }
    );
    assert.equal(fullCapacityResponse.status, 409);

    const firstUnassignResponse = await fetch(
      `${baseUrl}/api/department-head/students/${encodeURIComponent(`${testPrefix}-DBU-A`)}/placement`,
      { method: 'DELETE', headers: { Cookie: departmentHeadCookie } }
    );
    const secondUnassignResponse = await fetch(
      `${baseUrl}/api/department-head/students/${encodeURIComponent(`${testPrefix}-DBU-B`)}/placement`,
      { method: 'DELETE', headers: { Cookie: departmentHeadCookie } }
    );
    assert.equal(firstUnassignResponse.status, 200);
    assert.equal(secondUnassignResponse.status, 200);

    const assignFirstStudent = await fetch(
      `${baseUrl}/api/department-head/students/${encodeURIComponent(`${testPrefix}-DBU-A`)}/placement`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: departmentHeadCookie,
        },
        body: JSON.stringify({ capacityId: targetCapacityId }),
      }
    );
    const assignSecondStudent = await fetch(
      `${baseUrl}/api/department-head/students/${encodeURIComponent(`${testPrefix}-DBU-B`)}/placement`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: departmentHeadCookie,
        },
        body: JSON.stringify({ capacityId: sourceCapacityId }),
      }
    );
    assert.equal(assignFirstStudent.status, 200);
    assert.equal(assignSecondStudent.status, 200);

    const refreshedListResponse = await fetch(
      `${baseUrl}/api/department-head/students?${new URLSearchParams({
        search: `${testPrefix}-DBU-A`,
      })}`,
      { headers: { Cookie: departmentHeadCookie } }
    );
    const refreshedListBody = (await refreshedListResponse.json()) as {
      data: Array<{
        placement: { capacityId: string | null; status: string } | null;
      }>;
    };
    assert.equal(refreshedListResponse.status, 200);
    assert.equal(refreshedListBody.data[0]?.placement?.capacityId, targetCapacityId);
    assert.equal(refreshedListBody.data[0]?.placement?.status, 'ASSIGNED');

    const duplicateActivePlacementResponse = await fetch(
      `${baseUrl}/api/department-head/students/${encodeURIComponent(`${testPrefix}-DBU-A`)}/placement`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: departmentHeadCookie,
        },
        body: JSON.stringify({ capacityId: targetCapacityId }),
      }
    );
    assert.equal(duplicateActivePlacementResponse.status, 409);

    const finalUnassignFirst = await fetch(
      `${baseUrl}/api/department-head/students/${encodeURIComponent(`${testPrefix}-DBU-A`)}/placement`,
      { method: 'DELETE', headers: { Cookie: departmentHeadCookie } }
    );
    const finalUnassignSecond = await fetch(
      `${baseUrl}/api/department-head/students/${encodeURIComponent(`${testPrefix}-DBU-B`)}/placement`,
      { method: 'DELETE', headers: { Cookie: departmentHeadCookie } }
    );
    assert.equal(finalUnassignFirst.status, 200);
    assert.equal(finalUnassignSecond.status, 200);

    const concurrentAssignments = await Promise.all([
      fetch(
        `${baseUrl}/api/department-head/students/${encodeURIComponent(`${testPrefix}-DBU-A`)}/placement`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Cookie: departmentHeadCookie,
          },
          body: JSON.stringify({ capacityId: openCapacityId }),
        }
      ),
      fetch(
        `${baseUrl}/api/department-head/students/${encodeURIComponent(`${testPrefix}-DBU-B`)}/placement`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Cookie: departmentHeadCookie,
          },
          body: JSON.stringify({ capacityId: openCapacityId }),
        }
      ),
    ]);
    assert.deepEqual(
      concurrentAssignments.map((response) => response.status).sort(),
      [200, 409]
    );

    const capacity = await prisma.companyCapacity.findUniqueOrThrow({
      where: { id: openCapacityId },
      select: { remainingSlots: true },
    });
    const activeAssignments = await prisma.placement.count({
      where: {
        capacityId: openCapacityId,
        status: { in: ['ASSIGNED', 'ACTIVE'] },
      },
    });
    assert.equal(activeAssignments, 1);
    assert.equal(capacity.remainingSlots, 0);
  });

  it('returns student profile, persisted CGPA, and current mentor details', async () => {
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
    assert.equal(body.data.academicYear, testBatch);
    assert.equal(body.data.cgpa, 3.82);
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
