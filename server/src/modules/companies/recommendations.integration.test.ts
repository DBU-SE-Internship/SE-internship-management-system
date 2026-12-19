import 'dotenv/config';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import type { Server } from 'node:http';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import app from '../../app';
import { prisma } from '../../config/prisma';
import { DEFAULT_RECOMMENDATION_FIELD_LAYOUT } from './recommendations.validation';

let server: Server;
let baseUrl = '';
let dhUserId = '';
let dhCookie = '';
let repACookie = '';
let repBCookie = '';

const COMP_A_NAME = 'Recommendation Alpha Tech PLC';
const COMP_A_TIN = 'REC-TIN-ALPHA-901';
const REP_A_EMAIL = 'rep.alpha@recommend901.et';

const COMP_B_NAME = 'Recommendation Beta Systems PLC';
const COMP_B_TIN = 'REC-TIN-BETA-902';
const REP_B_EMAIL = 'rep.beta@recommend902.et';

const STUDENT_1_EMAIL = 'student1.rec901@dbu.edu.et';
const STUDENT_1_ID = 'DBU9901901';
const STUDENT_2_EMAIL = 'student2.rec902@dbu.edu.et';
const STUDENT_2_ID = 'DBU9902902';

let compAId = '';
let compBId = '';
let student1UserId = '';
let student2UserId = '';
let placementACompletedId = '';
let placementAActiveId = '';
let placementBCompletedId = '';
let issuedLetterId = '';

// Minimal valid 1x1 RGB PNG binary buffer
const VALID_1X1_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADUlEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC',
  'base64'
);

const MINIMAL_VALID_PDF = Buffer.from(
  '%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n',
  'utf8'
);

function extractSessionCookie(setCookieHeaders: string[]): string {
  const tokenCookie = setCookieHeaders.find((c) =>
    c.startsWith('better-auth.session_token=')
  );
  assert.ok(tokenCookie, 'Expected better-auth.session_token in Set-Cookie');
  return tokenCookie.split(';')[0];
}

async function cleanup(): Promise<void> {
  const companies = await prisma.company.findMany({
    where: { name: { in: [COMP_A_NAME, COMP_B_NAME] } },
    select: { id: true },
  });
  const companyIds = companies.map((c) => c.id);

  if (companyIds.length > 0) {
    await prisma.issuedRecommendationLetter.deleteMany({
      where: { companyId: { in: companyIds } },
    });
    await prisma.companyRecommendationTemplate.deleteMany({
      where: { companyId: { in: companyIds } },
    });

    const placements = await prisma.placement.findMany({
      where: { companyId: { in: companyIds } },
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

    await prisma.companyAuditLog.deleteMany({
      where: { companyId: { in: companyIds } },
    });
  }

  await prisma.notification.deleteMany({
    where: {
      recipient: {
        email: {
          in: [STUDENT_1_EMAIL, STUDENT_2_EMAIL, REP_A_EMAIL, REP_B_EMAIL],
        },
      },
    },
  });

  await prisma.company.deleteMany({
    where: { name: { in: [COMP_A_NAME, COMP_B_NAME] } },
  });

  await prisma.user.deleteMany({
    where: {
      email: {
        in: [REP_A_EMAIL, REP_B_EMAIL, STUDENT_1_EMAIL, STUDENT_2_EMAIL],
      },
    },
  });

  for (const cid of [compAId, compBId]) {
    if (cid) {
      await fs.rm(path.resolve(process.cwd(), 'uploads', 'recommendations', cid), {
        recursive: true,
        force: true,
      });
    }
  }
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
      repFirstName: 'Rec',
      repLastName: 'Manager',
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
      website: 'https://recommend901.et',
      contactEmail: repEmail,
      contactPhone: '+251911223388',
    }),
  });
  assert.equal(compRes.status, 200);

  return { companyId, repCookie };
}

