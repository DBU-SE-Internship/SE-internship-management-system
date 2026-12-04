import 'dotenv/config';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import app from '../../app';
import { prisma } from '../../config/prisma';
import { PORTAL_TYPES, ROLES, USER_STATUSES } from '../../shared/constants/roles';

let server: Server;
let baseUrl = '';
let dhCookie = '';

const TEST_COMPANY_NAME = 'Test Integration Company PLC';
const TEST_COMPANY_TIN = 'TEST-COMP-TIN-347';
const TEST_PRIMARY_REP_EMAIL = 'primary.rep@testcompany347.et';
const TEST_SECOND_REP_EMAIL = 'second.rep@testcompany347.et';

const TEST_SUSPENDED_COMPANY_NAME = 'Test Suspended Company PLC';
const TEST_SUSPENDED_TIN = 'TEST-SUSP-TIN-347';
const TEST_SUSPENDED_REP_EMAIL = 'suspended.rep@testcompany347.et';

const TEST_PENDING_COMPANY_NAME = 'Test Pending Partnership PLC';
const TEST_PENDING_TIN = 'TEST-PEND-TIN-348';
const TEST_PENDING_REP_EMAIL = 'pending.rep@testcompany347.et';

const TEST_EXPIRED_COMPANY_NAME = 'Test Expired MoU PLC';
const TEST_EXPIRED_TIN = 'TEST-EXP-TIN-348';
const TEST_EXPIRED_REP_EMAIL = 'expired.rep@testcompany347.et';

let createdCompanyId = '';
let primaryRepUserId = '';
let secondRepUserId = '';
let secondRepCookie = '';
let suspendedCompanyId = '';
let pendingCompanyId = '';
let expiredCompanyId = '';

function extractSessionCookie(setCookieHeaders: string[]): string {
  const tokenCookie = setCookieHeaders.find((c) =>
    c.startsWith('better-auth.session_token=')
  );
  assert.ok(tokenCookie, 'Expected better-auth.session_token in Set-Cookie');
  return tokenCookie.split(';')[0];
}

async function cleanupTestRecords(): Promise<void> {
  await prisma.user.deleteMany({
    where: {
      email: {
        in: [
          TEST_PRIMARY_REP_EMAIL,
          TEST_SECOND_REP_EMAIL,
          TEST_SUSPENDED_REP_EMAIL,
          TEST_PENDING_REP_EMAIL,
          TEST_EXPIRED_REP_EMAIL,
        ],
      },
    },
  });

  await prisma.company.deleteMany({
    where: {
      name: {
        in: [
          TEST_COMPANY_NAME,
          TEST_SUSPENDED_COMPANY_NAME,
          TEST_PENDING_COMPANY_NAME,
          TEST_EXPIRED_COMPANY_NAME,
        ],
      },
    },
  });
}

