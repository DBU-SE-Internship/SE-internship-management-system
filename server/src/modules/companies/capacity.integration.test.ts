import 'dotenv/config';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import app from '../../app';
import { prisma } from '../../config/prisma';
import {
  clearDispatchedCapacityNotifications,
  getDispatchedCapacityNotifications,
  registerCapacityNotificationHandler,
} from './capacity.notifications';

let server: Server;
let baseUrl = '';
let dhCookie = '';
let repACookie = '';
let repBCookie = '';
let studentCookie = '';
let previousApplicationCycle: {
  isOpen: boolean;
  eligibleBatches: string[];
} | null = null;

const COMP_A_NAME = 'Capacity Test Alpha PLC';
const COMP_A_TIN = 'CAP-TIN-ALPHA-361';
const REP_A_EMAIL = 'rep.alpha@captest361.et';

const COMP_B_NAME = 'Capacity Test Beta PLC';
const COMP_B_TIN = 'CAP-TIN-BETA-361';
const REP_B_EMAIL = 'rep.beta@captest361.et';

const STUDENT_EMAIL = 'student.captest@dbu.edu.et';
const STUDENT_ID = 'DBU9900369';

let compAId = '';
let compBId = '';
let draftCapacityId = '';
let secondDraftId = '';
let legacyReviewCapacityId = '';

function extractSessionCookie(setCookieHeaders: string[]): string {
  const tokenCookie = setCookieHeaders.find((c) =>
    c.startsWith('better-auth.session_token=')
  );
  assert.ok(tokenCookie, 'Expected better-auth.session_token in Set-Cookie');
  return tokenCookie.split(';')[0];
}

async function cleanup(): Promise<void> {
  clearDispatchedCapacityNotifications();
  await prisma.company.deleteMany({
    where: { name: { in: [COMP_A_NAME, COMP_B_NAME] } },
  });
  await prisma.user.deleteMany({
    where: { email: { in: [REP_A_EMAIL, REP_B_EMAIL, STUDENT_EMAIL] } },
  });
}

async function provisionActivateAndComplete(
  companyName: string,
  tinNumber: string,
  repEmail: string,
  verifyNow: boolean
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
      repFirstName: 'Test',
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
      newPassword: 'StrongPassword123',
      confirmPassword: 'StrongPassword123',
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
      website: 'https://captest.et',
      contactEmail: repEmail,
      contactPhone: '+251911223344',
    }),
  });
  assert.equal(compRes.status, 200);

  if (verifyNow) {
    const verifyRes = await fetch(
      `${baseUrl}/api/companies/${companyId}/partnership`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
        body: JSON.stringify({
          partnershipStatus: 'ACTIVE',
          verificationStatus: 'VERIFIED',
        }),
      }
    );
    assert.equal(verifyRes.status, 200);
  }

  return { companyId, repCookie };
}