async function provisionActiveStudent(
  studentId: string,
  firstName: string,
  lastName: string,
  email: string
): Promise<{ userId: string; cookie: string }> {
  const res = await fetch(`${baseUrl}/api/users/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
    body: JSON.stringify({
      studentId,
      firstName,
      middleName: 'Tesfaye',
      lastName,
      gender: 'MALE',
      email,
      department: 'SE',
      program: 'REGULAR',
      batch: '2023',
      enrollmentStatus: 'ACTIVE',
      cgpa: 3.9,
    }),
  });
  assert.equal(res.status, 201);

  const studentUser = await prisma.user.findUniqueOrThrow({
    where: { email },
    select: { id: true },
  });

  const loginRes = await fetch(`${baseUrl}/api/portal-auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'Student@1234' }),
  });
  assert.equal(loginRes.status, 200);
  let cookie = extractSessionCookie(loginRes.headers.getSetCookie());

  const pwRes = await fetch(`${baseUrl}/api/portal-auth/change-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({
      currentPassword: 'Student@1234',
      newPassword: 'Student@New1234',
      confirmPassword: 'Student@New1234',
    }),
  });
  assert.equal(pwRes.status, 200);
  cookie = extractSessionCookie(pwRes.headers.getSetCookie());

  return { userId: studentUser.id, cookie };
}

describe('Company Rep & Student Recommendation Letter Workflow', () => {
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
    compBId = beta.companyId;
    repBCookie = beta.repCookie;

    const s1 = await provisionActiveStudent(
      STUDENT_1_ID,
      'Mekonnen',
      'Girma',
      STUDENT_1_EMAIL
    );
    student1UserId = s1.userId;

    const s2 = await provisionActiveStudent(
      STUDENT_2_ID,
      'Hanna',
      'Solomon',
      STUDENT_2_EMAIL
    );
    student2UserId = s2.userId;

    const startDate = new Date('2026-02-01T00:00:00Z');
    const endDate = new Date('2026-06-30T00:00:00Z');

    const capA = await prisma.companyCapacity.create({
      data: {
        companyId: compAId,
        title: 'Cloud & Backend Interns',
        specialization: 'Cloud & Backend Engineering',
        academicYear: '2025/26',
        semester: 'FIRST',
        totalSlots: 5,
        remainingSlots: 3,
        status: 'APPROVED',
        createdById: dhUserId,
      },
    });

    const capB = await prisma.companyCapacity.create({
      data: {
        companyId: compBId,
        title: 'Mobile Engineering Interns',
        specialization: 'Mobile Apps',
        academicYear: '2025/26',
        semester: 'FIRST',
        totalSlots: 3,
        remainingSlots: 2,
        status: 'APPROVED',
        createdById: dhUserId,
      },
    });

    const placementACompleted = await prisma.placement.create({
      data: {
        studentId: student1UserId,
        companyId: compAId,
        capacityId: capA.id,
        academicYear: '2025/26',
        status: 'COMPLETED',
        startDate,
        endDate,
        assignedById: dhUserId,
      },
    });
    placementACompletedId = placementACompleted.id;

    const placementAActive = await prisma.placement.create({
      data: {
        studentId: student2UserId,
        companyId: compAId,
        capacityId: capA.id,
        academicYear: '2025/26',
        status: 'ACTIVE',
        startDate,
        endDate,
        assignedById: dhUserId,
      },
    });
    placementAActiveId = placementAActive.id;

    const placementBCompleted = await prisma.placement.create({
      data: {
        studentId: student2UserId,
        companyId: compBId,
        capacityId: capB.id,
        academicYear: '2025/26',
        status: 'COMPLETED',
        startDate,
        endDate,
        assignedById: dhUserId,
      },
    });
    placementBCompletedId = placementBCompleted.id;
  });

  after(async () => {
    await cleanup();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('retrieves default company recommendation template and saves signer + layout configuration', async () => {
    const getRes = await fetch(
      `${baseUrl}/api/companies/me/recommendations/template`,
      { headers: { Cookie: repACookie } }
    );
    assert.equal(getRes.status, 200);
    const getBody = (await getRes.json()) as {
      success: boolean;
      data: { companyId: string; hasTemplateFile: boolean };
    };
    assert.equal(getBody.success, true);
    assert.equal(getBody.data.companyId, compAId);
    assert.equal(getBody.data.hasTemplateFile, false);

    const updatedLayout = {
      ...DEFAULT_RECOMMENDATION_FIELD_LAYOUT,
      studentName: {
        ...DEFAULT_RECOMMENDATION_FIELD_LAYOUT.studentName,
        x: 10,
        y: 24,
        fontSize: 16,
      },
    };

    const patchRes = await fetch(
      `${baseUrl}/api/companies/me/recommendations/template`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          signerName: 'Samuel Abera',
          signerTitle: 'Engineering Director',
          defaultRecommendation:
            'We gladly endorse the intern for strong engineering performance.',
          fieldLayout: updatedLayout,
        }),
      }
    );
    assert.equal(patchRes.status, 200);
    const patchBody = (await patchRes.json()) as {
      data: {
        signerName: string;
        fieldLayout: { studentName: { x: number; y: number } };
      };
    };
    assert.equal(patchBody.data.signerName, 'Samuel Abera');
    assert.equal(patchBody.data.fieldLayout.studentName.x, 10);
    assert.equal(patchBody.data.fieldLayout.studentName.y, 24);
  });

  it('validates magic bytes and uploads company template (PNG/PDF), logo, and signature', async () => {
    const invalidRes = await fetch(
      `${baseUrl}/api/companies/me/recommendations/assets/logo`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'image/png',
          'x-file-name': 'fake-logo.png',
          Cookie: repACookie,
        },
        body: Buffer.from('not-a-valid-png-file'),
      }
    );
    assert.equal(invalidRes.status, 400);

    const logoRes = await fetch(
      `${baseUrl}/api/companies/me/recommendations/assets/logo`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'image/png',
          'x-file-name': 'company-logo.png',
          Cookie: repACookie,
        },
        body: VALID_1X1_PNG,
      }
    );
    assert.equal(logoRes.status, 200);

    const sigRes = await fetch(
      `${baseUrl}/api/companies/me/recommendations/assets/signature`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'image/png',
          'x-file-name': 'auth-signature.png',
          Cookie: repACookie,
        },
        body: VALID_1X1_PNG,
      }
    );
    assert.equal(sigRes.status, 200);

    const pdfTemplateRes = await fetch(
      `${baseUrl}/api/companies/me/recommendations/assets/template`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/pdf',
          'x-file-name': 'letterhead.pdf',
          Cookie: repACookie,
        },
        body: MINIMAL_VALID_PDF,
      }
    );
    assert.equal(pdfTemplateRes.status, 200);
    const pdfTemplateBody = (await pdfTemplateRes.json()) as {
      data: {
        hasTemplateFile: boolean;
        templateMimeType: string;
        hasLogoFile: boolean;
        hasSignatureFile: boolean;
      };
    };
    assert.equal(pdfTemplateBody.data.hasTemplateFile, true);
    assert.equal(pdfTemplateBody.data.templateMimeType, 'application/pdf');
    assert.equal(pdfTemplateBody.data.hasLogoFile, true);
    assert.equal(pdfTemplateBody.data.hasSignatureFile, true);

    // Replace template with valid PNG too so PDF embedding also runs end-to-end
    const pngTemplateRes = await fetch(
      `${baseUrl}/api/companies/me/recommendations/assets/template`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'image/png',
          'x-file-name': 'letterhead.png',
          Cookie: repACookie,
        },
        body: VALID_1X1_PNG,
      }
    );
    assert.equal(pngTemplateRes.status, 200);

    const assetGetRes = await fetch(
      `${baseUrl}/api/companies/me/recommendations/assets/logo`,
      { headers: { Cookie: repACookie } }
    );
    assert.equal(assetGetRes.status, 200);
    assert.equal(assetGetRes.headers.get('content-type'), 'image/png');
  });

  it('filters eligible COMPLETED students and isolates companies across tenants', async () => {
    const eligibleRes = await fetch(
      `${baseUrl}/api/companies/me/recommendations/eligible-students`,
      { headers: { Cookie: repACookie } }
    );
    assert.equal(eligibleRes.status, 200);
    const eligibleBody = (await eligibleRes.json()) as {
      data: Array<{ placementId: string; studentName: string }>;
    };
    assert.equal(eligibleBody.data.length, 1);
    assert.equal(eligibleBody.data[0]?.placementId, placementACompletedId);

    // Cross-company read blocked with 403 Forbidden
    const crossCompanyRes = await fetch(
      `${baseUrl}/api/companies/me/recommendations/${placementBCompletedId}`,
      { headers: { Cookie: repACookie } }
    );
    assert.equal(crossCompanyRes.status, 403);

    // Cannot issue recommendation letter for non-completed ACTIVE placement
    const nonCompletedRes = await fetch(
      `${baseUrl}/api/companies/me/recommendations/${placementAActiveId}/issue`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          recommendationStatement:
            'Attempting to issue before internship completion should be rejected.',
        }),
      }
    );
    assert.equal(nonCompletedRes.status, 400);

    // Company B does not inherit Company A's template
    const repBTemplateRes = await fetch(
      `${baseUrl}/api/companies/me/recommendations/template`,
      { headers: { Cookie: repBCookie } }
    );
    assert.equal(repBTemplateRes.status, 200);
    const repBBody = (await repBTemplateRes.json()) as {
      data: { hasTemplateFile: boolean; hasLogoFile: boolean };
    };
    assert.equal(repBBody.data.hasTemplateFile, false);
    assert.equal(repBBody.data.hasLogoFile, false);
  });

  it('auto-populates student workspace, issues recommendation letter, generates PDF, and notifies student', async () => {
    const workspaceRes = await fetch(
      `${baseUrl}/api/companies/me/recommendations/${placementACompletedId}`,
      { headers: { Cookie: repACookie } }
    );
    assert.equal(workspaceRes.status, 200);
    const workspaceBody = (await workspaceRes.json()) as {
      data: {
        placement: { isEligible: boolean };
        autoPopulated: {
          companyName: string;
          studentName: string;
          studentIdentifier: string;
          internshipDetails: string;
        };
      };
    };
    assert.equal(workspaceBody.data.placement.isEligible, true);
    assert.equal(workspaceBody.data.autoPopulated.companyName, COMP_A_NAME);
    assert.ok(workspaceBody.data.autoPopulated.studentName.includes('Mekonnen'));
    assert.equal(
      workspaceBody.data.autoPopulated.studentIdentifier,
      STUDENT_1_ID
    );

    const issueRes = await fetch(
      `${baseUrl}/api/companies/me/recommendations/${placementACompletedId}/issue`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          internshipDetails: workspaceBody.data.autoPopulated.internshipDetails,
          performanceSummary:
            'Delivered all backend API milestones ahead of schedule with clean automated tests.',
          recommendationStatement:
            'Mekonnen Girma demonstrated exceptional backend software engineering skills and ownership throughout his internship.',
          signerName: 'Samuel Abera',
          signerTitle: 'Engineering Director',
        }),
      }
    );
    assert.equal(issueRes.status, 201);
    const issueBody = (await issueRes.json()) as {
      success: boolean;
      data: { id: string; placementId: string; companyName: string };
    };
    assert.equal(issueBody.success, true);
    assert.equal(issueBody.data.placementId, placementACompletedId);
    issuedLetterId = issueBody.data.id;

    // Company download returns valid PDF binary
    const repDownloadRes = await fetch(
      `${baseUrl}/api/companies/me/recommendations/${placementACompletedId}/download`,
      { headers: { Cookie: repACookie } }
    );
    assert.equal(repDownloadRes.status, 200);
    assert.equal(
      repDownloadRes.headers.get('content-type'),
      'application/pdf'
    );
    const pdfBuffer = Buffer.from(await repDownloadRes.arrayBuffer());
    assert.ok(pdfBuffer.subarray(0, 8).toString('utf8').startsWith('%PDF-1.4'));

    // Placement list reflects hasRecommendationLetter
    const listRes = await fetch(`${baseUrl}/api/companies/me/placements`, {
      headers: { Cookie: repACookie },
    });
    assert.equal(listRes.status, 200);
    const listBody = (await listRes.json()) as {
      data: Array<{ id: string; hasRecommendationLetter: boolean }>;
    };
    const completedRow = listBody.data.find(
      (p) => p.id === placementACompletedId
    );
    const activeRow = listBody.data.find((p) => p.id === placementAActiveId);
    assert.equal(completedRow?.hasRecommendationLetter, true);
    assert.equal(activeRow?.hasRecommendationLetter, false);

    // Student notification was emitted
    const notifications = await prisma.notification.findMany({
      where: {
        recipientId: student1UserId,
        entityType: 'RECOMMENDATION_LETTER',
        entityId: issuedLetterId,
      },
    });
    assert.equal(notifications.length, 1);
  });

  it('supports updating and re-issuing a recommendation letter while blocking cross-company downloads', async () => {
    const reissueRes = await fetch(
      `${baseUrl}/api/companies/me/recommendations/${placementACompletedId}/issue`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          internshipDetails:
            'Updated internship details covering backend distributed systems.',
          performanceSummary: 'Maintained top performance metrics.',
          recommendationStatement:
            'Updated endorsement confirming Mekonnen Girma completed his internship with distinction.',
          signerName: 'Samuel Abera',
          signerTitle: 'VP Engineering',
        }),
      }
    );
    assert.equal(reissueRes.status, 201);
    const reissueBody = (await reissueRes.json()) as {
      data: { id: string; signerTitle: string };
    };
    assert.equal(reissueBody.data.id, issuedLetterId);
    assert.equal(reissueBody.data.signerTitle, 'VP Engineering');

    // Cross-company PDF download is blocked
    const crossDownloadRes = await fetch(
      `${baseUrl}/api/companies/me/recommendations/${placementACompletedId}/download`,
      { headers: { Cookie: repBCookie } }
    );
    assert.equal(crossDownloadRes.status, 404);
  });

  it('allows removing uploaded template background, logo, and signature assets safely', async () => {
    for (const assetKind of ['template', 'logo', 'signature'] as const) {
      const delRes = await fetch(
        `${baseUrl}/api/companies/me/recommendations/assets/${assetKind}`,
        {
          method: 'DELETE',
          headers: { Cookie: repACookie },
        }
      );
      assert.equal(delRes.status, 200);
    }

    const tmplRes = await fetch(
      `${baseUrl}/api/companies/me/recommendations/template`,
      { headers: { Cookie: repACookie } }
    );
    assert.equal(tmplRes.status, 200);
    const tmplBody = (await tmplRes.json()) as {
      data: {
        hasTemplateFile: boolean;
        templateAssetUrl: string | null;
        hasLogoFile: boolean;
        logoAssetUrl: string | null;
        hasSignatureFile: boolean;
        signatureAssetUrl: string | null;
      };
    };
    assert.equal(tmplBody.data.hasTemplateFile, false);
    assert.equal(tmplBody.data.templateAssetUrl, null);
    assert.equal(tmplBody.data.hasLogoFile, false);
    assert.equal(tmplBody.data.logoAssetUrl, null);
    assert.equal(tmplBody.data.hasSignatureFile, false);
    assert.equal(tmplBody.data.signatureAssetUrl, null);

    // Re-issuing after removing assets produces a clean PDF without them
    const reissueWithoutAssetsRes = await fetch(
      `${baseUrl}/api/companies/me/recommendations/${placementACompletedId}/issue`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          internshipDetails: 'Internship completed cleanly.',
          performanceSummary: 'Strong engineering performance.',
          recommendationStatement:
            'Recommended without custom background, logo, or signature.',
        }),
      }
    );
    assert.equal(reissueWithoutAssetsRes.status, 201);
    const reissueBody = (await reissueWithoutAssetsRes.json()) as {
      data: {
        hasTemplateFile: boolean;
        hasLogoFile: boolean;
        hasSignatureFile: boolean;
      };
    };
    assert.equal(reissueBody.data.hasTemplateFile, false);
    assert.equal(reissueBody.data.hasLogoFile, false);
    assert.equal(reissueBody.data.hasSignatureFile, false);
  });

  it('automatically resolves {{...}} placeholders from student, company, and internship records', async () => {
    const placeholderTemplate =
      'We are pleased to recommend {{student.full_name}}, who successfully completed an internship program at {{company.name}} from {{internship.start_date}} to {{internship.end_date}}.';

    const saveTmplRes = await fetch(
      `${baseUrl}/api/companies/me/recommendations/template`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          defaultRecommendation: placeholderTemplate,
        }),
      }
    );
    assert.equal(saveTmplRes.status, 200);

    // 1) Workspace autoPopulated fills placeholders automatically
    const wsRes = await fetch(
      `${baseUrl}/api/companies/me/recommendations/${placementACompletedId}`,
      { headers: { Cookie: repACookie } }
    );
    assert.equal(wsRes.status, 200);
    const wsBody = (await wsRes.json()) as {
      data: {
        autoPopulated: { recommendationStatement: string; studentName: string };
      };
    };
    assert.ok(
      wsBody.data.autoPopulated.recommendationStatement.includes(
        wsBody.data.autoPopulated.studentName
      )
    );
    assert.ok(
      wsBody.data.autoPopulated.recommendationStatement.includes(COMP_A_NAME)
    );
    assert.ok(
      wsBody.data.autoPopulated.recommendationStatement.includes(
        'February 1, 2026'
      )
    );
    assert.ok(
      wsBody.data.autoPopulated.recommendationStatement.includes('June 30, 2026')
    );
    assert.equal(
      wsBody.data.autoPopulated.recommendationStatement.includes('{{'),
      false
    );

    // 2) Submitting placeholders directly in /issue also resolves them into stored letter
    const issueWithPlaceholdersRes = await fetch(
      `${baseUrl}/api/companies/me/recommendations/${placementACompletedId}/issue`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          recommendationStatement: placeholderTemplate,
        }),
      }
    );
    assert.equal(issueWithPlaceholdersRes.status, 201);
    const issuedBody = (await issueWithPlaceholdersRes.json()) as {
      data: { recommendationStatement: string };
    };
    assert.ok(
      issuedBody.data.recommendationStatement.includes('Mekonnen')
    );
    assert.ok(
      issuedBody.data.recommendationStatement.includes(COMP_A_NAME)
    );
    assert.ok(
      issuedBody.data.recommendationStatement.includes('February 1, 2026')
    );
    assert.ok(
      issuedBody.data.recommendationStatement.includes('June 30, 2026')
    );
    assert.equal(
      issuedBody.data.recommendationStatement.includes('{{'),
      false
    );
  });
});