describe('Companies Module — #347, #348, #349, #350', () => {
  before(async () => {
    await cleanupTestRecords();

    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const address = server.address();
        if (address && typeof address === 'object') {
          baseUrl = `http://127.0.0.1:${address.port}`;
        }
        resolve();
      });
    });

    const loginRes = await fetch(`${baseUrl}/api/portal-auth/insider/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: process.env.SEED_DH_EMAIL || 'head.se@dbu.edu.et',
        password: process.env.SEED_DH_PASSWORD || 'Admin@12345',
      }),
    });
    assert.equal(loginRes.status, 200);
    dhCookie = extractSessionCookie(loginRes.headers.getSetCookie());
  });

  after(async () => {
    await cleanupTestRecords();
    await prisma.$disconnect();
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('provisions Company, CompanyRepProfile, invitation payload, and REP_INVITED audit log (#347, #349)', async () => {
    const res = await fetch(`${baseUrl}/api/users/companies`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: dhCookie,
      },
      body: JSON.stringify({
        companyName: TEST_COMPANY_NAME,
        industrySector: 'Software Engineering',
        tinNumber: TEST_COMPANY_TIN,
        city: 'Addis Ababa',
        region: 'Addis Ababa',
        specificAddress: 'Bole Sub-City, Street 12',
        mouReferenceNumber: 'DBU-SE-MOU-2026-347',
        repFirstName: 'Tigist',
        repLastName: 'Haile',
        repEmail: TEST_PRIMARY_REP_EMAIL,
        repJobTitle: 'HR Manager',
        repDepartment: 'People & Culture',
      }),
    });

    const body = (await res.json()) as {
      success: boolean;
      data: {
        company: { id: string; name: string };
        representative: { id: string; role: string; status: string };
        invitation: {
          loginUrl: string;
          status: string;
          deliveryMethod: string;
          recipientEmail: string;
        };
      };
    };

    assert.equal(res.status, 201);
    assert.equal(body.success, true);
    createdCompanyId = body.data.company.id;
    primaryRepUserId = body.data.representative.id;

    assert.ok(body.data.invitation.loginUrl.endsWith('/partner/login'));
    assert.equal(body.data.invitation.status, 'SENT');
    assert.equal(body.data.invitation.recipientEmail, TEST_PRIMARY_REP_EMAIL);

    const repProfile = await prisma.companyRepProfile.findUnique({
      where: { userId: primaryRepUserId },
    });
    assert.ok(repProfile, 'CompanyRepProfile should be created');
    assert.equal(repProfile.firstName, 'Tigist');
    assert.equal(repProfile.lastName, 'Haile');
    assert.equal(repProfile.jobTitle, 'HR Manager');
    assert.equal(repProfile.department, 'People & Culture');
    assert.ok(repProfile.invitedAt, 'invitedAt should be recorded');
    assert.equal(repProfile.activatedAt, null);

    const auditLog = await prisma.companyAuditLog.findFirst({
      where: {
        companyId: createdCompanyId,
        action: 'REP_INVITED',
      },
    });
    assert.ok(auditLog, 'REP_INVITED audit log should be recorded');
  });

  it('lists partnered companies for Department Head via GET /api/companies', async () => {
    const res = await fetch(
      `${baseUrl}/api/companies?search=${encodeURIComponent(TEST_COMPANY_NAME)}`,
      {
        headers: { Cookie: dhCookie },
      }
    );

    const body = (await res.json()) as {
      success: boolean;
      data: Array<{ id: string; name: string; mouReferenceNumber: string | null }>;
      pagination: { totalItems: number };
    };

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.ok(body.pagination.totalItems >= 1);
    assert.equal(body.data[0].id, createdCompanyId);
    assert.equal(body.data[0].mouReferenceNumber, 'DBU-SE-MOU-2026-347');
  });

  it('registers an additional representative for an existing active partnered company and returns invitation (#347, #349)', async () => {
    const res = await fetch(
      `${baseUrl}/api/companies/${createdCompanyId}/representatives`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: dhCookie,
        },
        body: JSON.stringify({
          repFirstName: 'Dawit',
          repLastName: 'Bekele',
          repEmail: TEST_SECOND_REP_EMAIL,
          repPhoneNumber: '+251911223344',
          repJobTitle: 'Engineering Director',
          repDepartment: 'Engineering',
        }),
      }
    );

    const body = (await res.json()) as {
      success: boolean;
      data: {
        company: { id: string; name: string };
        representative: {
          id: string;
          role: string;
          portalType: string;
          status: string;
          jobTitle: string | null;
          temporaryPassword: string;
        };
        invitation: { loginUrl: string; status: string };
      };
    };

    assert.equal(res.status, 201);
    assert.equal(body.success, true);
    secondRepUserId = body.data.representative.id;
    assert.equal(body.data.company.id, createdCompanyId);
    assert.equal(body.data.representative.role, ROLES.COMPANY_REP);
    assert.equal(body.data.representative.portalType, PORTAL_TYPES.OUTSIDER);
    assert.equal(
      body.data.representative.status,
      USER_STATUSES.PENDING_PASSWORD_CHANGE
    );
    assert.equal(body.data.representative.jobTitle, 'Engineering Director');
    assert.equal(body.data.invitation.status, 'SENT');
  });

  it('allows Department Head to resend invitation for unactivated representative (#349)', async () => {
    const res = await fetch(
      `${baseUrl}/api/companies/${createdCompanyId}/representatives/${secondRepUserId}/resend-invitation`,
      {
        method: 'POST',
        headers: { Cookie: dhCookie },
      }
    );

    const body = (await res.json()) as {
      success: boolean;
      data: {
        invitation: { loginUrl: string; status: string; recipientEmail: string };
        temporaryPassword: string;
      };
    };

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.invitation.status, 'SENT');
    assert.equal(body.data.invitation.recipientEmail, TEST_SECOND_REP_EMAIL);
    assert.ok(body.data.temporaryPassword.length >= 8);
  });

  it('rejects representative registration when partnership is SUSPENDED, PENDING, or MoU-expired (#348)', async () => {
    const suspendedCompany = await prisma.company.create({
      data: {
        name: TEST_SUSPENDED_COMPANY_NAME,
        industrySector: 'FinTech',
        tinNumber: TEST_SUSPENDED_TIN,
        city: 'Addis Ababa',
        region: 'Addis Ababa',
        address: 'Kazanchis',
        partnershipStatus: 'SUSPENDED',
      },
    });
    suspendedCompanyId = suspendedCompany.id;

    const pendingCompany = await prisma.company.create({
      data: {
        name: TEST_PENDING_COMPANY_NAME,
        industrySector: 'Cloud',
        tinNumber: TEST_PENDING_TIN,
        city: 'Addis Ababa',
        region: 'Addis Ababa',
        address: 'Bole',
        partnershipStatus: 'PENDING',
      },
    });
    pendingCompanyId = pendingCompany.id;

    const expiredCompany = await prisma.company.create({
      data: {
        name: TEST_EXPIRED_COMPANY_NAME,
        industrySector: 'Telecom',
        tinNumber: TEST_EXPIRED_TIN,
        city: 'Debre Birhan',
        region: 'Amhara',
        address: 'Main Road',
        partnershipStatus: 'ACTIVE',
        mouStartDate: new Date('2023-01-01T00:00:00.000Z'),
        mouEndDate: new Date('2024-01-01T00:00:00.000Z'),
      },
    });
    expiredCompanyId = expiredCompany.id;

    for (const [id, email] of [
      [suspendedCompanyId, TEST_SUSPENDED_REP_EMAIL],
      [pendingCompanyId, TEST_PENDING_REP_EMAIL],
      [expiredCompanyId, TEST_EXPIRED_REP_EMAIL],
    ]) {
      const res = await fetch(`${baseUrl}/api/companies/${id}/representatives`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: dhCookie,
        },
        body: JSON.stringify({
          repFirstName: 'Blocked',
          repLastName: 'Rep',
          repEmail: email,
        }),
      });
      const body = (await res.json()) as { error: { code: string } };
      assert.equal(res.status, 403);
      assert.equal(body.error.code, 'FORBIDDEN');
    }
  });

  it('activates Company Representative via /portal-auth/partner/login + /change-password and records activatedAt + REP_ACTIVATED (#350)', async () => {
    const loginRes = await fetch(`${baseUrl}/api/portal-auth/partner/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: TEST_SECOND_REP_EMAIL,
        password: 'Company@1234',
      }),
    });

    const loginBody = (await loginRes.json()) as {
      data: { redirectTo: string; user: { status: string } };
    };
    assert.equal(loginRes.status, 200);
    assert.equal(loginBody.data.redirectTo, '/change-password');
    assert.equal(
      loginBody.data.user.status,
      USER_STATUSES.PENDING_PASSWORD_CHANGE
    );
    secondRepCookie = extractSessionCookie(loginRes.headers.getSetCookie());

    const changeRes = await fetch(`${baseUrl}/api/portal-auth/change-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: secondRepCookie,
      },
      body: JSON.stringify({
        currentPassword: 'Company@1234',
        newPassword: 'NewStrongPassword123',
        confirmPassword: 'NewStrongPassword123',
      }),
    });

    const changeBody = (await changeRes.json()) as {
      data: { redirectTo: string };
    };
    assert.equal(changeRes.status, 200);
    assert.equal(changeBody.data.redirectTo, '/company-rep');
    secondRepCookie = extractSessionCookie(changeRes.headers.getSetCookie());

    const repProfile = await prisma.companyRepProfile.findUnique({
      where: { userId: secondRepUserId },
    });
    assert.ok(repProfile?.activatedAt, 'activatedAt should be set upon activation');

    const activatedAudit = await prisma.companyAuditLog.findFirst({
      where: {
        companyId: createdCompanyId,
        actorId: secondRepUserId,
        action: 'REP_ACTIVATED',
      },
    });
    assert.ok(activatedAudit, 'REP_ACTIVATED audit log should be recorded');

    // Resending invitation after activation should be rejected
    const resendAfterRes = await fetch(
      `${baseUrl}/api/companies/${createdCompanyId}/representatives/${secondRepUserId}/resend-invitation`,
      {
        method: 'POST',
        headers: { Cookie: dhCookie },
      }
    );
    assert.equal(resendAfterRes.status, 400);
  });

  it('returns onboarding status requiring profile completion and verification after activation (#350)', async () => {
    const res = await fetch(`${baseUrl}/api/companies/me/onboarding-status`, {
      headers: { Cookie: secondRepCookie },
    });

    const body = (await res.json()) as {
      success: boolean;
      data: {
        userStatus: string;
        activatedAt: string | null;
        isProfileCompleted: boolean;
        partnershipStatus: string;
        verificationStatus: string;
        canAccessInternshipFeatures: boolean;
        nextRequiredStep: string;
        blockingReasons: string[];
      };
    };

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.userStatus, USER_STATUSES.ACTIVE);
    assert.ok(body.data.activatedAt);
    assert.equal(body.data.isProfileCompleted, false);
    assert.equal(body.data.partnershipStatus, 'ACTIVE');
    assert.equal(body.data.verificationStatus, 'UNVERIFIED');
    assert.equal(body.data.canAccessInternshipFeatures, false);
    assert.equal(body.data.nextRequiredStep, 'COMPLETE_PROFILE');
    assert.ok(body.data.blockingReasons.length >= 2);
  });

  it('allows Department Head to update partnership/verification status with audit logs, and blocks COMPANY_REP (#348)', async () => {
    const forbiddenRes = await fetch(
      `${baseUrl}/api/companies/${createdCompanyId}/partnership`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: secondRepCookie,
        },
        body: JSON.stringify({ verificationStatus: 'VERIFIED' }),
      }
    );
    assert.equal(forbiddenRes.status, 403);

    const dhRes = await fetch(
      `${baseUrl}/api/companies/${createdCompanyId}/partnership`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: dhCookie,
        },
        body: JSON.stringify({
          partnershipStatus: 'ACTIVE',
          verificationStatus: 'VERIFIED',
          verificationNote: 'MoU and company credentials verified.',
          mouStartDate: '2026-01-01T00:00:00.000Z',
          mouEndDate: '2028-01-01T00:00:00.000Z',
        }),
      }
    );

    const dhBody = (await dhRes.json()) as {
      success: boolean;
      data: { verificationStatus: string; partnershipStatus: string };
    };
    assert.equal(dhRes.status, 200);
    assert.equal(dhBody.data.verificationStatus, 'VERIFIED');
    assert.equal(dhBody.data.partnershipStatus, 'ACTIVE');

    const verifyAudit = await prisma.companyAuditLog.findFirst({
      where: {
        companyId: createdCompanyId,
        action: 'VERIFICATION_STATUS_CHANGED',
      },
    });
    assert.ok(verifyAudit, 'VERIFICATION_STATUS_CHANGED audit log should exist');
  });

  it('rejects unauthenticated requests to /api/companies with 401', async () => {
    const res = await fetch(`${baseUrl}/api/companies`);
    assert.equal(res.status, 401);
  });
});
