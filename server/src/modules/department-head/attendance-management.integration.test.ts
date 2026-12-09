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
let departmentHeadCookie = '';
let studentCookie = '';
let studentUserId = '';
let companyId = '';
let placementId = '';
let attendanceIds: string[] = [];
const testPrefix = `dh-attendance-${process.pid}-${Date.now()}`;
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
      name: `Attendance ${input.key}`,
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

async function cleanupFixtures(): Promise<void> {
  if (attendanceIds.length > 0) {
    await prisma.attendance.deleteMany({
      where: { id: { in: attendanceIds } },
    });
    attendanceIds = [];
  }
  if (placementId) {
    await prisma.placement.deleteMany({ where: { id: placementId } });
    placementId = '';
  }
  if (companyId) {
    await prisma.company.deleteMany({ where: { id: companyId } });
    companyId = '';
  }
  if (fixtureUserIds.length > 0) {
    await prisma.user.deleteMany({ where: { id: { in: fixtureUserIds } } });
    fixtureUserIds.length = 0;
  }
}

describe('Department Head attendance monitoring API', () => {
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
    const student = await createLogin({
      key: 'student',
      role: ROLES.STUDENT,
    });
    studentUserId = student.id;
    departmentHeadCookie = departmentHead.cookie;
    studentCookie = student.cookie;

    await prisma.studentProfile.create({
      data: {
        userId: studentUserId,
        studentId: `${testPrefix}-DBU-01`,
        firstName: 'Attendance',
        lastName: 'Student',
        gender: 'FEMALE',
        department: 'SE',
        program: 'REGULAR',
        batch: '2022',
        enrollmentStatus: 'ACTIVE',
      },
    });

    const supervisor = await prisma.user.create({
      data: {
        name: 'Attendance Supervisor',
        identifier: `${testPrefix}-supervisor`,
        email: `${testPrefix}-supervisor@example.test`,
        role: ROLES.SUPERVISOR,
        portalType: PORTAL_TYPES.OUTSIDER,
        status: USER_STATUSES.ACTIVE,
      },
      select: { id: true },
    });
    fixtureUserIds.push(supervisor.id);

    const company = await prisma.company.create({
      data: {
        name: `${testPrefix} Test Company`,
        industrySector: 'Technology',
        address: 'Debre Birhan',
      },
      select: { id: true },
    });
    companyId = company.id;

    const placement = await prisma.placement.create({
      data: {
        studentId: studentUserId,
        companyId,
        supervisorId: supervisor.id,
        academicYear: '2026/27',
        startDate: new Date('2026-09-01T00:00:00.000Z'),
        endDate: new Date('2027-01-31T00:00:00.000Z'),
        assignedById: departmentHead.id,
      },
      select: { id: true },
    });
    placementId = placement.id;

    const records = await prisma.attendance.createManyAndReturn({
      data: [
        {
          placementId,
          supervisorId: supervisor.id,
          studentId: studentUserId,
          date: new Date('2026-10-01T00:00:00.000Z'),
          status: 'PRESENT',
          remark: 'On time',
        },
        {
          placementId,
          supervisorId: supervisor.id,
          studentId: studentUserId,
          date: new Date('2026-10-02T00:00:00.000Z'),
          status: 'ABSENT',
          remark: 'No notice',
        },
        {
          placementId,
          supervisorId: supervisor.id,
          studentId: studentUserId,
          date: new Date('2026-10-03T00:00:00.000Z'),
          status: 'LATE',
        },
        {
          placementId,
          supervisorId: supervisor.id,
          studentId: studentUserId,
          date: new Date('2026-10-04T00:00:00.000Z'),
          status: 'EXCUSED',
        },
      ],
      select: { id: true },
    });
    attendanceIds = records.map((record) => record.id);
  });

  after(async () => {
    await cleanupFixtures();
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server?.close((error) => (error ? reject(error) : resolve()));
      });
    }
    await prisma.$disconnect();
  });

  it('restricts attendance access to authenticated Department Heads', async () => {
    const unauthenticated = await fetch(`${baseUrl}/api/department-head/attendance`);
    assert.equal(unauthenticated.status, 401);

    const studentResponse = await fetch(
      `${baseUrl}/api/department-head/attendance`,
      { headers: { Cookie: studentCookie } }
    );
    assert.equal(studentResponse.status, 403);
  });

  it('filters records and returns accurate student and report summaries', async () => {
    const query = new URLSearchParams({
      student: `${testPrefix}-DBU-01`,
      company: `${testPrefix} Test Company`,
      from: '2026-10-02',
      to: '2026-10-03',
      status: 'ABSENT',
    });
    const response = await fetch(
      `${baseUrl}/api/department-head/attendance?${query}`,
      { headers: { Cookie: departmentHeadCookie } }
    );
    assert.equal(response.status, 200);
    const body = (await response.json()) as {
      data: Array<{ id: string; status: string; student: { studentId: string } }>;
      pagination: { totalItems: number };
    };
    assert.equal(body.pagination.totalItems, 1);
    assert.equal(body.data[0]?.status, 'ABSENT');
    assert.equal(body.data[0]?.student.studentId, `${testPrefix}-DBU-01`);

    const summaryResponse = await fetch(
      `${baseUrl}/api/department-head/attendance/students/${encodeURIComponent(studentUserId)}/summary`,
      { headers: { Cookie: departmentHeadCookie } }
    );
    assert.equal(summaryResponse.status, 200);
    const summaryBody = (await summaryResponse.json()) as {
      data: {
        totalRecords: number;
        presentDays: number;
        absentDays: number;
        lateDays: number;
        excusedDays: number;
        effectiveAttendedDays: number;
        attendanceRate: number;
        weeklySummaries: unknown[];
        monthlySummaries: unknown[];
      };
    };
    assert.equal(summaryBody.data.totalRecords, 4);
    assert.equal(summaryBody.data.presentDays, 1);
    assert.equal(summaryBody.data.absentDays, 1);
    assert.equal(summaryBody.data.lateDays, 1);
    assert.equal(summaryBody.data.excusedDays, 1);
    assert.equal(summaryBody.data.effectiveAttendedDays, 2.5);
    assert.equal(summaryBody.data.attendanceRate, 62.5);
    assert.ok(summaryBody.data.weeklySummaries.length > 0);
    assert.ok(summaryBody.data.monthlySummaries.length > 0);

    const reportResponse = await fetch(
      `${baseUrl}/api/department-head/attendance/report-summary?${query}`,
      { headers: { Cookie: departmentHeadCookie } }
    );
    assert.equal(reportResponse.status, 200);
    const reportBody = (await reportResponse.json()) as {
      data: {
        totalRecords: number;
        studentsWithRecords: number;
        byStatus: Record<string, number>;
      };
    };
    assert.equal(reportBody.data.totalRecords, 1);
    assert.equal(reportBody.data.studentsWithRecords, 1);
    assert.equal(reportBody.data.byStatus.ABSENT, 1);

    const detailResponse = await fetch(
      `${baseUrl}/api/department-head/attendance/${encodeURIComponent(attendanceIds[0] ?? '')}`,
      { headers: { Cookie: departmentHeadCookie } }
    );
    assert.equal(detailResponse.status, 200);
  });

  it('returns an empty paginated list when no records match', async () => {
    const response = await fetch(
      `${baseUrl}/api/department-head/attendance?${new URLSearchParams({
        student: 'no-such-attendance-student',
      })}`,
      { headers: { Cookie: departmentHeadCookie } }
    );
    assert.equal(response.status, 200);
    const body = (await response.json()) as {
      data: unknown[];
      pagination: { totalItems: number };
    };
    assert.deepEqual(body.data, []);
    assert.equal(body.pagination.totalItems, 0);
  });
});
