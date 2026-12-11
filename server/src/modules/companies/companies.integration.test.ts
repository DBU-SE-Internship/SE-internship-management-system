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

    const loginRes = await fetch(`${baseUrl}/api/portal-auth/login`, {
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

    assert.ok(body.data.invitation.loginUrl.endsWith('/login'));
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

  it('activates Company Representative via /portal-auth/login + /change-password and records activatedAt + REP_ACTIVATED (#350)', async () => {
    const loginRes = await fetch(`${baseUrl}/api/portal-auth/login`, {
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

  it('returns onboarding status requiring profile completion after activation (#350)', async () => {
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
    assert.ok(body.data.blockingReasons.length >= 1);
  });

  it('blocks internship access and profile updates before profile completion (#353, #355)', async () => {
    const accessRes = await fetch(`${baseUrl}/api/companies/me/internship-access`, {
      headers: { Cookie: secondRepCookie },
    });
    const accessBody = (await accessRes.json()) as { error: { code: string } };
    assert.equal(accessRes.status, 403);
    assert.equal(accessBody.error.code, 'FORBIDDEN');

    const prematurePatchRes = await fetch(`${baseUrl}/api/companies/me`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: secondRepCookie,
      },
      body: JSON.stringify({ description: 'Too early update' }),
    });
    assert.equal(prematurePatchRes.status, 400);
  });

  it('completes company profile via POST /api/companies/me/complete-profile and unlocks internship access (#351, #355)', async () => {
    const invalidRes = await fetch(`${baseUrl}/api/companies/me/complete-profile`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: secondRepCookie,
      },
      body: JSON.stringify({
        name: TEST_COMPANY_NAME,
        tinNumber: TEST_COMPANY_TIN,
        industrySector: 'Software Engineering',
        city: 'Addis Ababa',
        region: 'Addis Ababa',
        address: 'Bole',
        website: 'not-a-valid-url',
        contactEmail: 'info@testcompany347.et',
        contactPhone: '+251911223344',
      }),
    });
    assert.equal(invalidRes.status, 422);

    const completeRes = await fetch(`${baseUrl}/api/companies/me/complete-profile`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: secondRepCookie,
      },
      body: JSON.stringify({
        name: TEST_COMPANY_NAME,
        tinNumber: TEST_COMPANY_TIN,
        industrySector: 'Software Engineering',
        city: 'Addis Ababa',
        region: 'Addis Ababa',
        address: 'Bole Sub-City, Street 12',
        website: 'https://testcompany347.et',
        contactEmail: 'internships@testcompany347.et',
        contactPhone: '+251116000111',
        description: 'Partner software engineering company hosting DBU interns.',
        companySize: '51-200',
        repPhoneNumber: '+251911223344',
        repJobTitle: 'VP of Engineering',
        repDepartment: 'Engineering',
      }),
    });

    const completeBody = (await completeRes.json()) as {
      success: boolean;
      data: {
        id: string;
        isProfileCompleted: boolean;
        verificationStatus: string;
        website: string;
        representative: { jobTitle: string };
      };
    };

    assert.equal(completeRes.status, 200);
    assert.equal(completeBody.success, true);
    assert.equal(completeBody.data.isProfileCompleted, true);
    assert.equal(completeBody.data.verificationStatus, 'VERIFIED');
    assert.equal(completeBody.data.website, 'https://testcompany347.et');
    assert.equal(completeBody.data.representative.jobTitle, 'VP of Engineering');

    // Duplicate completion should be rejected with 409 CONFLICT
    const duplicateCompleteRes = await fetch(
      `${baseUrl}/api/companies/me/complete-profile`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: secondRepCookie,
        },
        body: JSON.stringify({
          name: TEST_COMPANY_NAME,
          tinNumber: TEST_COMPANY_TIN,
          industrySector: 'Software Engineering',
          city: 'Addis Ababa',
          region: 'Addis Ababa',
          address: 'Bole Sub-City, Street 12',
          website: 'https://testcompany347.et',
          contactEmail: 'internships@testcompany347.et',
          contactPhone: '+251116000111',
        }),
      }
    );
    assert.equal(duplicateCompleteRes.status, 409);

    // Internship access unlocks immediately once profile is completed and partnership is active
    const unlockedRes = await fetch(`${baseUrl}/api/companies/me/internship-access`, {
      headers: { Cookie: secondRepCookie },
    });
    const unlockedBody = (await unlockedRes.json()) as {
      success: boolean;
      data: { eligible: boolean; companyId: string };
    };
    assert.equal(unlockedRes.status, 200);
    assert.equal(unlockedBody.data.eligible, true);
    assert.equal(unlockedBody.data.companyId, createdCompanyId);
  });

  it('retrieves own company profile, partnership status, and enforces cross-company isolation (#352, #354, #355)', async () => {
    const meRes = await fetch(`${baseUrl}/api/companies/me`, {
      headers: { Cookie: secondRepCookie },
    });
    const meBody = (await meRes.json()) as {
      success: boolean;
      data: { id: string; name: string; contactEmail: string };
    };
    assert.equal(meRes.status, 200);
    assert.equal(meBody.data.id, createdCompanyId);
    assert.equal(meBody.data.contactEmail, 'internships@testcompany347.et');

    const statusRes = await fetch(`${baseUrl}/api/companies/me/verification-status`, {
      headers: { Cookie: secondRepCookie },
    });
    const statusBody = (await statusRes.json()) as {
      success: boolean;
      data: {
        isProfileCompleted: boolean;
        verificationStatus: string;
        canAccessInternshipFeatures: boolean;
        recentAuditLogs: Array<{ action: string }>;
      };
    };
    assert.equal(statusRes.status, 200);
    assert.equal(statusBody.data.isProfileCompleted, true);
    assert.equal(statusBody.data.verificationStatus, 'VERIFIED');
    assert.equal(statusBody.data.canAccessInternshipFeatures, true);
    assert.ok(
      statusBody.data.recentAuditLogs.some((log) => log.action === 'PROFILE_COMPLETED')
    );

    // Cross-company access attempt must return 403 FORBIDDEN
    const crossCompanyRes = await fetch(
      `${baseUrl}/api/companies/${suspendedCompanyId}`,
      {
        headers: { Cookie: secondRepCookie },
      }
    );
    assert.equal(crossCompanyRes.status, 403);
  });

  it('allows Department Head to suspend and restore company partnership governance (#348, #355)', async () => {
    const forbiddenRes = await fetch(
      `${baseUrl}/api/companies/${createdCompanyId}/partnership`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: secondRepCookie,
        },
        body: JSON.stringify({ partnershipStatus: 'SUSPENDED' }),
      }
    );
    assert.equal(forbiddenRes.status, 403);

    const suspendRes = await fetch(
      `${baseUrl}/api/companies/${createdCompanyId}/partnership`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: dhCookie,
        },
        body: JSON.stringify({
          partnershipStatus: 'SUSPENDED',
          verificationNote: 'Temporary suspension check.',
        }),
      }
    );
    assert.equal(suspendRes.status, 200);

    const suspendedAccessRes = await fetch(`${baseUrl}/api/companies/me/internship-access`, {
      headers: { Cookie: secondRepCookie },
    });
    assert.equal(suspendedAccessRes.status, 403);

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
          verificationNote: 'MoU and active partnership confirmed.',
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
    assert.equal(dhBody.data.partnershipStatus, 'ACTIVE');

    const partnershipAudit = await prisma.companyAuditLog.findFirst({
      where: {
        companyId: createdCompanyId,
        action: 'PARTNERSHIP_STATUS_CHANGED',
      },
    });
    assert.ok(partnershipAudit, 'PARTNERSHIP_STATUS_CHANGED audit log should exist');

    // Now internship access is restored!
    const unlockedRes = await fetch(`${baseUrl}/api/companies/me/internship-access`, {
      headers: { Cookie: secondRepCookie },
    });
    const unlockedBody = (await unlockedRes.json()) as {
      success: boolean;
      data: { eligible: boolean; companyId: string };
    };
    assert.equal(unlockedRes.status, 200);
    assert.equal(unlockedBody.data.eligible, true);
    assert.equal(unlockedBody.data.companyId, createdCompanyId);
  });

  it('updates permitted profile fields and blocks protected status injection without locking internship access (#353, #355)', async () => {
    // Reject numeric values in company/location/sector/role text fields & invalid phone or digits-only address
    const invalidProfileUpdate = await fetch(`${baseUrl}/api/companies/me`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: secondRepCookie,
      },
      body: JSON.stringify({
        name: 'Company 123',
        industrySector: 'FinTech 2',
        city: 'Addis 1',
        region: 'Amhara 9',
        address: '12345',
        contactPhone: 'not-a-phone',
        repJobTitle: 'Manager 2',
        repDepartment: 'Engineering 3',
      }),
    });
    assert.equal(invalidProfileUpdate.status, 422);

    // Reject attempts to overwrite protected fields via .strict()
    const injectRes = await fetch(`${baseUrl}/api/companies/me`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: secondRepCookie,
      },
      body: JSON.stringify({
        description: 'Updated description',
        partnershipStatus: 'SUSPENDED',
      }),
    });
    assert.equal(injectRes.status, 422);

    // Non-sensitive update keeps VERIFIED status
    const minorUpdateRes = await fetch(`${baseUrl}/api/companies/me`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: secondRepCookie,
      },
      body: JSON.stringify({
        description: 'Updated software engineering internship partner profile.',
        repJobTitle: 'Head of Engineering',
      }),
    });
    const minorBody = (await minorUpdateRes.json()) as {
      data: {
        description: string;
        verificationStatus: string;
        representative: { jobTitle: string };
      };
    };
    assert.equal(minorUpdateRes.status, 200);
    assert.equal(minorBody.data.verificationStatus, 'VERIFIED');
    assert.equal(minorBody.data.representative.jobTitle, 'Head of Engineering');

    // Core company identity update persists cleanly without revoking internship access
    const coreUpdateRes = await fetch(`${baseUrl}/api/companies/me`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: secondRepCookie,
      },
      body: JSON.stringify({
        industrySector: 'Enterprise Software & Cloud',
      }),
    });
    const coreUpdateBody = (await coreUpdateRes.json()) as {
      data: { industrySector: string; verificationStatus: string };
    };
    assert.equal(coreUpdateRes.status, 200);
    assert.equal(coreUpdateBody.data.industrySector, 'Enterprise Software & Cloud');
    assert.equal(coreUpdateBody.data.verificationStatus, 'VERIFIED');

    const stillUnlockedRes = await fetch(`${baseUrl}/api/companies/me/internship-access`, {
      headers: { Cookie: secondRepCookie },
    });
    assert.equal(stillUnlockedRes.status, 200);
  });

  it('rejects unauthenticated requests to /api/companies with 401', async () => {
    const res = await fetch(`${baseUrl}/api/companies`);
    assert.equal(res.status, 401);
  });
});
