import 'dotenv/config';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import app from '../../app';
import { prisma } from '../../config/prisma';
import { recordFinalizedCompanyPlacements } from './placements.service';

let server: Server;
let baseUrl = '';
let dhUserId = '';
let dhCookie = '';
let repACookie = '';
let repBCookie = '';
let studentCookie = '';

const COMP_A_NAME = 'Placements Test Alpha PLC';
const COMP_A_TIN = 'PLC-TIN-ALPHA-403';
const REP_A_EMAIL = 'rep.alpha@placements403.et';

const COMP_B_NAME = 'Placements Test Beta PLC';
const COMP_B_TIN = 'PLC-TIN-BETA-403';
const REP_B_EMAIL = 'rep.beta@placements403.et';

const STUDENT_1_EMAIL = 'student1.placements403@dbu.edu.et';
const STUDENT_1_ID = 'DBU9901403';
const STUDENT_2_EMAIL = 'student2.placements403@dbu.edu.et';
const STUDENT_2_ID = 'DBU9902403';

let compAId = '';
let compBId = '';
let student1UserId = '';
let student2UserId = '';
let placementAId = '';
let placementBId = '';
let notificationAId = '';
let notificationBId = '';

function extractSessionCookie(setCookieHeaders: string[]): string {
  const tokenCookie = setCookieHeaders.find((c) =>
    c.startsWith('better-auth.session_token=')
  );
  assert.ok(tokenCookie, 'Expected better-auth.session_token in Set-Cookie');
  return tokenCookie.split(';')[0];
}

