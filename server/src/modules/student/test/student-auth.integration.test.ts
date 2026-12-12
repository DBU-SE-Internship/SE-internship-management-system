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

const INITIAL_PASSWORD = 'StudentAuth@1234';
const UPDATED_PASSWORD = 'NewStudentAuth@5678';

const EMAILS = {
  activeStudent: 'auth.test.student.active@dbu.edu.et',
  pendingStudent: 'auth.test.student.pending@dbu.edu.et',
  inactiveStudent: 'auth.test.student.inactive@dbu.edu.et',
  deptHead: 'auth.test.dh@dbu.edu.et',
  mentor: 'auth.test.mentor@dbu.edu.et',
  defense: 'auth.test.dc@dbu.edu.et',
  companyRep: 'auth.test.cr@example.com',
  supervisor: 'auth.test.sp@example.com',
} as const;

const USER_IDS: Record<keyof typeof EMAILS, string> = {
  activeStudent: '',
  pendingStudent: '',
  inactiveStudent: '',
  deptHead: '',
  mentor: '',
  defense: '',
  companyRep: '',
  supervisor: '',
};

function extractSessionCookie(setCookieHeaders: string[]): string {
  const tokenCookie = setCookieHeaders.find((c) =>
    c.startsWith('better-auth.session_token=')
  );
  assert.ok(tokenCookie, 'Expected better-auth.session_token in Set-Cookie');
  return tokenCookie.split(';')[0];
}

async function provisionUser(input: {
  name: string;
  email: string;
  identifier: string;
  role: (typeof ROLES)[keyof typeof ROLES];
  portalType: (typeof PORTAL_TYPES)[keyof typeof PORTAL_TYPES];
  status: (typeof USER_STATUSES)[keyof typeof USER_STATUSES];
}): Promise<string> {
  const created = await auth.api.signUpEmail({
    body: {
      name: input.name,
      email: input.email,
      password: INITIAL_PASSWORD,
      identifier: input.identifier,
      role: input.role,
      portalType: input.portalType,
      status: input.status,
    },
  });

  assert.ok(created?.user, `Failed to provision ${input.email}`);

  await prisma.user.update({
    where: { id: created.user.id },
    data: { emailVerified: true, status: input.status },
  });

  return created.user.id;
}

