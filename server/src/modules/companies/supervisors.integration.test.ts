import 'dotenv/config';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import app from '../../app';
import { prisma } from '../../config/prisma';
import {
  assertSupervisorEligibleForAssignment,
  listEligibleActiveSupervisorsForCompany,
} from './supervisors.service';

let server: Server;
let baseUrl = '';
let dhUserId = '';
let dhCookie = '';
let repACookie = '';
let repBCookie = '';
let studentCookie = '';

const COMP_A_NAME = 'Supervisors Test Alpha PLC';
const COMP_A_TIN = 'SUP-TIN-ALPHA-419';
const REP_A_EMAIL = 'rep.alpha@supervisors419.et';

const COMP_B_NAME = 'Supervisors Test Beta PLC';
const COMP_B_TIN = 'SUP-TIN-BETA-419';
const REP_B_EMAIL = 'rep.beta@supervisors419.et';

const STUDENT_EMAIL = 'student.supervisors419@dbu.edu.et';
const STUDENT_ID = 'DBU9901419';

const SUP_1_EMAIL = 'samuel.tesfaye@supervisors419.et';
const SUP_1_UPDATED_EMAIL = 'samuel.updated@supervisors419.et';

let compAId = '';
let studentUserId = '';
let supervisor1ProfileId = '';
let supervisor1UserId = '';
let supervisor1InitialPassword = '';
let supervisor1Cookie = '';
let placementId = '';

function extractSessionCookie(setCookieHeaders: string[]): string {
  const tokenCookie = setCookieHeaders.find((c) =>
    c.startsWith('better-auth.session_token=')
  );
  assert.ok(tokenCookie, 'Expected better-auth.session_token in Set-Cookie');
  return tokenCookie.split(';')[0];
}

async function cleanup(): Promise<void> {
  const placements = await prisma.placement.findMany({
    where: { company: { name: { in: [COMP_A_NAME, COMP_B_NAME] } } },
    select: { id: true },
  });
  const placementIds = placements.map((p) => p.id);

  if (placementIds.length > 0) {
    await prisma.companyPlacementNotification.deleteMany({
      where: { placementId: { in: placementIds } },
    });
    await prisma.placementHistory.deleteMany({
      where: { placementId: { in: placementIds } },
    });
    await prisma.placement.deleteMany({
      where: { id: { in: placementIds } },
    });
  }

  await prisma.industrySupervisorProfile.deleteMany({
    where: {
      corporateEmail: { in: [SUP_1_EMAIL, SUP_1_UPDATED_EMAIL] },
    },
  });

  await prisma.company.deleteMany({
    where: { name: { in: [COMP_A_NAME, COMP_B_NAME] } },
  });

  const testUsers = await prisma.user.findMany({
    where: {
      email: {
        in: [
          REP_A_EMAIL,
          REP_B_EMAIL,
          STUDENT_EMAIL,
          SUP_1_EMAIL,
          SUP_1_UPDATED_EMAIL,
        ],
      },
    },
    select: { id: true },
  });
  const testUserIds = testUsers.map((u) => u.id);
  if (testUserIds.length > 0) {
    await prisma.verification.deleteMany({
      where: {
        identifier: {
          in: testUserIds.map((id) => `supervisor-temp-credential:${id}`),
        },
      },
    });
  }

  await prisma.user.deleteMany({
    where: {
      email: {
        in: [
          REP_A_EMAIL,
          REP_B_EMAIL,
          STUDENT_EMAIL,
          SUP_1_EMAIL,
          SUP_1_UPDATED_EMAIL,
        ],
      },
    },
  });
}