async function cleanup(): Promise<void> {
  const placements = await prisma.placement.findMany({
    where: {
      company: { name: { in: [COMP_A_NAME, COMP_B_NAME] } },
    },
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

  await prisma.internshipApplication.deleteMany({
    where: {
      student: {
        email: { in: [STUDENT_1_EMAIL, STUDENT_2_EMAIL] },
      },
    },
  });

  await prisma.company.deleteMany({
    where: {
      name: { in: [COMP_A_NAME, COMP_B_NAME] },
    },
  });

  await prisma.user.deleteMany({
    where: {
      email: {
        in: [REP_A_EMAIL, REP_B_EMAIL, STUDENT_1_EMAIL, STUDENT_2_EMAIL],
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
      repFirstName: 'Placement',
      repLastName: 'Rep',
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
      website: 'https://placements403.et',
      contactEmail: repEmail,
      contactPhone: '+251911223377',
    }),
  });
  assert.equal(compRes.status, 200);

  return { companyId, repCookie };
}

async function provisionStudent(
  studentId: string,
  firstName: string,
  lastName: string,
  email: string
): Promise<string> {
  const res = await fetch(`${baseUrl}/api/users/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
    body: JSON.stringify({
      studentId,
      firstName,
      middleName: 'Test',
      lastName,
      gender: 'FEMALE',
      email,
      department: 'SE',
      program: 'REGULAR',
      batch: '2023',
      enrollmentStatus: 'ACTIVE',
      cgpa: 3.85,
    }),
  });
  assert.equal(res.status, 201);
  const studentUser = await prisma.user.findUniqueOrThrow({
    where: { email },
    select: { id: true },
  });
  return studentUser.id;
}

describe('Company Rep Student Placement & Assignment Management (#391–#403)', () => {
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

    student1UserId = await provisionStudent(
      STUDENT_1_ID,
      'Abebech',
      'Bekele',
      STUDENT_1_EMAIL
    );
    student2UserId = await provisionStudent(
      STUDENT_2_ID,
      'Dawit',
      'Tadesse',
      STUDENT_2_EMAIL
    );

    const studLoginRes = await fetch(`${baseUrl}/api/portal-auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: STUDENT_1_EMAIL,
        password: 'Student@1234',
      }),
    });
    assert.equal(studLoginRes.status, 200);
    studentCookie = extractSessionCookie(studLoginRes.headers.getSetCookie());

    // Create APPROVED capacity + application for Company A & Company B
    const capA = await prisma.companyCapacity.create({
      data: {
        companyId: compAId,
        title: 'Backend Engineering Interns',
        specialization: 'Distributed Systems',
        academicYear: '2026/27',
        semester: 'FIRST',
        totalSlots: 5,
        remainingSlots: 4,
        status: 'APPROVED',
        createdById: dhUserId,
        selectionCriteria: {
          create: { workModality: 'HYBRID' },
        },
      },
    });

    const capB = await prisma.companyCapacity.create({
      data: {
        companyId: compBId,
        title: 'Mobile Engineering Interns',
        specialization: 'Mobile Apps',
        academicYear: '2026/27',
        semester: 'FIRST',
        totalSlots: 3,
        remainingSlots: 2,
        status: 'APPROVED',
        createdById: dhUserId,
      },
    });

    const appA = await prisma.internshipApplication.create({
      data: {
        studentId: student1UserId,
        capacityId: capA.id,
        priority: 1,
        preferredPosition: 'Full-Stack Engineering',
        status: 'APPROVED',
      },
    });

    const appB = await prisma.internshipApplication.create({
      data: {
        studentId: student2UserId,
        capacityId: capB.id,
        priority: 1,
        preferredPosition: 'Android Engineering',
        status: 'APPROVED',
      },
    });

    const placementA = await prisma.placement.create({
      data: {
        studentId: student1UserId,
        companyId: compAId,
        applicationId: appA.id,
        academicYear: '2026/27',
        startDate: new Date('2026-10-01T00:00:00.000Z'),
        endDate: new Date('2027-02-01T00:00:00.000Z'),
        status: 'ASSIGNED',
        assignedById: dhUserId,
      },
    });
    placementAId = placementA.id;

    const placementB = await prisma.placement.create({
      data: {
        studentId: student2UserId,
        companyId: compBId,
        applicationId: appB.id,
        academicYear: '2026/27',
        startDate: new Date('2026-10-01T00:00:00.000Z'),
        endDate: new Date('2027-02-01T00:00:00.000Z'),
        status: 'ASSIGNED',
        assignedById: dhUserId,
      },
    });
    placementBId = placementB.id;

    // Trigger post-finalization hook (and call twice to verify duplicate prevention)
    await recordFinalizedCompanyPlacements([placementAId, placementBId], dhUserId);
    await recordFinalizedCompanyPlacements([placementAId], dhUserId);
  });

  after(async () => {
    await cleanup();
    await prisma.$disconnect();
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('rejects unauthenticated and non-company-rep users from /me/placements (#396)', async () => {
    const unauthRes = await fetch(`${baseUrl}/api/companies/me/placements`);
    assert.equal(unauthRes.status, 401);

    const studRes = await fetch(`${baseUrl}/api/companies/me/placements`, {
      headers: { Cookie: studentCookie },
    });
    assert.equal(studRes.status, 403);
  });

  it('lists only finalized students assigned to the representative company and omits sensitive academic data (#392, #396)', async () => {
    const res = await fetch(`${baseUrl}/api/companies/me/placements`, {
      headers: { Cookie: repACookie },
    });
    const body = (await res.json()) as {
      success: boolean;
      data: Array<{
        id: string;
        assignedTechnicalArea: string;
        status: string;
        student: Record<string, unknown>;
      }>;
      pagination: { totalItems: number };
    };

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.pagination.totalItems, 1);
    assert.equal(body.data.length, 1);
    assert.equal(body.data[0].id, placementAId);
    assert.equal(body.data[0].assignedTechnicalArea, 'Full-Stack Engineering');
    assert.equal(body.data[0].student.studentId, STUDENT_1_ID);
    assert.equal('cgpa' in body.data[0].student, false);
    assert.equal('gender' in body.data[0].student, false);

    // Filtering by search finds Student 1, excludes non-matches
    const searchRes = await fetch(
      `${baseUrl}/api/companies/me/placements?search=${encodeURIComponent(STUDENT_1_ID)}`,
      { headers: { Cookie: repACookie } }
    );
    const searchBody = (await searchRes.json()) as { data: Array<{ id: string }> };
    assert.equal(searchRes.status, 200);
    assert.equal(searchBody.data.length, 1);

    // Dynamic academic year filter options & supervisor assignment filter
    const filterOptsRes = await fetch(
      `${baseUrl}/api/companies/me/placements/filter-options`,
      { headers: { Cookie: repACookie } }
    );
    const filterOptsBody = (await filterOptsRes.json()) as {
      data: { academicYears: string[] };
    };
    assert.equal(filterOptsRes.status, 200);
    assert.deepEqual(filterOptsBody.data.academicYears, ['2026/27']);

    const unassignedRes = await fetch(
      `${baseUrl}/api/companies/me/placements?supervisorAssignment=UNASSIGNED`,
      { headers: { Cookie: repACookie } }
    );
    const unassignedBody = (await unassignedRes.json()) as {
      data: Array<{ id: string }>;
    };
    assert.equal(unassignedRes.status, 200);
    assert.equal(unassignedBody.data.length, 1);

    const assignedRes = await fetch(
      `${baseUrl}/api/companies/me/placements?supervisorAssignment=ASSIGNED`,
      { headers: { Cookie: repACookie } }
    );
    const assignedBody = (await assignedRes.json()) as {
      data: Array<{ id: string }>;
    };
    assert.equal(assignedRes.status, 200);
    assert.equal(assignedBody.data.length, 0);
  });

  it('retrieves placement details and history for own student, and blocks cross-company access (#393, #396, #399)', async () => {
    const detailRes = await fetch(
      `${baseUrl}/api/companies/me/placements/${placementAId}`,
      { headers: { Cookie: repACookie } }
    );
    const detailBody = (await detailRes.json()) as {
      success: boolean;
      data: {
        id: string;
        workModality: string | null;
        student: { email: string; studentId: string };
        histories: Array<{ eventType: string; newStatus: string }>;
        letter: { fileName: string; downloadUrl: string };
      };
    };

    assert.equal(detailRes.status, 200);
    assert.equal(detailBody.data.id, placementAId);
    assert.equal(detailBody.data.workModality, 'HYBRID');
    assert.equal(detailBody.data.student.email, STUDENT_1_EMAIL);
    assert.equal(detailBody.data.histories.length, 1);
    assert.equal(detailBody.data.histories[0].eventType, 'PLACEMENT_ASSIGNED');

    // Cross-company isolation
    const forbiddenDetailRes = await fetch(
      `${baseUrl}/api/companies/me/placements/${placementBId}`,
      { headers: { Cookie: repACookie } }
    );
    assert.equal(forbiddenDetailRes.status, 403);

    const historyRes = await fetch(
      `${baseUrl}/api/companies/me/placements/${placementAId}/history`,
      { headers: { Cookie: repACookie } }
    );
    assert.equal(historyRes.status, 200);
  });

  it('retrieves letter metadata and downloads official PDF for assigned student only (#394, #395)', async () => {
    const metaRes = await fetch(
      `${baseUrl}/api/companies/me/placements/${placementAId}/letter`,
      { headers: { Cookie: repACookie } }
    );
    assert.equal(metaRes.status, 200);

    const downloadRes = await fetch(
      `${baseUrl}/api/companies/me/placements/${placementAId}/letter/download`,
      { headers: { Cookie: repACookie } }
    );
    assert.equal(downloadRes.status, 200);
    assert.equal(downloadRes.headers.get('content-type'), 'application/pdf');
    assert.ok(
      downloadRes.headers
        .get('content-disposition')
        ?.includes('attachment; filename="')
    );
    const pdfText = await downloadRes.text();
    assert.ok(pdfText.startsWith('%PDF-1.4'));

    const inlineRes = await fetch(
      `${baseUrl}/api/companies/me/placements/${placementAId}/letter/download?disposition=inline`,
      { headers: { Cookie: repACookie } }
    );
    assert.equal(inlineRes.status, 200);
    assert.ok(
      inlineRes.headers.get('content-disposition')?.includes('inline; filename="')
    );

    const crossDownloadRes = await fetch(
      `${baseUrl}/api/companies/me/placements/${placementBId}/letter/download`,
      { headers: { Cookie: repACookie } }
    );
    assert.equal(crossDownloadRes.status, 403);
  });

  it('returns deduplicated assignment notifications, supports mark-read, and enforces isolation (#397, #398)', async () => {
    const listARes = await fetch(`${baseUrl}/api/companies/me/notifications`, {
      headers: { Cookie: repACookie },
    });
    const listABody = (await listARes.json()) as {
      data: {
        items: Array<{ id: string; placementId: string; isRead: boolean }>;
        unreadCount: number;
      };
    };
    assert.equal(listARes.status, 200);
    assert.equal(listABody.data.items.length, 1);
    assert.equal(listABody.data.unreadCount, 1);
    assert.equal(listABody.data.items[0].placementId, placementAId);
    notificationAId = listABody.data.items[0].id;

    const listBRes = await fetch(`${baseUrl}/api/companies/me/notifications`, {
      headers: { Cookie: repBCookie },
    });
    const listBBody = (await listBRes.json()) as {
      data: { items: Array<{ id: string }> };
    };
    assert.equal(listBRes.status, 200);
    notificationBId = listBBody.data.items[0].id;

    // Cross-company mark read rejected
    const crossReadRes = await fetch(
      `${baseUrl}/api/companies/me/notifications/${notificationBId}/read`,
      { method: 'PATCH', headers: { Cookie: repACookie } }
    );
    assert.equal(crossReadRes.status, 403);

    const readRes = await fetch(
      `${baseUrl}/api/companies/me/notifications/${notificationAId}/read`,
      { method: 'PATCH', headers: { Cookie: repACookie } }
    );
    const readBody = (await readRes.json()) as {
      data: { isRead: boolean };
    };
    assert.equal(readRes.status, 200);
    assert.equal(readBody.data.isRead, true);
  });

  it('enforces read-only placement restrictions and reflects Department Head updates (#399, #403)', async () => {
    const patchRes = await fetch(
      `${baseUrl}/api/companies/me/placements/${placementAId}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({ status: 'COMPLETED' }),
      }
    );
    assert.equal(patchRes.status, 404);

    const deleteRes = await fetch(
      `${baseUrl}/api/companies/me/placements/${placementAId}`,
      {
        method: 'DELETE',
        headers: { Cookie: repACookie },
      }
    );
    assert.equal(deleteRes.status, 404);

    // Reflect authorized Department Head update + preserved history
    await prisma.$transaction([
      prisma.placement.update({
        where: { id: placementAId },
        data: { status: 'ACTIVE' },
      }),
      prisma.placementHistory.create({
        data: {
          placementId: placementAId,
          companyId: compAId,
          actorId: dhUserId,
          eventType: 'STATUS_UPDATED',
          previousStatus: 'ASSIGNED',
          newStatus: 'ACTIVE',
          note: 'Student started internship orientation.',
        },
      }),
    ]);

    const updatedRes = await fetch(
      `${baseUrl}/api/companies/me/placements/${placementAId}`,
      { headers: { Cookie: repACookie } }
    );
    const updatedBody = (await updatedRes.json()) as {
      data: {
        status: string;
        histories: Array<{ eventType: string; newStatus: string }>;
      };
    };
    assert.equal(updatedRes.status, 200);
    assert.equal(updatedBody.data.status, 'ACTIVE');
    assert.equal(updatedBody.data.histories.length, 2);
    assert.equal(updatedBody.data.histories[1].newStatus, 'ACTIVE');
  });
});