async function loginViaPortal(
  portalPath: '/api/portal-auth/insider/login' | '/api/portal-auth/partner/login',
  email: string,
  password = INITIAL_PASSWORD
): Promise<string> {
  const res = await fetch(`${baseUrl}${portalPath}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(res.status, 200, `Expected 200 login for ${email}`);
  return extractSessionCookie(res.headers.getSetCookie());
}

describe('Student Authentication, Status Restrictions & Server RBAC (#18-#24)', () => {
  before(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: Object.values(EMAILS) } },
    });

    USER_IDS.activeStudent = await provisionUser({
      name: 'Active Student Auth',
      email: EMAILS.activeStudent,
      identifier: 'UGR/8101/15',
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
      status: USER_STATUSES.ACTIVE,
    });

    USER_IDS.pendingStudent = await provisionUser({
      name: 'Pending Student Auth',
      email: EMAILS.pendingStudent,
      identifier: 'UGR/8102/15',
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
      status: USER_STATUSES.PENDING_PASSWORD_CHANGE,
    });

    USER_IDS.inactiveStudent = await provisionUser({
      name: 'Inactive Student Auth',
      email: EMAILS.inactiveStudent,
      identifier: 'UGR/8103/15',
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
      status: USER_STATUSES.ACTIVE,
    });

    USER_IDS.deptHead = await provisionUser({
      name: 'Dept Head Auth Test',
      email: EMAILS.deptHead,
      identifier: 'STAFF/8104/15',
      role: ROLES.DEPARTMENT_HEAD,
      portalType: PORTAL_TYPES.INSIDER,
      status: USER_STATUSES.ACTIVE,
    });

    USER_IDS.mentor = await provisionUser({
      name: 'Mentor Auth Test',
      email: EMAILS.mentor,
      identifier: 'STAFF/8105/15',
      role: ROLES.MENTOR,
      portalType: PORTAL_TYPES.INSIDER,
      status: USER_STATUSES.ACTIVE,
    });

    USER_IDS.defense = await provisionUser({
      name: 'Defense Auth Test',
      email: EMAILS.defense,
      identifier: 'STAFF/8106/15',
      role: ROLES.DEFENSE_COMMITTEE,
      portalType: PORTAL_TYPES.INSIDER,
      status: USER_STATUSES.ACTIVE,
    });

    USER_IDS.companyRep = await provisionUser({
      name: 'Company Rep Auth Test',
      email: EMAILS.companyRep,
      identifier: 'CORP/8107/15',
      role: ROLES.COMPANY_REP,
      portalType: PORTAL_TYPES.OUTSIDER,
      status: USER_STATUSES.ACTIVE,
    });

    USER_IDS.supervisor = await provisionUser({
      name: 'Supervisor Auth Test',
      email: EMAILS.supervisor,
      identifier: 'CORP/8108/15',
      role: ROLES.SUPERVISOR,
      portalType: PORTAL_TYPES.OUTSIDER,
      status: USER_STATUSES.ACTIVE,
    });

    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const address = server.address();
        if (address && typeof address === 'object') {
          baseUrl = `http://127.0.0.1:${address.port}`;
        }
        resolve();
      });
    });
  });

  after(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: Object.values(EMAILS) } },
    });
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }
    await prisma.$disconnect();
  });

  it('authenticates valid students on Insider Portal and rejects invalid credentials & Partner Portal (#19, #20, #24)', async () => {
    const validRes = await fetch(`${baseUrl}/api/portal-auth/insider/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: EMAILS.activeStudent,
        password: INITIAL_PASSWORD,
      }),
    });
    assert.equal(validRes.status, 200);
    const validBody = (await validRes.json()) as {
      success: boolean;
      data: { redirectTo: string; user: { role: string; portalType: string } };
    };
    assert.equal(validBody.success, true);
    assert.equal(validBody.data.redirectTo, '/student');
    assert.equal(validBody.data.user.role, ROLES.STUDENT);
    assert.equal(validBody.data.user.portalType, PORTAL_TYPES.INSIDER);
    const cookie = extractSessionCookie(validRes.headers.getSetCookie());
    assert.ok(cookie.startsWith('better-auth.session_token='));

    const wrongPasswordRes = await fetch(
      `${baseUrl}/api/portal-auth/insider/login`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: EMAILS.activeStudent,
          password: 'WrongPassword@999',
        }),
      }
    );
    assert.equal(wrongPasswordRes.status, 401);

    const partnerPortalRes = await fetch(
      `${baseUrl}/api/portal-auth/partner/login`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: EMAILS.activeStudent,
          password: INITIAL_PASSWORD,
        }),
      }
    );
    assert.equal(partnerPortalRes.status, 403);
  });

  it('enforces server-side STUDENT role authorization across all non-student roles (#20, #24)', async () => {
    const nonStudentAccounts: Array<{
      portal: '/api/portal-auth/insider/login' | '/api/portal-auth/partner/login';
      email: string;
    }> = [
      { portal: '/api/portal-auth/insider/login', email: EMAILS.deptHead },
      { portal: '/api/portal-auth/insider/login', email: EMAILS.mentor },
      { portal: '/api/portal-auth/insider/login', email: EMAILS.defense },
      { portal: '/api/portal-auth/partner/login', email: EMAILS.companyRep },
      { portal: '/api/portal-auth/partner/login', email: EMAILS.supervisor },
    ];

    for (const account of nonStudentAccounts) {
      const cookie = await loginViaPortal(account.portal, account.email);
      const companiesRes = await fetch(`${baseUrl}/api/student/companies`, {
        headers: { Cookie: cookie },
      });
      assert.equal(
        companiesRes.status,
        403,
        `Expected 403 for ${account.email} on GET /api/student/companies`
      );

      const applyRes = await fetch(`${baseUrl}/api/student/applications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({ capacityId: 'cap-ethio-2026' }),
      });
      assert.equal(
        applyRes.status,
        403,
        `Expected 403 for ${account.email} on POST /api/student/applications`
      );
    }
  });

  it('blocks PENDING_PASSWORD_CHANGE students from student APIs until password setup completes (#21, #23, #24)', async () => {
    const loginRes = await fetch(`${baseUrl}/api/portal-auth/insider/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: EMAILS.pendingStudent,
        password: INITIAL_PASSWORD,
      }),
    });
    assert.equal(loginRes.status, 200);
    const loginBody = (await loginRes.json()) as {
      data: { redirectTo: string };
    };
    assert.equal(loginBody.data.redirectTo, '/change-password');

    const pendingCookie = extractSessionCookie(loginRes.headers.getSetCookie());

    const protectedPaths = [
      '/api/student/companies',
      '/api/student/companies/filters',
      '/api/student/eligibility',
      '/api/student/applications',
    ];
    for (const path of protectedPaths) {
      const blockedRes = await fetch(`${baseUrl}${path}`, {
        headers: { Cookie: pendingCookie },
      });
      assert.equal(
        blockedRes.status,
        403,
        `Expected 403 for PENDING_PASSWORD_CHANGE student on ${path}`
      );
    }

    const changeRes = await fetch(`${baseUrl}/api/portal-auth/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: pendingCookie },
      body: JSON.stringify({
        currentPassword: INITIAL_PASSWORD,
        newPassword: UPDATED_PASSWORD,
        confirmPassword: UPDATED_PASSWORD,
      }),
    });
    assert.equal(changeRes.status, 200);
    const updatedCookie = extractSessionCookie(changeRes.headers.getSetCookie());

    const allowedAfterChange = await fetch(`${baseUrl}/api/student/applications`, {
      headers: { Cookie: updatedCookie },
    });
    assert.equal(allowedAfterChange.status, 200);
  });

  it('denies INACTIVE students at login and across all protected resources (#23, #24)', async () => {
    // Obtain a valid session first, then deactivate the student account
    const existingCookie = await loginViaPortal(
      '/api/portal-auth/insider/login',
      EMAILS.inactiveStudent
    );

    await prisma.user.update({
      where: { id: USER_IDS.inactiveStudent },
      data: { status: USER_STATUSES.INACTIVE },
    });

    // 1. Portal login rejected
    const portalLoginRes = await fetch(
      `${baseUrl}/api/portal-auth/insider/login`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: EMAILS.inactiveStudent,
          password: INITIAL_PASSWORD,
        }),
      }
    );
    assert.equal(portalLoginRes.status, 403);

    // 2. Direct Better Auth /sign-in/email also rejected
    const directAuthRes = await fetch(`${baseUrl}/api/auth/sign-in/email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: process.env.CLIENT_URL || 'http://localhost:3000',
      },
      body: JSON.stringify({
        email: EMAILS.inactiveStudent,
        password: INITIAL_PASSWORD,
      }),
    });
    assert.equal(directAuthRes.status, 403);

    // 3. Pre-existing session blocked from all protected resources
    const protectedEndpoints = [
      { method: 'GET', path: '/api/portal-auth/me' },
      { method: 'GET', path: '/api/student/companies' },
      { method: 'GET', path: '/api/student/companies/filters' },
      { method: 'GET', path: '/api/student/eligibility' },
      { method: 'GET', path: '/api/student/applications' },
      {
        method: 'POST',
        path: '/api/student/applications',
        body: JSON.stringify({ capacityId: 'cap-ethio-2026' }),
      },
    ];

    for (const endpoint of protectedEndpoints) {
      const res = await fetch(`${baseUrl}${endpoint.path}`, {
        method: endpoint.method,
        headers: {
          Cookie: existingCookie,
          ...(endpoint.body ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(endpoint.body ? { body: endpoint.body } : {}),
      });
      assert.equal(
        res.status,
        403,
        `Expected 403 for INACTIVE student on ${endpoint.method} ${endpoint.path}`
      );
    }
  });

  it('logs out student, deletes database session, and blocks logged-out session cookies (#22, #24)', async () => {
    const cookie = await loginViaPortal(
      '/api/portal-auth/insider/login',
      EMAILS.activeStudent
    );

    const beforeCount = await prisma.session.count({
      where: { userId: USER_IDS.activeStudent },
    });
    assert.ok(beforeCount >= 1, 'Expected active session in PostgreSQL');

    const logoutRes = await fetch(`${baseUrl}/api/portal-auth/logout`, {
      method: 'POST',
      headers: { Cookie: cookie },
    });
    assert.equal(logoutRes.status, 200);

    const afterCount = await prisma.session.count({
      where: { userId: USER_IDS.activeStudent },
    });
    assert.equal(
      afterCount,
      beforeCount - 1,
      'Expected the logged-out active session record to be deleted'
    );

    const meAfterLogout = await fetch(`${baseUrl}/api/portal-auth/me`, {
      headers: { Cookie: cookie },
    });
    assert.equal(meAfterLogout.status, 401);

    const studentCompaniesAfterLogout = await fetch(
      `${baseUrl}/api/student/companies`,
      { headers: { Cookie: cookie } }
    );
    assert.equal(studentCompaniesAfterLogout.status, 401);
  });
});