async function provisionCompanyRep(
  companyName: string,
  tinNumber: string,
  repEmail: string
): Promise<{ companyId: string; repCookie: string }> {
  const regRes = await fetch(`${baseUrl}/api/users/companies`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
    body: JSON.stringify({
      companyName,
      industrySector: 'Software Engineering',
      tinNumber,
      city: 'Addis Ababa',
      region: 'Addis Ababa',
      specificAddress: 'Bole Road',
      repFirstName: 'Supervisor',
      repLastName: 'Admin',
      repEmail,
    }),
  });
  assert.equal(regRes.status, 201);
  const regBody = (await regRes.json()) as {
    data: { company: { id: string } };
  };
  const companyId = regBody.data.company.id;

  const loginRes = await fetch(`${baseUrl}/api/portal-auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: repEmail, password: 'Company@1234' }),
  });
  assert.equal(loginRes.status, 200);
  let repCookie = extractSessionCookie(loginRes.headers.getSetCookie());

  const pwRes = await fetch(`${baseUrl}/api/portal-auth/change-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: repCookie },
    body: JSON.stringify({
      currentPassword: 'Company@1234',
      newPassword: 'Company@New1234',
      confirmPassword: 'Company@New1234',
    }),
  });
  assert.equal(pwRes.status, 200);
  repCookie = extractSessionCookie(pwRes.headers.getSetCookie());

  const compRes = await fetch(`${baseUrl}/api/companies/me/complete-profile`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: repCookie },
    body: JSON.stringify({
      name: companyName,
      tinNumber,
      industrySector: 'Software Engineering',
      city: 'Addis Ababa',
      region: 'Addis Ababa',
      address: 'Bole Road',
      website: 'https://supervisors419.et',
      contactEmail: repEmail,
      contactPhone: '+251911223388',
    }),
  });
  assert.equal(compRes.status, 200);

  return { companyId, repCookie };
}

