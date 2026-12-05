import 'dotenv/config';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import app from '../../../app';
import { prisma } from '../../../config/prisma';
import { auth } from '../../../lib/auth';
import { PORTAL_TYPES, ROLES, USER_STATUSES } from '../../../shared/constants/roles';
import { resetStudentStoreForTests, seedStudentTestState } from '../services/student-store';

let server: Server;
let baseUrl = '';

const TEST_PASSWORD = 'StudentTest@12345';

const EMAILS = {
  studentA: 'test.student.a@dbu.edu.et',
  studentB: 'test.student.b@dbu.edu.et',
  studentPending: 'test.student.pending@dbu.edu.et',
  studentInactive: 'test.student.inactive@dbu.edu.et',
  deptHead: 'test.dh.student.suite@dbu.edu.et',
  companyRep: 'test.rep.student.suite@example.com',
} as const;

const IDS = {
  studentA: '',
  studentB: '',
  studentPending: '',
};

const COOKIES = {
  studentA: '',
  studentB: '',
  studentPending: '',
  studentInactive: '',
  deptHead: '',
  companyRep: '',
};

function extractSessionCookie(setCookieHeaders: string[]): string {
  const tokenCookie = setCookieHeaders.find((c) =>
    c.startsWith('better-auth.session_token=')
  );
  assert.ok(tokenCookie, 'Expected better-auth.session_token cookie in Set-Cookie');
  return tokenCookie.split(';')[0];
}

async function createProvisionedUser(input: {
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
      password: TEST_PASSWORD,
      identifier: input.identifier,
      role: input.role,
      portalType: input.portalType,
      status: input.status,
    },
  });

  assert.ok(created?.user, `Failed to provision test user ${input.email}`);

  await prisma.user.update({
    where: { id: created.user.id },
    data: {
      emailVerified: true,
      status: input.status,
    },
  });

  return created.user.id;
}

