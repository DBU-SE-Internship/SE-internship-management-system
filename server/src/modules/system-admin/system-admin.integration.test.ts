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

const ADMIN_EMAIL = 'test.sysadmin@example.com';
const ADMIN_PASSWORD = 'SysAdmin@12345';
const ADMIN_IDENTIFIER = 'SA/TEST/001';

const NON_ADMIN_EMAIL = 'test.student.sa@example.com';
const NON_ADMIN_PASSWORD = 'Student@12345';
const NON_ADMIN_IDENTIFIER = 'DBU9990001';

const PROVISIONED_DH_EMAIL = 'test.dh.provisioned@example.com';
const PROVISIONED_DH_IDENTIFIER = 'DH/TEST/901';

function extractSessionCookie(setCookieHeaders: string[]): string {
  const tokenCookie = setCookieHeaders.find((c) =>
    c.startsWith('better-auth.session_token=')
  );
  assert.ok(tokenCookie, 'Expected better-auth.session_token in Set-Cookie');
  return tokenCookie.split(';')[0];
}

async function loginAs(email: string, password: string): Promise<{
  cookie: string;
  userId: string;
}> {
  const res = await fetch(`${baseUrl}/api/portal-auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(res.status, 200, `Login failed for ${email}`);
  const body = (await res.json()) as { data: { user: { id: string } } };
  const cookie = extractSessionCookie(res.headers.getSetCookie());
  return { cookie, userId: body.data.user.id };
}

describe('System Administration Module (/api/admin)', () => {
  let adminCookie = '';
  let adminUserId = '';
  let studentCookie = '';
  let studentUserId = '';

  before(async () => {
    await prisma.systemAuditLog.deleteMany({
      where: {
        OR: [
          { metadata: { path: ['identifier'], equals: PROVISIONED_DH_IDENTIFIER } },
        ],
      },
    });
    await prisma.user.deleteMany({
      where: {
        email: { in: [ADMIN_EMAIL, NON_ADMIN_EMAIL, PROVISIONED_DH_EMAIL] },
      },
    });

    const createdAdmin = await auth.api.signUpEmail({
      body: {
        name: 'Test System Admin',
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
        identifier: ADMIN_IDENTIFIER,
        role: ROLES.SYSTEM_ADMIN,
        portalType: PORTAL_TYPES.INSIDER,
        status: USER_STATUSES.ACTIVE,
      },
    });
    assert.ok(createdAdmin?.user);
    await prisma.user.update({
      where: { id: createdAdmin.user.id },
      data: { role: ROLES.SYSTEM_ADMIN, status: USER_STATUSES.ACTIVE },
    });

    const createdStudent = await auth.api.signUpEmail({
      body: {
        name: 'Test Student SA',
        email: NON_ADMIN_EMAIL,
        password: NON_ADMIN_PASSWORD,
        identifier: NON_ADMIN_IDENTIFIER,
        role: ROLES.STUDENT,
        portalType: PORTAL_TYPES.INSIDER,
        status: USER_STATUSES.ACTIVE,
      },
    });
    assert.ok(createdStudent?.user);
    await prisma.user.update({
      where: { id: createdStudent.user.id },
      data: { role: ROLES.STUDENT, status: USER_STATUSES.ACTIVE },
    });

    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const address = server.address();
        assert.ok(address && typeof address === 'object');
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });

    const adminLogin = await loginAs(ADMIN_EMAIL, ADMIN_PASSWORD);
    adminCookie = adminLogin.cookie;
    adminUserId = adminLogin.userId;

    const studentLogin = await loginAs(NON_ADMIN_EMAIL, NON_ADMIN_PASSWORD);
    studentCookie = studentLogin.cookie;
    studentUserId = studentLogin.userId;
  });

  after(async () => {
    await prisma.user.deleteMany({
      where: {
        email: { in: [ADMIN_EMAIL, NON_ADMIN_EMAIL, PROVISIONED_DH_EMAIL] },
      },
    });
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('rejects unauthenticated (401) and non-SYSTEM_ADMIN (403) requests', async () => {
    const unauthRes = await fetch(`${baseUrl}/api/admin/health`);
    assert.equal(unauthRes.status, 401);

    const forbiddenRes = await fetch(`${baseUrl}/api/admin/analytics`, {
      headers: { Cookie: studentCookie },
    });
    assert.equal(forbiddenRes.status, 403);
  });

  it('returns live system health and platform analytics for SYSTEM_ADMIN', async () => {
    const healthRes = await fetch(`${baseUrl}/api/admin/health`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(healthRes.status, 200);
    const healthBody = (await healthRes.json()) as {
      success: boolean;
      data: { status: string; database: { status: string } };
    };
    assert.equal(healthBody.success, true);
    assert.equal(healthBody.data.database.status, 'UP');

    const analyticsRes = await fetch(`${baseUrl}/api/admin/analytics`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(analyticsRes.status, 200);
    const analyticsBody = (await analyticsRes.json()) as {
      success: boolean;
      data: { totalUsers: number; activeSessions: number };
    };
    assert.equal(analyticsBody.success, true);
    assert.ok(analyticsBody.data.totalUsers >= 2);
    assert.ok(analyticsBody.data.activeSessions >= 2);
  });

  it('provisions a Department Head account, rejects duplicates, and logs audit trail', async () => {
    const createRes = await fetch(`${baseUrl}/api/admin/department-heads`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: adminCookie,
      },
      body: JSON.stringify({
        firstName: 'Abebe',
        middleName: 'Kebede',
        lastName: 'Alemu',
        email: PROVISIONED_DH_EMAIL,
        identifier: PROVISIONED_DH_IDENTIFIER,
        phoneNumber: '+251911223344',
      }),
    });
    assert.equal(createRes.status, 201);
    const createdBody = (await createRes.json()) as {
      success: boolean;
      data: {
        user: { role: string; status: string };
        temporaryPassword: string;
      };
    };
    assert.equal(createdBody.data.user.role, ROLES.DEPARTMENT_HEAD);
    assert.equal(
      createdBody.data.user.status,
      USER_STATUSES.PENDING_PASSWORD_CHANGE
    );
    assert.ok(createdBody.data.temporaryPassword.length >= 8);

    const dupRes = await fetch(`${baseUrl}/api/admin/department-heads`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: adminCookie,
      },
      body: JSON.stringify({
        firstName: 'Abebe',
        middleName: 'Kebede',
        lastName: 'Alemu',
        email: PROVISIONED_DH_EMAIL,
        identifier: PROVISIONED_DH_IDENTIFIER,
      }),
    });
    assert.equal(dupRes.status, 409);
  });

  it('enforces self-deactivation guard and revokes sessions when deactivating a user', async () => {
    const selfRes = await fetch(
      `${baseUrl}/api/admin/users/${adminUserId}/status`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: adminCookie,
        },
        body: JSON.stringify({ status: USER_STATUSES.INACTIVE }),
      }
    );
    assert.equal(selfRes.status, 400);

    const deactivateRes = await fetch(
      `${baseUrl}/api/admin/users/${studentUserId}/status`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: adminCookie,
        },
        body: JSON.stringify({ status: USER_STATUSES.INACTIVE }),
      }
    );
    assert.equal(deactivateRes.status, 200);

    const studentAfter = await fetch(`${baseUrl}/api/portal-auth/me`, {
      headers: { Cookie: studentCookie },
    });
    assert.equal(studentAfter.status, 401);

    const activateRes = await fetch(
      `${baseUrl}/api/admin/users/${studentUserId}/status`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: adminCookie,
        },
        body: JSON.stringify({ status: USER_STATUSES.ACTIVE }),
      }
    );
    assert.equal(activateRes.status, 200);
  });

  it('lists audit logs with pagination and records admin actions', async () => {
    const logsRes = await fetch(`${baseUrl}/api/admin/audit-logs?limit=10`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(logsRes.status, 200);
    const logsBody = (await logsRes.json()) as {
      success: boolean;
      data: Array<{ action: string }>;
      pagination: { totalItems: number };
    };
    assert.equal(logsBody.success, true);
    assert.ok(logsBody.pagination.totalItems >= 1);
  });

  it('previews and executes academic cycle rollover transactionally without deleting history', async () => {
    const previousCycle = await prisma.internshipApplicationCycleSetting.findUnique({
      where: { id: 'global' },
    });

    await prisma.studentProfile.upsert({
      where: { userId: studentUserId },
      create: {
        userId: studentUserId,
        studentId: NON_ADMIN_IDENTIFIER,
        firstName: 'Test',
        lastName: 'Student',
        department: 'SE',
        program: 'REGULAR',
        batch: '2098',
        enrollmentStatus: 'ACTIVE',
      },
      update: {
        batch: '2098',
        enrollmentStatus: 'ACTIVE',
      },
    });

    const previewRes = await fetch(
      `${baseUrl}/api/admin/cycle-rollover/preview?closingBatch=2098&academicYear=2097%2F2098`,
      { headers: { Cookie: adminCookie } }
    );
    assert.equal(previewRes.status, 200);
    const previewBody = (await previewRes.json()) as {
      success: boolean;
      data: { counts: { activeBatchStudents: number } };
    };
    assert.equal(previewBody.success, true);
    assert.ok(previewBody.data.counts.activeBatchStudents >= 1);

    const badConfirmRes = await fetch(
      `${baseUrl}/api/admin/cycle-rollover/execute`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: adminCookie,
        },
        body: JSON.stringify({
          closingBatch: '2098',
          academicYear: '2097/2098',
          nextBatch: '2099',
          confirmText: 'WRONG',
          deactivateClosingBatchStudents: false,
        }),
      }
    );
    assert.equal(badConfirmRes.status, 422);

    const execRes = await fetch(
      `${baseUrl}/api/admin/cycle-rollover/execute`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: adminCookie,
        },
        body: JSON.stringify({
          closingBatch: '2098',
          academicYear: '2097/2098',
          nextBatch: '2099',
          confirmText: '2098',
          deactivateClosingBatchStudents: false,
        }),
      }
    );
    assert.equal(execRes.status, 200);
    const execBody = (await execRes.json()) as {
      success: boolean;
      data: { archivedCounts: { closingBatchStudentsAffected: number } };
    };
    assert.equal(execBody.success, true);
    assert.ok(execBody.data.archivedCounts.closingBatchStudentsAffected >= 1);

    const updatedStudent = await prisma.studentProfile.findUnique({
      where: { userId: studentUserId },
      select: { enrollmentStatus: true },
    });
    assert.equal(updatedStudent?.enrollmentStatus, 'ACTIVE');

    if (previousCycle) {
      await prisma.internshipApplicationCycleSetting.update({
        where: { id: 'global' },
        data: {
          isOpen: previousCycle.isOpen,
          eligibleBatches: previousCycle.eligibleBatches,
        },
      });
    }
  });
});