describe('Company Rep Industry Supervisor Management (#405–#419)', () => {
  before(async () => {
    await cleanup();

    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });

    const dhEmail = process.env.SEED_DH_EMAIL || 'head.se@dbu.edu.et';
    const dhLogin = await fetch(`${baseUrl}/api/portal-auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: dhEmail,
        password: process.env.SEED_DH_PASSWORD || 'Admin@12345',
      }),
    });
    assert.equal(dhLogin.status, 200);
    dhCookie = extractSessionCookie(dhLogin.headers.getSetCookie());

    const dhUser = await prisma.user.findUniqueOrThrow({
      where: { email: dhEmail },
      select: { id: true },
    });
    dhUserId = dhUser.id;

    const alpha = await provisionCompanyRep(
      COMP_A_NAME,
      COMP_A_TIN,
      REP_A_EMAIL
    );
    compAId = alpha.companyId;
    repACookie = alpha.repCookie;

    const beta = await provisionCompanyRep(COMP_B_NAME, COMP_B_TIN, REP_B_EMAIL);
    repBCookie = beta.repCookie;

    const studRes = await fetch(`${baseUrl}/api/users/students`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
      body: JSON.stringify({
        studentId: STUDENT_ID,
        firstName: 'Hanna',
        middleName: 'Test',
        lastName: 'Kebede',
        gender: 'FEMALE',
        email: STUDENT_EMAIL,
        department: 'SE',
        program: 'REGULAR',
        batch: '2023',
        enrollmentStatus: 'ACTIVE',
        cgpa: 3.7,
      }),
    });
    assert.equal(studRes.status, 201);
    const studUser = await prisma.user.findUniqueOrThrow({
      where: { email: STUDENT_EMAIL },
      select: { id: true },
    });
    studentUserId = studUser.id;

    const studLogin = await fetch(`${baseUrl}/api/portal-auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: STUDENT_EMAIL,
        password: 'Student@1234',
      }),
    });
    assert.equal(studLogin.status, 200);
    studentCookie = extractSessionCookie(studLogin.headers.getSetCookie());
  });

  after(async () => {
    await cleanup();
    await prisma.$disconnect();
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('rejects unauthenticated and non-company-rep users (#414)', async () => {
    const unauthRes = await fetch(`${baseUrl}/api/companies/me/supervisors`);
    assert.equal(unauthRes.status, 401);

    const studRes = await fetch(`${baseUrl}/api/companies/me/supervisors`, {
      headers: { Cookie: studentCookie },
    });
    assert.equal(studRes.status, 403);
  });

  it('registers an industry supervisor, provisions SUPERVISOR Auth account, and prevents duplicate emails (#406, #412)', async () => {
    const invalidRes = await fetch(`${baseUrl}/api/companies/me/supervisors`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: repACookie },
      body: JSON.stringify({
        fullName: 'A',
        corporateEmail: 'not-an-email',
        technicalPosition: 'Lead',
        department: 'Eng',
      }),
    });
    assert.equal(invalidRes.status, 422);

    const numericNameRes = await fetch(`${baseUrl}/api/companies/me/supervisors`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: repACookie },
      body: JSON.stringify({
        fullName: 'Samuel 123',
        corporateEmail: 'numeric.test@company-a.et',
        technicalPosition: 'Lead 2',
        department: 'Team 5',
        phoneNumber: 'abcdefg',
      }),
    });
    assert.equal(numericNameRes.status, 422);

    const regRes = await fetch(`${baseUrl}/api/companies/me/supervisors`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: repACookie },
      body: JSON.stringify({
        fullName: 'Samuel Tesfaye',
        corporateEmail: SUP_1_EMAIL,
        technicalPosition: 'Senior Backend Engineer',
        department: 'Platform Engineering',
        phoneNumber: '+251911001122',
      }),
    });

    const regBody = (await regRes.json()) as {
      success: boolean;
      data: {
        supervisor: {
          id: string;
          userId: string;
          companyId: string;
          serviceStatus: string;
          accountStatus: string;
        };
        provisioning: {
          temporaryPassword: string;
          activationRequired: boolean;
        };
      };
    };

    assert.equal(regRes.status, 201);
    assert.equal(regBody.success, true);
    assert.equal(regBody.data.supervisor.companyId, compAId);
    assert.equal(regBody.data.supervisor.serviceStatus, 'ACTIVE');
    assert.equal(
      regBody.data.supervisor.accountStatus,
      'PENDING_PASSWORD_CHANGE'
    );
    assert.ok(
      regBody.data.provisioning.temporaryPassword.length >= 12,
      'Expected random temporary password of at least 12 characters'
    );
    assert.notEqual(
      regBody.data.provisioning.temporaryPassword,
      'Supervisor@1234'
    );
    assert.equal(regBody.data.provisioning.activationRequired, true);

    supervisor1ProfileId = regBody.data.supervisor.id;
    supervisor1UserId = regBody.data.supervisor.userId;
    supervisor1InitialPassword = regBody.data.provisioning.temporaryPassword;

    // Pending temporary password remains visible on supervisor detail until activated, encrypted in DB
    const detailWhilePending = await fetch(
      `${baseUrl}/api/companies/me/supervisors/${supervisor1ProfileId}`,
      { headers: { Cookie: repACookie } }
    );
    const detailPendingBody = (await detailWhilePending.json()) as {
      data: {
        accountStatus: string;
        pendingTemporaryPassword: string | null;
      };
    };
    assert.equal(detailWhilePending.status, 200);
    assert.equal(detailPendingBody.data.accountStatus, 'PENDING_PASSWORD_CHANGE');
    assert.equal(
      detailPendingBody.data.pendingTemporaryPassword,
      supervisor1InitialPassword
    );

    const storedVerification = await prisma.verification.findFirst({
      where: { identifier: `supervisor-temp-credential:${supervisor1UserId}` },
      select: { value: true },
    });
    assert.ok(storedVerification?.value);
    assert.notEqual(storedVerification.value, supervisor1InitialPassword);

    // Duplicate email rejected with 409 CONFLICT
    const dupRes = await fetch(`${baseUrl}/api/companies/me/supervisors`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: repACookie },
      body: JSON.stringify({
        fullName: 'Duplicate Supervisor',
        corporateEmail: SUP_1_EMAIL,
        technicalPosition: 'Engineer',
        department: 'Engineering',
      }),
    });
    assert.equal(dupRes.status, 409);
  });

  it('allows newly provisioned supervisor to activate account via Auth workflow (#412, #413)', async () => {
    const loginRes = await fetch(`${baseUrl}/api/portal-auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: SUP_1_EMAIL,
        password: supervisor1InitialPassword,
      }),
    });
    const loginBody = (await loginRes.json()) as {
      data: {
        user: { role: string; status: string };
        redirectTo: string;
      };
    };
    assert.equal(loginRes.status, 200);
    assert.equal(loginBody.data.user.role, 'SUPERVISOR');
    assert.equal(loginBody.data.user.status, 'PENDING_PASSWORD_CHANGE');
    assert.equal(loginBody.data.redirectTo, '/change-password');
    supervisor1Cookie = extractSessionCookie(loginRes.headers.getSetCookie());

    const pwRes = await fetch(`${baseUrl}/api/portal-auth/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: supervisor1Cookie },
      body: JSON.stringify({
        currentPassword: supervisor1InitialPassword,
        newPassword: 'Supervisor@New1234',
        confirmPassword: 'Supervisor@New1234',
      }),
    });
    assert.equal(pwRes.status, 200);
    supervisor1Cookie = extractSessionCookie(pwRes.headers.getSetCookie());

    const supDashRes = await fetch(`${baseUrl}/api/supervisor/dashboard`, {
      headers: { Cookie: supervisor1Cookie },
    });
    assert.equal(supDashRes.status, 200);

    // Company Rep detail now reflects ACTIVE account status and clears pendingTemporaryPassword
    const detailRes = await fetch(
      `${baseUrl}/api/companies/me/supervisors/${supervisor1ProfileId}`,
      { headers: { Cookie: repACookie } }
    );
    const detailBody = (await detailRes.json()) as {
      data: {
        accountStatus: string;
        serviceStatus: string;
        pendingTemporaryPassword: string | null;
      };
    };
    assert.equal(detailRes.status, 200);
    assert.equal(detailBody.data.accountStatus, 'ACTIVE');
    assert.equal(detailBody.data.serviceStatus, 'ACTIVE');
    assert.equal(detailBody.data.pendingTemporaryPassword, null);
  });

  it('lists supervisors, enforces cross-company isolation, and updates permitted fields while preserving placements (#407–#409, #414)', async () => {
    const placement = await prisma.placement.create({
      data: {
        studentId: studentUserId,
        companyId: compAId,
        supervisorId: supervisor1UserId,
        academicYear: '2026/27',
        startDate: new Date('2026-10-01T00:00:00.000Z'),
        endDate: new Date('2027-02-01T00:00:00.000Z'),
        status: 'ACTIVE',
        assignedById: dhUserId,
      },
    });
    placementId = placement.id;

    const listRes = await fetch(`${baseUrl}/api/companies/me/supervisors`, {
      headers: { Cookie: repACookie },
    });
    const listBody = (await listRes.json()) as {
      data: {
        items: Array<{ id: string; activePlacementsCount: number }>;
        summary: { totalSupervisors: number; activeServiceCount: number };
      };
    };
    assert.equal(listRes.status, 200);
    assert.equal(listBody.data.summary.totalSupervisors, 1);
    assert.equal(listBody.data.items[0].activePlacementsCount, 1);

    // Cross-company isolation enforced
    const crossDetail = await fetch(
      `${baseUrl}/api/companies/me/supervisors/${supervisor1ProfileId}`,
      { headers: { Cookie: repBCookie } }
    );
    assert.equal(crossDetail.status, 403);

    const crossUpdate = await fetch(
      `${baseUrl}/api/companies/me/supervisors/${supervisor1ProfileId}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: repBCookie },
        body: JSON.stringify({ technicalPosition: 'Hijacked' }),
      }
    );
    assert.equal(crossUpdate.status, 403);

    // Numeric characters in name/role/department or non-Ethiopian phone must fail validation
    const invalidUpdateRes = await fetch(
      `${baseUrl}/api/companies/me/supervisors/${supervisor1ProfileId}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          fullName: 'Samuel 2nd',
          technicalPosition: 'Architect 99',
          department: 'Platform 3',
          phoneNumber: '+14155550199',
        }),
      }
    );
    assert.equal(invalidUpdateRes.status, 422);

    const invalidPrefixPhoneRes = await fetch(
      `${baseUrl}/api/companies/me/supervisors/${supervisor1ProfileId}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          phoneNumber: '0811223344',
        }),
      }
    );
    assert.equal(invalidPrefixPhoneRes.status, 422);

    // Valid Ethiopian 07 / +2517 / 09 mobile formats are accepted
    const validLocalPhoneRes = await fetch(
      `${baseUrl}/api/companies/me/supervisors/${supervisor1ProfileId}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          phoneNumber: '0711223344',
        }),
      }
    );
    assert.equal(validLocalPhoneRes.status, 200);

    // Legitimate update + placement preserved
    const updateRes = await fetch(
      `${baseUrl}/api/companies/me/supervisors/${supervisor1ProfileId}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          fullName: 'Samuel Tesfaye Bekele',
          corporateEmail: SUP_1_UPDATED_EMAIL,
          technicalPosition: 'Principal Systems Architect',
          department: 'Core Infrastructure',
          phoneNumber: '0911223344',
        }),
      }
    );
    const updateBody = (await updateRes.json()) as {
      data: {
        fullName: string;
        corporateEmail: string;
        historicalPlacementsCount: number;
        assignedPlacements: Array<{ placementId: string }>;
      };
    };
    assert.equal(updateRes.status, 200);
    assert.equal(updateBody.data.fullName, 'Samuel Tesfaye Bekele');
    assert.equal(updateBody.data.corporateEmail, SUP_1_UPDATED_EMAIL);
    assert.equal(updateBody.data.historicalPlacementsCount, 1);
    assert.equal(updateBody.data.assignedPlacements[0].placementId, placementId);
  });

  it('deactivates supervisor without losing historical placements, blocks login/eligibility, and supports authorized reactivation (#410, #411, #419)', async () => {
    const deactRes = await fetch(
      `${baseUrl}/api/companies/me/supervisors/${supervisor1ProfileId}/deactivate`,
      { method: 'PATCH', headers: { Cookie: repACookie } }
    );
    const deactBody = (await deactRes.json()) as {
      data: {
        serviceStatus: string;
        accountStatus: string;
        deactivatedAt: string | null;
        historicalPlacementsCount: number;
      };
    };
    assert.equal(deactRes.status, 200);
    assert.equal(deactBody.data.serviceStatus, 'INACTIVE');
    assert.equal(deactBody.data.accountStatus, 'INACTIVE');
    assert.ok(deactBody.data.deactivatedAt);
    assert.equal(deactBody.data.historicalPlacementsCount, 1);

    // Existing supervisor session invalidated & protected endpoints blocked
    const revokedDashRes = await fetch(`${baseUrl}/api/supervisor/dashboard`, {
      headers: { Cookie: supervisor1Cookie },
    });
    assert.ok(revokedDashRes.status === 401 || revokedDashRes.status === 403);

    // Fresh login blocked for INACTIVE supervisor account
    const blockedLogin = await fetch(`${baseUrl}/api/portal-auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: SUP_1_UPDATED_EMAIL,
        password: 'Supervisor@New1234',
      }),
    });
    assert.equal(blockedLogin.status, 403);

    // FR-06 eligibility excludes deactivated supervisor
    const activeList = await listEligibleActiveSupervisorsForCompany(compAId);
    assert.equal(activeList.length, 0);
    await assert.rejects(
      () => assertSupervisorEligibleForAssignment(compAId, supervisor1UserId),
      /Deactivated or inactive supervisors/
    );

    // Historical placement record still exists intact in DB
    const storedPlacement = await prisma.placement.findUnique({
      where: { id: placementId },
      select: { supervisorId: true, status: true },
    });
    assert.equal(storedPlacement?.supervisorId, supervisor1UserId);

    // Reactivate supervisor restores ACTIVE service + ACTIVE account status
    const reactRes = await fetch(
      `${baseUrl}/api/companies/me/supervisors/${supervisor1ProfileId}/reactivate`,
      { method: 'PATCH', headers: { Cookie: repACookie } }
    );
    const reactBody = (await reactRes.json()) as {
      data: {
        serviceStatus: string;
        accountStatus: string;
        reactivatedAt: string | null;
      };
    };
    assert.equal(reactRes.status, 200);
    assert.equal(reactBody.data.serviceStatus, 'ACTIVE');
    assert.equal(reactBody.data.accountStatus, 'ACTIVE');
    assert.ok(reactBody.data.reactivatedAt);

    // Eligible again and can log back in
    const eligible = await assertSupervisorEligibleForAssignment(
      compAId,
      supervisor1UserId
    );
    assert.equal(eligible.id, supervisor1ProfileId);

    const restoredLogin = await fetch(`${baseUrl}/api/portal-auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: SUP_1_UPDATED_EMAIL,
        password: 'Supervisor@New1234',
      }),
    });
    assert.equal(restoredLogin.status, 200);
  });

  it('resets active supervisor password to unique random temporary passwords and persists until supervisor changes password', async () => {
    // Cross-company reset blocked
    const crossResetRes = await fetch(
      `${baseUrl}/api/companies/me/supervisors/${supervisor1ProfileId}/reset-password`,
      { method: 'POST', headers: { Cookie: repBCookie } }
    );
    assert.equal(crossResetRes.status, 403);

    // First reset produces a new random password different from initial & previous password
    const reset1Res = await fetch(
      `${baseUrl}/api/companies/me/supervisors/${supervisor1ProfileId}/reset-password`,
      { method: 'POST', headers: { Cookie: repACookie } }
    );
    const reset1Body = (await reset1Res.json()) as {
      data: {
        accountStatus: string;
        pendingTemporaryPassword: string | null;
      };
    };
    assert.equal(reset1Res.status, 200);
    assert.equal(reset1Body.data.accountStatus, 'PENDING_PASSWORD_CHANGE');
    assert.ok(
      reset1Body.data.pendingTemporaryPassword &&
        reset1Body.data.pendingTemporaryPassword.length >= 12
    );
    const reset1Password = reset1Body.data.pendingTemporaryPassword;
    assert.notEqual(reset1Password, supervisor1InitialPassword);
    assert.notEqual(reset1Password, 'Supervisor@New1234');

    // Second reset generates yet another distinct random temporary password
    const reset2Res = await fetch(
      `${baseUrl}/api/companies/me/supervisors/${supervisor1ProfileId}/reset-password`,
      { method: 'POST', headers: { Cookie: repACookie } }
    );
    const reset2Body = (await reset2Res.json()) as {
      data: {
        accountStatus: string;
        pendingTemporaryPassword: string | null;
      };
    };
    assert.equal(reset2Res.status, 200);
    assert.equal(reset2Body.data.accountStatus, 'PENDING_PASSWORD_CHANGE');
    assert.ok(reset2Body.data.pendingTemporaryPassword);
    const reset2Password = reset2Body.data.pendingTemporaryPassword;
    assert.notEqual(reset2Password, reset1Password);

    // Detail endpoint keeps returning the latest temporary password until supervisor logs in and changes it
    const pendingDetailRes = await fetch(
      `${baseUrl}/api/companies/me/supervisors/${supervisor1ProfileId}`,
      { headers: { Cookie: repACookie } }
    );
    const pendingDetailBody = (await pendingDetailRes.json()) as {
      data: {
        accountStatus: string;
        pendingTemporaryPassword: string | null;
      };
    };
    assert.equal(pendingDetailRes.status, 200);
    assert.equal(pendingDetailBody.data.accountStatus, 'PENDING_PASSWORD_CHANGE');
    assert.equal(pendingDetailBody.data.pendingTemporaryPassword, reset2Password);

    // Old password no longer works
    const staleLogin = await fetch(`${baseUrl}/api/portal-auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: SUP_1_UPDATED_EMAIL,
        password: 'Supervisor@New1234',
      }),
    });
    assert.equal(staleLogin.status, 401);

    // Supervisor logs in with reset2Password, gets redirected to /change-password, and sets a real password
    const tempLogin = await fetch(`${baseUrl}/api/portal-auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: SUP_1_UPDATED_EMAIL,
        password: reset2Password,
      }),
    });
    const tempLoginBody = (await tempLogin.json()) as {
      data: { redirectTo: string; user: { status: string } };
    };
    assert.equal(tempLogin.status, 200);
    assert.equal(tempLoginBody.data.user.status, 'PENDING_PASSWORD_CHANGE');
    assert.equal(tempLoginBody.data.redirectTo, '/change-password');
    const tempCookie = extractSessionCookie(tempLogin.headers.getSetCookie());

    const changeRes = await fetch(`${baseUrl}/api/portal-auth/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: tempCookie },
      body: JSON.stringify({
        currentPassword: reset2Password,
        newPassword: 'Supervisor@Final1234',
        confirmPassword: 'Supervisor@Final1234',
      }),
    });
    assert.equal(changeRes.status, 200);

    // Detail endpoint now reflects ACTIVE and clears pendingTemporaryPassword
    const activeDetailRes = await fetch(
      `${baseUrl}/api/companies/me/supervisors/${supervisor1ProfileId}`,
      { headers: { Cookie: repACookie } }
    );
    const activeDetailBody = (await activeDetailRes.json()) as {
      data: {
        accountStatus: string;
        pendingTemporaryPassword: string | null;
      };
    };
    assert.equal(activeDetailRes.status, 200);
    assert.equal(activeDetailBody.data.accountStatus, 'ACTIVE');
    assert.equal(activeDetailBody.data.pendingTemporaryPassword, null);
  });
});