async function signInAndGetCookie(
  portalPath: '/api/portal-auth/insider/login' | '/api/portal-auth/partner/login',
  email: string
): Promise<string> {
  const response = await fetch(`${baseUrl}${portalPath}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: TEST_PASSWORD }),
  });

  assert.equal(
    response.status,
    200,
    `Expected 200 login for ${email}, got ${response.status}`
  );
  return extractSessionCookie(response.headers.getSetCookie());
}

async function createDirectBetterAuthCookie(email: string): Promise<string> {
  const response = await auth.api.signInEmail({
    body: { email, password: TEST_PASSWORD },
    asResponse: true,
  });
  assert.equal(response.status, 200);
  return extractSessionCookie(response.headers.getSetCookie());
}

describe('Student Company Browsing, Applications & Authorization (#26-#33)', () => {
  before(async () => {
    resetStudentStoreForTests();
    await prisma.user.deleteMany({
      where: { email: { in: Object.values(EMAILS) } },
    });

    IDS.studentA = await createProvisionedUser({
      name: 'Student One Test',
      email: EMAILS.studentA,
      identifier: 'UGR/9001/15',
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
      status: USER_STATUSES.ACTIVE,
    });

    IDS.studentB = await createProvisionedUser({
      name: 'Student Two Test',
      email: EMAILS.studentB,
      identifier: 'UGR/9002/15',
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
      status: USER_STATUSES.ACTIVE,
    });

    IDS.studentPending = await createProvisionedUser({
      name: 'Student Pending Password',
      email: EMAILS.studentPending,
      identifier: 'UGR/9003/15',
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
      status: USER_STATUSES.PENDING_PASSWORD_CHANGE,
    });

    await createProvisionedUser({
      name: 'Student Inactive Test',
      email: EMAILS.studentInactive,
      identifier: 'UGR/9004/15',
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
      status: USER_STATUSES.ACTIVE,
    });

    await createProvisionedUser({
      name: 'Dept Head Test',
      email: EMAILS.deptHead,
      identifier: 'STAFF/9005/15',
      role: ROLES.DEPARTMENT_HEAD,
      portalType: PORTAL_TYPES.INSIDER,
      status: USER_STATUSES.ACTIVE,
    });

    await createProvisionedUser({
      name: 'Company Rep Test',
      email: EMAILS.companyRep,
      identifier: 'CORP/9006/15',
      role: ROLES.COMPANY_REP,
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

    COOKIES.studentA = await signInAndGetCookie(
      '/api/portal-auth/insider/login',
      EMAILS.studentA
    );
    COOKIES.studentB = await signInAndGetCookie(
      '/api/portal-auth/insider/login',
      EMAILS.studentB
    );
    COOKIES.studentPending = await signInAndGetCookie(
      '/api/portal-auth/insider/login',
      EMAILS.studentPending
    );
    COOKIES.deptHead = await signInAndGetCookie(
      '/api/portal-auth/insider/login',
      EMAILS.deptHead
    );
    COOKIES.companyRep = await signInAndGetCookie(
      '/api/portal-auth/partner/login',
      EMAILS.companyRep
    );

    // Create an active session then deactivate user to verify runtime status enforcement
    COOKIES.studentInactive = await createDirectBetterAuthCookie(EMAILS.studentInactive);
    await prisma.user.update({
      where: { email: EMAILS.studentInactive },
      data: { status: USER_STATUSES.INACTIVE },
    });
  });

  after(async () => {
    resetStudentStoreForTests();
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

  it('rejects unauthenticated requests and enforces STUDENT + INSIDER RBAC (#33)', async () => {
    const unauthRes = await fetch(`${baseUrl}/api/student/companies`);
    assert.equal(unauthRes.status, 401);

    const dhRes = await fetch(`${baseUrl}/api/student/companies`, {
      headers: { Cookie: COOKIES.deptHead },
    });
    assert.equal(dhRes.status, 403);

    const repRes = await fetch(`${baseUrl}/api/student/companies`, {
      headers: { Cookie: COOKIES.companyRep },
    });
    assert.equal(repRes.status, 403);
  });

  it('blocks INACTIVE and PENDING_PASSWORD_CHANGE students from restricted actions (#23, #29)', async () => {
    const inactiveRes = await fetch(`${baseUrl}/api/student/companies`, {
      headers: { Cookie: COOKIES.studentInactive },
    });
    assert.equal(inactiveRes.status, 403);

    const pendingEligibility = await fetch(`${baseUrl}/api/student/eligibility`, {
      headers: { Cookie: COOKIES.studentPending },
    });
    assert.equal(pendingEligibility.status, 403);

    const pendingCompanies = await fetch(`${baseUrl}/api/student/companies`, {
      headers: { Cookie: COOKIES.studentPending },
    });
    assert.equal(pendingCompanies.status, 403);

    const pendingSubmit = await fetch(`${baseUrl}/api/student/applications`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: COOKIES.studentPending,
      },
      body: JSON.stringify({ capacityId: 'cap-ethio-2026' }),
    });
    assert.equal(pendingSubmit.status, 403);
  });

  it('lists only ACTIVE companies with APPROVED capacities and open slots (#26, #27)', async () => {
    const res = await fetch(
      `${baseUrl}/api/student/companies?industrySector=FinTech%20%26%20Banking&sortBy=companyName&order=asc`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(res.status, 200);

    const body = (await res.json()) as {
      success: boolean;
      data: Array<{
        capacityId: string;
        companyName: string;
        partnershipStatus: string;
        status: string;
        remainingSlots: number;
      }>;
      pagination: { totalItems: number };
    };

    assert.equal(body.success, true);
    assert.equal(body.pagination.totalItems, 2);
    assert.equal(body.data[0].companyName, 'Chapa Financial Technologies');
    assert.ok(
      body.data.every(
        (item) =>
          item.partnershipStatus === 'ACTIVE' &&
          item.status === 'APPROVED' &&
          item.remainingSlots > 0
      )
    );

    const unapprovedRes = await fetch(
      `${baseUrl}/api/student/companies/cap-pending-approval`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(unapprovedRes.status, 404);

    const invalidQueryRes = await fetch(
      `${baseUrl}/api/student/companies?limit=999`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(invalidQueryRes.status, 422);
  });

  it('enforces eligibility, prevents duplicates & active placement applications, and allows pending withdrawal (#29-#33)', async () => {
    // 1. Validation error on empty capacityId
    const invalidSubmit = await fetch(`${baseUrl}/api/student/applications`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: COOKIES.studentA,
      },
      body: JSON.stringify({ capacityId: '' }),
    });
    assert.equal(invalidSubmit.status, 422);

    // 2. Upload optional PDF resume (and verify invalid file type / cross-student isolation)
    const badTypeRes = await fetch(`${baseUrl}/api/student/resumes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/octet-stream',
        'X-File-Name': 'malware.exe',
        Cookie: COOKIES.studentA,
      },
      body: Buffer.from('MZ-fake-exe'),
    });
    assert.equal(badTypeRes.status, 400);

    const oversizedRes = await fetch(`${baseUrl}/api/student/resumes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/pdf',
        'X-File-Name': 'large.pdf',
        Cookie: COOKIES.studentA,
      },
      body: Buffer.alloc(5 * 1024 * 1024 + 10, 0x25),
    });
    assert.equal(oversizedRes.status, 413);

    const uploadRes = await fetch(`${baseUrl}/api/student/resumes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/pdf',
        'X-File-Name': 'shambel_cv.pdf',
        Cookie: COOKIES.studentA,
      },
      body: Buffer.from('%PDF-1.4 sample resume'),
    });
    assert.equal(uploadRes.status, 201);
    const uploadBody = (await uploadRes.json()) as {
      data: { fileUrl: string; originalName: string };
    };
    assert.equal(uploadBody.data.originalName, 'shambel_cv.pdf');

    const otherDownloadRes = await fetch(`${baseUrl}${uploadBody.data.fileUrl}`, {
      headers: { Cookie: COOKIES.studentB },
    });
    assert.equal(otherDownloadRes.status, 403);

    const certUploadRes = await fetch(`${baseUrl}/api/student/documents`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/pdf',
        'X-File-Name': 'internship_certificate.pdf',
        Cookie: COOKIES.studentA,
      },
      body: Buffer.from('%PDF-1.4 internship certificate'),
    });
    assert.equal(certUploadRes.status, 201);
    const certUploadBody = (await certUploadRes.json()) as {
      data: { fileUrl: string; originalName: string };
    };
    assert.equal(certUploadBody.data.originalName, 'internship_certificate.pdf');

    const otherCertDownloadRes = await fetch(`${baseUrl}${certUploadBody.data.fileUrl}`, {
      headers: { Cookie: COOKIES.studentB },
    });
    assert.equal(otherCertDownloadRes.status, 403);

    // 3. Successful application submission by Student A with skills, location, priority, resume & optional certificate
    const submitRes = await fetch(`${baseUrl}/api/student/applications`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: COOKIES.studentA,
      },
      body: JSON.stringify({
        capacityId: 'cap-ethio-2026',
        priority: 1,
        preferredPosition: 'Full-Stack Software Intern',
        preferredLocation: 'Addis Ababa',
        skills: ['TypeScript', 'React', 'PostgreSQL'],
        resumeUrl: uploadBody.data.fileUrl,
        resumeFileName: uploadBody.data.originalName,
        previousExperience: '3-month summer web development internship at DBU IT Center.',
        certificateUrl: certUploadBody.data.fileUrl,
        certificateFileName: certUploadBody.data.originalName,
        coverNote: 'Full-stack TypeScript and React experience.',
      }),
    });
    assert.equal(submitRes.status, 201);
    const submitBody = (await submitRes.json()) as {
      success: boolean;
      data: {
        id: string;
        status: string;
        studentId: string;
        priority: number;
        preferredLocation: string;
        skills: string[];
        resumeUrl: string | null;
        previousExperience: string | null;
        certificateUrl: string | null;
        certificateFileName: string | null;
      };
    };
    assert.equal(submitBody.data.status, 'PENDING');
    assert.equal(submitBody.data.studentId, IDS.studentA);
    assert.equal(submitBody.data.priority, 1);
    assert.equal(submitBody.data.preferredLocation, 'Addis Ababa');
    assert.deepEqual(submitBody.data.skills, ['TypeScript', 'React', 'PostgreSQL']);
    assert.equal(submitBody.data.resumeUrl, uploadBody.data.fileUrl);
    assert.equal(
      submitBody.data.previousExperience,
      '3-month summer web development internship at DBU IT Center.'
    );
    assert.equal(submitBody.data.certificateUrl, certUploadBody.data.fileUrl);
    assert.equal(submitBody.data.certificateFileName, 'internship_certificate.pdf');
    const applicationId = submitBody.data.id;

    // 4. Duplicate priority #1 on another company capacity rejected with 409 Conflict
    const dupPriorityRes = await fetch(`${baseUrl}/api/student/applications`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: COOKIES.studentA,
      },
      body: JSON.stringify({
        capacityId: 'cap-cbe-2026',
        priority: 1,
        preferredLocation: 'Addis Ababa',
        skills: ['TypeScript'],
      }),
    });
    assert.equal(dupPriorityRes.status, 409);

    // 3. Duplicate application rejected with 409 Conflict
    const duplicateRes = await fetch(`${baseUrl}/api/student/applications`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: COOKIES.studentA,
      },
      body: JSON.stringify({ capacityId: 'cap-ethio-2026' }),
    });
    assert.equal(duplicateRes.status, 409);

    // 4. Student B cannot see or withdraw Student A's application
    const listBRes = await fetch(`${baseUrl}/api/student/applications`, {
      headers: { Cookie: COOKIES.studentB },
    });
    assert.equal(listBRes.status, 200);
    const listBBody = (await listBRes.json()) as { data: unknown[] };
    assert.equal(listBBody.data.length, 0);

    const getOtherRes = await fetch(
      `${baseUrl}/api/student/applications/${applicationId}`,
      { headers: { Cookie: COOKIES.studentB } }
    );
    assert.equal(getOtherRes.status, 403);

    const withdrawOtherRes = await fetch(
      `${baseUrl}/api/student/applications/${applicationId}/withdraw`,
      {
        method: 'PATCH',
        headers: { Cookie: COOKIES.studentB },
      }
    );
    assert.equal(withdrawOtherRes.status, 403);

    // 5. Student A withdraws their PENDING application
    const withdrawRes = await fetch(
      `${baseUrl}/api/student/applications/${applicationId}/withdraw`,
      {
        method: 'PATCH',
        headers: { Cookie: COOKIES.studentA },
      }
    );
    assert.equal(withdrawRes.status, 200);
    const withdrawBody = (await withdrawRes.json()) as {
      data: { status: string };
    };
    assert.equal(withdrawBody.data.status, 'WITHDRAWN');

    // 6. Withdrawing an already WITHDRAWN application returns 409 Conflict
    const reWithdrawRes = await fetch(
      `${baseUrl}/api/student/applications/${applicationId}/withdraw`,
      {
        method: 'PATCH',
        headers: { Cookie: COOKIES.studentA },
      }
    );
    assert.equal(reWithdrawRes.status, 409);

    // 7. Filtering tracked applications by status=WITHDRAWN returns the withdrawn record
    const trackedRes = await fetch(
      `${baseUrl}/api/student/applications?status=WITHDRAWN`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(trackedRes.status, 200);
    const trackedBody = (await trackedRes.json()) as {
      data: Array<{ id: string; status: string }>;
    };
    assert.equal(trackedBody.data.length, 1);
    assert.equal(trackedBody.data[0].id, applicationId);

    // 8. Ineligible student profile and active-placement student are blocked
    seedStudentTestState({
      profile: {
        id: 'prof-ineligible-test',
        userId: IDS.studentB,
        studentId: 'UGR/9002/15',
        firstName: 'Student',
        middleName: null,
        lastName: 'Two',
        gender: null,
        email: EMAILS.studentB,
        phoneNumber: null,
        department: 'SE',
        program: 'REGULAR',
        batch: '2015',
        enrollmentStatus: 'ACTIVE',
        academicYear: '2026/27',
        cgpa: 1.9,
        skills: [],
        resumeUrl: null,
        isEligible: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      placement: {
        id: 'plc-active-test',
        studentId: IDS.studentA,
        companyId: 'comp-dbu-ict',
        mentorId: null,
        supervisorId: null,
        academicYear: '2026/27',
        startDate: '2026-11-01T00:00:00.000Z',
        endDate: '2027-02-01T00:00:00.000Z',
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    });

    const ineligibleSubmit = await fetch(`${baseUrl}/api/student/applications`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: COOKIES.studentB,
      },
      body: JSON.stringify({ capacityId: 'cap-cbe-2026' }),
    });
    assert.equal(ineligibleSubmit.status, 403);

    const activePlacementSubmit = await fetch(
      `${baseUrl}/api/student/applications`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: COOKIES.studentA,
        },
        body: JSON.stringify({ capacityId: 'cap-cbe-2026' }),
      }
    );
    assert.equal(activePlacementSubmit.status, 409);
  });
});