describe('Company Capacity Announcements (#361 – #365)', () => {
  before(async () => {
    previousApplicationCycle =
      await prisma.internshipApplicationCycleSetting.findUnique({
        where: { id: 'global' },
        select: { isOpen: true, eligibleBatches: true },
      });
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

    const dhLogin = await fetch(`${baseUrl}/api/portal-auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: process.env.SEED_DH_EMAIL || 'head.se@dbu.edu.et',
        password: process.env.SEED_DH_PASSWORD || 'Admin@12345',
      }),
    });
    assert.equal(dhLogin.status, 200);
    dhCookie = extractSessionCookie(dhLogin.headers.getSetCookie());

    const alpha = await provisionActivateAndComplete(
      COMP_A_NAME,
      COMP_A_TIN,
      REP_A_EMAIL,
      false
    );
    compAId = alpha.companyId;
    repACookie = alpha.repCookie;

    const beta = await provisionActivateAndComplete(
      COMP_B_NAME,
      COMP_B_TIN,
      REP_B_EMAIL,
      true
    );
    compBId = beta.companyId;
    repBCookie = beta.repCookie;

    // Provision & activate a Student user for #369 student-facing integration tests
    const studRegRes = await fetch(`${baseUrl}/api/users/students`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
      body: JSON.stringify({
        studentId: STUDENT_ID,
        firstName: 'Capacity',
        middleName: 'Test',
        lastName: 'Student',
        gender: 'MALE',
        email: STUDENT_EMAIL,
        department: 'SE',
        program: 'REGULAR',
        batch: '2023',
        enrollmentStatus: 'ACTIVE',
        cgpa: 3.5,
      }),
    });
    assert.equal(studRegRes.status, 201);
    await prisma.internshipApplicationCycleSetting.upsert({
      where: { id: 'global' },
      create: {
        id: 'global',
        isOpen: true,
        eligibleBatches: ['2023'],
      },
      update: {
        isOpen: true,
        eligibleBatches: ['2023'],
      },
    });

    const studLoginRes = await fetch(`${baseUrl}/api/portal-auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: STUDENT_EMAIL,
        password: 'Student@1234',
      }),
    });
    assert.equal(studLoginRes.status, 200);
    studentCookie = extractSessionCookie(studLoginRes.headers.getSetCookie());
  });

  after(async () => {
    await cleanup();
    if (previousApplicationCycle) {
      await prisma.internshipApplicationCycleSetting.upsert({
        where: { id: 'global' },
        create: { id: 'global', ...previousApplicationCycle },
        update: previousApplicationCycle,
      });
    } else {
      await prisma.internshipApplicationCycleSetting.deleteMany({
        where: { id: 'global' },
      });
    }
    await prisma.$disconnect();
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('blocks companies with suspended partnership from creating or listing capacity announcements (#355, #361)', async () => {
    const suspendRes = await fetch(`${baseUrl}/api/companies/${compAId}/partnership`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
      body: JSON.stringify({
        partnershipStatus: 'SUSPENDED',
      }),
    });
    assert.equal(suspendRes.status, 200);

    const createRes = await fetch(`${baseUrl}/api/companies/me/capacities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: repACookie },
      body: JSON.stringify({
        academicYear: '2026',
        semester: 'FIRST',
        totalCapacity: 5,
      }),
    });
    assert.equal(createRes.status, 403);

    const listRes = await fetch(`${baseUrl}/api/companies/me/capacities`, {
      headers: { Cookie: repACookie },
    });
    assert.equal(listRes.status, 403);

    // Restore Company A to ACTIVE for subsequent tests
    const restoreRes = await fetch(`${baseUrl}/api/companies/${compAId}/partnership`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
      body: JSON.stringify({
        partnershipStatus: 'ACTIVE',
      }),
    });
    assert.equal(restoreRes.status, 200);
  });

  it('publishes full internship opportunities as approved for Company Representatives', async () => {
    const createRes = await fetch(
      `${baseUrl}/api/companies/${compAId}/opportunities`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          title: 'Pre-approved Software Internship',
          description: 'Software engineering internship placement.',
          internshipType: 'ACADEMIC',
          availablePositions: ['Software Engineer'],
          academicYear: '2030',
          capacity: 4,
          maleCapacity: 2,
          femaleCapacity: 2,
          minimumGpa: 3,
          requiredSkills: ['TypeScript'],
          applicationDeadline: '2099-12-31',
          duration: '12 weeks',
          location: 'Addis Ababa',
          action: 'PUBLISH',
        }),
      }
    );
    const body = (await createRes.json()) as {
      success: boolean;
      data: { id: string; status: string };
    };

    assert.equal(createRes.status, 201);
    assert.equal(body.data.status, 'APPROVED');
    const saved = await prisma.companyCapacity.findUniqueOrThrow({
      where: { id: body.data.id },
      select: { approvedById: true, publishedById: true },
    });
    assert.equal(saved.approvedById, null);
    assert.ok(saved.publishedById);
  });

  it('validates input and creates DRAFT or immediately APPROVED capacity announcements (#361)', async () => {
    const invalidCapacityRes = await fetch(`${baseUrl}/api/companies/me/capacities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: repACookie },
      body: JSON.stringify({
        academicYear: '2026',
        semester: 'FIRST',
        totalCapacity: 0,
      }),
    });
    assert.equal(invalidCapacityRes.status, 422);

    const invalidYearRes = await fetch(`${baseUrl}/api/companies/me/capacities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: repACookie },
      body: JSON.stringify({
        academicYear: '2026/27',
        semester: 'FIRST',
        totalCapacity: 5,
      }),
    });
    assert.equal(invalidYearRes.status, 422);

    const createRes = await fetch(`${baseUrl}/api/companies/me/capacities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: repACookie },
      body: JSON.stringify({
        academicYear: '2026',
        semester: 'FIRST',
        totalCapacity: 6,
      }),
    });
    const body = (await createRes.json()) as {
      success: boolean;
      data: {
        id: string;
        companyId: string;
        status: string;
        totalCapacity: number;
        remainingSlots: number;
        histories: Array<{ action: string }>;
      };
    };

    assert.equal(createRes.status, 201);
    assert.equal(body.success, true);
    assert.equal(body.data.companyId, compAId);
    assert.equal(body.data.status, 'DRAFT');
    assert.equal(body.data.totalCapacity, 6);
    assert.equal(body.data.remainingSlots, 6);
    assert.equal(body.data.histories[0].action, 'CREATED');
    draftCapacityId = body.data.id;

    // Duplicate period should fail with 409 CONFLICT
    const dupRes = await fetch(`${baseUrl}/api/companies/me/capacities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: repACookie },
      body: JSON.stringify({
        academicYear: '2026',
        semester: 'FIRST',
        totalCapacity: 4,
      }),
    });
    assert.equal(dupRes.status, 409);

    const publishRes = await fetch(`${baseUrl}/api/companies/me/capacities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: repACookie },
      body: JSON.stringify({
        academicYear: '2029',
        semester: 'FIRST',
        totalCapacity: 4,
        status: 'APPROVED',
      }),
    });
    const publishBody = (await publishRes.json()) as {
      data: {
        id: string;
        status: string;
        submittedAt: string | null;
        histories: Array<{ action: string; toStatus: string }>;
      };
    };
    assert.equal(publishRes.status, 201);
    assert.equal(publishBody.data.status, 'APPROVED');
    assert.equal(publishBody.data.submittedAt, null);
    assert.deepEqual(
      publishBody.data.histories.map(({ action, toStatus }) => ({
        action,
        toStatus,
      })),
      [{ action: 'CREATED', toStatus: 'APPROVED' }]
    );

    const publishedRecord = await prisma.companyCapacity.findUniqueOrThrow({
      where: { id: publishBody.data.id },
      select: { approvedById: true, publishedById: true, approvedAt: true },
    });
    assert.equal(publishedRecord.approvedById, null);
    assert.ok(publishedRecord.publishedById);
    assert.ok(publishedRecord.approvedAt);
  });

  it('updates and deletes own DRAFT announcements, and blocks cross-company access (#362, #363)', async () => {
    const updateRes = await fetch(
      `${baseUrl}/api/companies/me/capacities/${draftCapacityId}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({ totalCapacity: 8 }),
      }
    );
    const updateBody = (await updateRes.json()) as {
      data: {
        totalCapacity: number;
        remainingSlots: number;
        histories: Array<{ action: string }>;
      };
    };
    assert.equal(updateRes.status, 200);
    assert.equal(updateBody.data.totalCapacity, 8);
    assert.equal(updateBody.data.remainingSlots, 8);
    assert.ok(updateBody.data.histories.some((h) => h.action === 'DRAFT_UPDATED'));

    // Cross-company read/update/delete must return 403 FORBIDDEN
    const crossGet = await fetch(
      `${baseUrl}/api/companies/me/capacities/${draftCapacityId}`,
      { headers: { Cookie: repBCookie } }
    );
    assert.equal(crossGet.status, 403);

    const crossPatch = await fetch(
      `${baseUrl}/api/companies/me/capacities/${draftCapacityId}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: repBCookie },
        body: JSON.stringify({ totalCapacity: 99 }),
      }
    );
    assert.equal(crossPatch.status, 403);

    // Create a second draft (SECOND semester) and delete it
    const secondRes = await fetch(`${baseUrl}/api/companies/me/capacities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: repACookie },
      body: JSON.stringify({
        academicYear: '2026',
        semester: 'SECOND',
        totalCapacity: 3,
      }),
    });
    assert.equal(secondRes.status, 201);
    secondDraftId = ((await secondRes.json()) as { data: { id: string } }).data.id;

    const deleteRes = await fetch(
      `${baseUrl}/api/companies/me/capacities/${secondDraftId}`,
      { method: 'DELETE', headers: { Cookie: repACookie } }
    );
    assert.equal(deleteRes.status, 200);
  });

  it('retrieves paginated capacity announcements and single detail (#363)', async () => {
    const listRes = await fetch(
      `${baseUrl}/api/companies/me/capacities?page=1&limit=10&status=DRAFT`,
      { headers: { Cookie: repACookie } }
    );
    const listBody = (await listRes.json()) as {
      success: boolean;
      data: Array<{ id: string; status: string }>;
      pagination: { totalItems: number };
    };
    assert.equal(listRes.status, 200);
    assert.equal(listBody.success, true);
    assert.equal(listBody.pagination.totalItems, 1);
    assert.equal(listBody.data[0].id, draftCapacityId);

    const detailRes = await fetch(
      `${baseUrl}/api/companies/me/capacities/${draftCapacityId}`,
      { headers: { Cookie: repACookie } }
    );
    assert.equal(detailRes.status, 200);
  });

  it('publishes a DRAFT announcement as approved and returns full status history (#364, #365)', async () => {
    const submitRes = await fetch(
      `${baseUrl}/api/companies/me/capacities/${draftCapacityId}/submit`,
      { method: 'POST', headers: { Cookie: repACookie } }
    );
    const submitBody = (await submitRes.json()) as {
      success: boolean;
      data: {
        status: string;
        submittedAt: string | null;
        histories: Array<{ action: string; fromStatus: string | null; toStatus: string }>;
      };
    };
    assert.equal(submitRes.status, 200);
    assert.equal(submitBody.data.status, 'APPROVED');
    assert.equal(submitBody.data.submittedAt, null);

    // Capacity edits and deleting published announcements remain blocked.
    const editSubmitted = await fetch(
      `${baseUrl}/api/companies/me/capacities/${draftCapacityId}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({ totalCapacity: 10 }),
      }
    );
    assert.equal(editSubmitted.status, 403);

    const deleteSubmitted = await fetch(
      `${baseUrl}/api/companies/me/capacities/${draftCapacityId}`,
      { method: 'DELETE', headers: { Cookie: repACookie } }
    );
    assert.equal(deleteSubmitted.status, 403);

    const publishAgain = await fetch(
      `${baseUrl}/api/companies/me/capacities/${draftCapacityId}/submit`,
      { method: 'POST', headers: { Cookie: repACookie } }
    );
    assert.equal(publishAgain.status, 400);

    // #365 Status & History Retrieval
    const historyRes = await fetch(
      `${baseUrl}/api/companies/me/capacities/${draftCapacityId}/history`,
      { headers: { Cookie: repACookie } }
    );
    const historyBody = (await historyRes.json()) as {
      success: boolean;
      data: {
        capacityId: string;
        companyId: string;
        currentStatus: string;
        histories: Array<{ action: string; actorName: string | null }>;
      };
    };
    assert.equal(historyRes.status, 200);
    assert.equal(historyBody.data.capacityId, draftCapacityId);
    assert.equal(historyBody.data.companyId, compAId);
    assert.equal(historyBody.data.currentStatus, 'APPROVED');
    assert.deepEqual(
      historyBody.data.histories.map((h) => h.action),
      ['CREATED', 'DRAFT_UPDATED', 'APPROVED']
    );
    assert.ok(historyBody.data.histories[0].actorName);

    // Sanity check compBId isolation
    assert.notEqual(compAId, compBId);
  });

  it('makes published capacities visible in student-facing endpoints (#369)', async () => {
    const res = await fetch(`${baseUrl}/api/companies/approved-capacities`, {
      headers: { Cookie: studentCookie },
    });
    const body = (await res.json()) as {
      success: boolean;
      data: Array<{ id: string }>;
    };
    assert.equal(res.status, 200);
    assert.equal(
      body.data.some((item) => item.id === draftCapacityId),
      true,
      'APPROVED capacity must appear to students'
    );
  });

  it('keeps Department Head review available for legacy submitted capacities (#366, #368)', async () => {
    const companyRep = await prisma.user.findFirst({
      where: { companyId: compAId, role: 'COMPANY_REP' },
      select: { id: true },
    });
    assert.ok(companyRep);
    const legacyCapacity = await prisma.companyCapacity.create({
      data: {
        companyId: compAId,
        title: 'Legacy Submitted Capacity',
        academicYear: '2027',
        semester: 'SECOND',
        totalSlots: 4,
        remainingSlots: 4,
        status: 'SUBMITTED',
        createdById: companyRep.id,
        submittedAt: new Date(),
      },
    });
    legacyReviewCapacityId = legacyCapacity.id;
    await prisma.companyCapacityHistory.create({
      data: {
        capacityId: legacyReviewCapacityId,
        actorId: companyRep.id,
        action: 'CREATED',
        fromStatus: null,
        toStatus: 'SUBMITTED',
        totalCapacitySnapshot: 4,
        feedback: 'Legacy capacity awaiting Department Head review.',
      },
    });

    // Rep cannot approve or request revisions on their own announcement
    const repReviewAttempt = await fetch(
      `${baseUrl}/api/companies/capacities/${legacyReviewCapacityId}/review`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({ decision: 'APPROVED' }),
      }
    );
    assert.equal(repReviewAttempt.status, 403);

    // New Company Rep publications do not enter the review queue; legacy
    // SUBMITTED announcements remain reviewable.
    const pendingRes = await fetch(
      `${baseUrl}/api/companies/capacities/pending?companyId=${compAId}`,
      { headers: { Cookie: dhCookie } }
    );
    const pendingBody = (await pendingRes.json()) as {
      success: boolean;
      data: Array<{ id: string; status: string; company: { name: string } }>;
    };
    assert.equal(pendingRes.status, 200);
    assert.ok(pendingBody.data.some((c) => c.id === legacyReviewCapacityId));
    assert.ok(!pendingBody.data.some((c) => c.id === draftCapacityId));

    // Requesting revision without feedback must fail with 422
    const missingFeedbackRes = await fetch(
      `${baseUrl}/api/companies/capacities/${legacyReviewCapacityId}/review`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
        body: JSON.stringify({ decision: 'REVISION_REQUESTED' }),
      }
    );
    assert.equal(missingFeedbackRes.status, 422);

    const observedEvents: string[] = [];
    const unsubscribe = registerCapacityNotificationHandler((evt) => {
      observedEvents.push(evt.type);
    });

    try {
      const revisionRes = await fetch(
        `${baseUrl}/api/companies/capacities/${legacyReviewCapacityId}/review`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
          body: JSON.stringify({
            decision: 'REVISION_REQUESTED',
            reviewFeedback: 'Please adjust capacity from 8 to 5 based on supervision ratio.',
          }),
        }
      );
      const revisionBody = (await revisionRes.json()) as {
        data: { status: string; reviewFeedback: string | null };
      };
      assert.equal(revisionRes.status, 200);
      assert.equal(revisionBody.data.status, 'REVISION_REQUESTED');
      assert.equal(
        revisionBody.data.reviewFeedback,
        'Please adjust capacity from 8 to 5 based on supervision ratio.'
      );
      assert.ok(observedEvents.includes('CAPACITY_REVISION_REQUESTED'));
    } finally {
      unsubscribe();
    }
  });

  it('allows editing and republishing a legacy REVISION_REQUESTED announcement (#367, #368)', async () => {
    // Deleting a REVISION_REQUESTED announcement is still forbidden
    const deleteRevision = await fetch(
      `${baseUrl}/api/companies/me/capacities/${legacyReviewCapacityId}`,
      { method: 'DELETE', headers: { Cookie: repACookie } }
    );
    assert.equal(deleteRevision.status, 403);

    // Edit capacity while in REVISION_REQUESTED
    const editRes = await fetch(
      `${baseUrl}/api/companies/me/capacities/${legacyReviewCapacityId}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({ totalCapacity: 5 }),
      }
    );
    const editBody = (await editRes.json()) as {
      data: { totalCapacity: number; status: string; reviewFeedback: string | null };
    };
    assert.equal(editRes.status, 200);
    assert.equal(editBody.data.totalCapacity, 5);
    assert.equal(editBody.data.status, 'REVISION_REQUESTED');
    assert.ok(editBody.data.reviewFeedback);

    // Republish directly because the partnership is already approved.
    const resubmitRes = await fetch(
      `${baseUrl}/api/companies/me/capacities/${legacyReviewCapacityId}/resubmit`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({ note: 'Adjusted capacity to 5 slots as requested.' }),
      }
    );
    const resubmitBody = (await resubmitRes.json()) as {
      data: {
        status: string;
        histories: Array<{ action: string; feedback: string | null }>;
      };
    };
    assert.equal(resubmitRes.status, 200);
    assert.equal(resubmitBody.data.status, 'APPROVED');
    assert.deepEqual(
      resubmitBody.data.histories.map((h) => h.action),
      [
        'CREATED',
        'REVISION_REQUESTED',
        'DRAFT_UPDATED',
        'APPROVED',
      ]
    );
    assert.ok(
      !getDispatchedCapacityNotifications().some(
        (evt) =>
          evt.type === 'CAPACITY_RESUBMITTED' &&
          evt.capacityId === legacyReviewCapacityId
      )
    );
  });

  it('keeps approved capacity slots locked while exposing the opportunity to Students (#369)', async () => {
    // Slot totals cannot be edited on an approved opportunity, but criteria can.
    const editApproved = await fetch(
      `${baseUrl}/api/companies/me/capacities/${draftCapacityId}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({ totalCapacity: 20 }),
      }
    );
    assert.equal(editApproved.status, 403);

    // Student can now view the approved capacity opportunity
    const studentRes = await fetch(
      `${baseUrl}/api/companies/approved-capacities?academicYear=2026&semester=FIRST`,
      { headers: { Cookie: studentCookie } }
    );
    const studentBody = (await studentRes.json()) as {
      success: boolean;
      data: Array<{
        id: string;
        totalCapacity: number;
        remainingSlots: number;
        company: { id: string; name: string };
      }>;
    };
    assert.equal(studentRes.status, 200);
    assert.equal(studentBody.success, true);
    const match = studentBody.data.find((item) => item.id === draftCapacityId);
    assert.ok(match, 'APPROVED capacity must be visible to students');
    assert.equal(match.totalCapacity, 8);
    assert.equal(match.remainingSlots, 8);
    assert.equal(match.company.id, compAId);

    // Company Rep is blocked from student-only INSIDER endpoint
    const repOnStudentEndpoint = await fetch(
      `${baseUrl}/api/companies/approved-capacities`,
      { headers: { Cookie: repACookie } }
    );
    assert.equal(repOnStudentEndpoint.status, 403);
  });
});
