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

const DH_EMAIL = 'test.dc.dh@dbu.edu.et';
const STUDENT_EMAIL = 'test.dc.student@dbu.edu.et';
const STUDENT_MENTOR_EMAIL = 'test.dc.mentor1@dbu.edu.et';
const OTHER_MENTOR_EMAIL = 'test.dc.mentor2@dbu.edu.et';
const UNASSIGNED_MENTOR_EMAIL = 'test.dc.mentor3@dbu.edu.et';
const EXT_EVAL_EMAIL = 'test.dc.external@dbu.edu.et';
const TEST_PASS = 'TestPass@1234';

let dhId = '';
let studentId = '';
let studentMentorId = '';
let otherMentorId = '';
let unassignedMentorId = '';
let extEvaluatorId = '';

let dhCookie = '';
let studentCookie = '';
let unassignedMentorCookie = '';
let extCookie = '';

let createdRoomId = '';
let createdScheduleId = '';
let createdCriterionId = '';
let createdEvaluationId = '';

function extractSessionCookie(setCookieHeaders: string[]): string {
  const tokenCookie = setCookieHeaders.find((c) =>
    c.startsWith('better-auth.session_token=')
  );
  assert.ok(tokenCookie, 'Expected better-auth.session_token in Set-Cookie');
  return tokenCookie.split(';')[0];
}

async function createActiveUser(params: {
  name: string;
  email: string;
  identifier: string;
  role: (typeof ROLES)[keyof typeof ROLES];
}) {
  const res = await auth.api.signUpEmail({
    body: {
      name: params.name,
      email: params.email,
      password: TEST_PASS,
      identifier: params.identifier,
      role: params.role,
      portalType: PORTAL_TYPES.INSIDER,
      status: USER_STATUSES.ACTIVE,
    },
  });
  assert.ok(res?.user, `Failed to create ${params.email}`);
  await prisma.user.update({
    where: { id: res.user.id },
    data: { emailVerified: true, status: USER_STATUSES.ACTIVE },
  });
  return res.user.id;
}

async function loginAs(email: string, password = TEST_PASS): Promise<string> {
  const res = await fetch(`${baseUrl}/api/portal-auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(res.status, 200, `Expected 200 login for ${email}`);
  return extractSessionCookie(res.headers.getSetCookie());
}

async function cleanupTestData() {
  const testEmails = [
    DH_EMAIL,
    STUDENT_EMAIL,
    STUDENT_MENTOR_EMAIL,
    OTHER_MENTOR_EMAIL,
    UNASSIGNED_MENTOR_EMAIL,
    EXT_EVAL_EMAIL,
  ];
  const users = await prisma.user.findMany({
    where: { email: { in: testEmails } },
    select: { id: true },
  });
  const userIds = users.map((u) => u.id);

  if (createdCriterionId) {
    await prisma.defenseEvaluationScore.deleteMany({
      where: { criterionId: createdCriterionId },
    });
    await prisma.defenseRubricCriterion.deleteMany({
      where: { id: createdCriterionId },
    });
  }

  if (userIds.length > 0) {
    await prisma.defenseEvaluation.deleteMany({
      where: { evaluatorId: { in: userIds } },
    });
    await prisma.defenseSchedule.deleteMany({
      where: { studentId: { in: userIds } },
    });
    await prisma.defenseRoom.deleteMany({
      where: { createdById: { in: userIds } },
    });
    await prisma.studentMentorAssignment.deleteMany({
      where: {
        OR: [{ studentId: { in: userIds } }, { mentorId: { in: userIds } }],
      },
    });
    await prisma.notification.deleteMany({
      where: { recipientId: { in: userIds } },
    });
    await prisma.user.deleteMany({
      where: { id: { in: userIds } },
    });
  }
}

describe('Defense Committee End-to-End Integration & RBAC', () => {
  before(async () => {
    await cleanupTestData();

    dhId = await createActiveUser({
      name: 'DC Test Head',
      email: DH_EMAIL,
      identifier: 'DH-DC-001',
      role: ROLES.DEPARTMENT_HEAD,
    });
    studentId = await createActiveUser({
      name: 'DC Test Student',
      email: STUDENT_EMAIL,
      identifier: 'DBU9990001',
      role: ROLES.STUDENT,
    });
    studentMentorId = await createActiveUser({
      name: 'DC Student Mentor',
      email: STUDENT_MENTOR_EMAIL,
      identifier: 'STAFF-DC-M1',
      role: ROLES.MENTOR,
    });
    otherMentorId = await createActiveUser({
      name: 'DC Other Mentor',
      email: OTHER_MENTOR_EMAIL,
      identifier: 'STAFF-DC-M2',
      role: ROLES.MENTOR,
    });
    unassignedMentorId = await createActiveUser({
      name: 'DC Unassigned Mentor',
      email: UNASSIGNED_MENTOR_EMAIL,
      identifier: 'STAFF-DC-M3',
      role: ROLES.MENTOR,
    });

    await prisma.studentMentorAssignment.create({
      data: {
        studentId,
        mentorId: studentMentorId,
        assignedById: dhId,
        status: 'ACTIVE',
      },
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

    dhCookie = await loginAs(DH_EMAIL);
    studentCookie = await loginAs(STUDENT_EMAIL);
    unassignedMentorCookie = await loginAs(UNASSIGNED_MENTOR_EMAIL);
  });

  after(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('blocks unauthenticated and STUDENT access to defense-committee routes', async () => {
    const unauthRes = await fetch(`${baseUrl}/api/defense-committee/rooms`);
    assert.equal(unauthRes.status, 401);

    const studentRes = await fetch(`${baseUrl}/api/defense-committee/rooms`, {
      headers: { Cookie: studentCookie },
    });
    assert.equal(studentRes.status, 403);
  });

  it('allows Department Head to create room, external evaluator, rubric, and schedule', async () => {
    const roomRes = await fetch(`${baseUrl}/api/department-head/defense-rooms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
      body: JSON.stringify({
        name: 'Lab 99',
        buildingLocation: 'Engineering Block Z',
        date: '2026-12-20T09:00:00.000Z',
        sessionWindow: 'Morning 08:30 - 12:30',
      }),
    });
    const roomBody = (await roomRes.json()) as { data: { id: string } };
    assert.equal(roomRes.status, 201);
    createdRoomId = roomBody.data.id;

    const futureExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const extRes = await fetch(
      `${baseUrl}/api/department-head/defense-committee/members`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
        body: JSON.stringify({
          title: 'Dr',
          firstName: 'External',
          middleName: 'Defense',
          lastName: 'Examiner',
          email: EXT_EVAL_EMAIL,
          phoneNumber: '+251911223344',
          accessExpiresAt: futureExpiry,
        }),
      }
    );
    const extBody = (await extRes.json()) as {
      data: { id: string; temporaryPassword: string };
    };
    assert.equal(extRes.status, 201);
    assert.ok(extBody.data.temporaryPassword);
    extEvaluatorId = extBody.data.id;

    // Activate external evaluator so they can access protected defense routes
    await prisma.user.update({
      where: { id: extEvaluatorId },
      data: { status: USER_STATUSES.ACTIVE },
    });
    extCookie = await loginAs(EXT_EVAL_EMAIL, extBody.data.temporaryPassword);

    const critRes = await fetch(`${baseUrl}/api/department-head/defense-rubric`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
      body: JSON.stringify({
        name: 'System Architecture Test Criterion',
        description: 'Quality of system architecture and implementation',
        maxScore: 40,
      }),
    });
    const critBody = (await critRes.json()) as { data: { id: string } };
    assert.equal(critRes.status, 201);
    createdCriterionId = critBody.data.id;

    const schedRes = await fetch(
      `${baseUrl}/api/department-head/defense-schedules`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
        body: JSON.stringify({
          roomId: createdRoomId,
          studentId,
          projectTitle: 'SEIMS Defense Test Project',
          scheduledStartTime: '2026-12-20T09:00:00.000Z',
          scheduledEndTime: '2026-12-20T09:45:00.000Z',
        }),
      }
    );
    const schedBody = (await schedRes.json()) as { data: { id: string } };
    assert.equal(schedRes.status, 201);
    createdScheduleId = schedBody.data.id;
  });

  it('rejects overlapping room slots and mentor-mentee conflict of interest', async () => {
    const overlapRes = await fetch(
      `${baseUrl}/api/department-head/defense-schedules`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
        body: JSON.stringify({
          roomId: createdRoomId,
          studentId,
          projectTitle: 'Overlapping Slot',
          scheduledStartTime: '2026-12-20T09:15:00.000Z',
          scheduledEndTime: '2026-12-20T10:00:00.000Z',
        }),
      }
    );
    assert.equal(overlapRes.status, 409);

    // Assigning student's own mentor to the room panel must fail with 409 CONFLICT
    const conflictPanelRes = await fetch(
      `${baseUrl}/api/department-head/defense-rooms/${createdRoomId}/panel`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
        body: JSON.stringify({
          members: [{ userId: studentMentorId, panelRole: 'CHAIR' }],
        }),
      }
    );
    assert.equal(conflictPanelRes.status, 409);

    // Assigning external evaluator + unrelated mentor succeeds
    const validPanelRes = await fetch(
      `${baseUrl}/api/department-head/defense-rooms/${createdRoomId}/panel`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
        body: JSON.stringify({
          members: [
            { userId: extEvaluatorId, panelRole: 'CHAIR' },
            { userId: otherMentorId, panelRole: 'MEMBER' },
          ],
        }),
      }
    );
    assert.equal(validPanelRes.status, 200);

    const mentorNotification = await prisma.notification.findFirst({
      where: {
        recipientId: otherMentorId,
        type: 'DEFENSE',
        entityType: 'DefenseRoom',
        entityId: createdRoomId,
      },
    });
    assert.ok(mentorNotification, 'Assigned mentor should receive an in-app DEFENSE notification');
  });

  it('enforces panel isolation for unassigned mentors vs assigned evaluators', async () => {
    const unassignedAccessRes = await fetch(
      `${baseUrl}/api/defense-committee/access`,
      { headers: { Cookie: unassignedMentorCookie } }
    );
    const unassignedAccessBody = (await unassignedAccessRes.json()) as {
      data: { hasAccess: boolean };
    };
    assert.equal(unassignedAccessRes.status, 200);
    assert.equal(unassignedAccessBody.data.hasAccess, false);

    const unassignedDeliverables = await fetch(
      `${baseUrl}/api/defense-committee/schedules/${createdScheduleId}/deliverables`,
      { headers: { Cookie: unassignedMentorCookie } }
    );
    assert.equal(unassignedDeliverables.status, 403);

    const extRoomsRes = await fetch(`${baseUrl}/api/defense-committee/rooms`, {
      headers: { Cookie: extCookie },
    });
    const extRoomsBody = (await extRoomsRes.json()) as {
      data: Array<{ id: string }>;
    };
    assert.equal(extRoomsRes.status, 200);
    assert.ok(extRoomsBody.data.some((r) => r.id === createdRoomId));
  });

  it('enforces attendance, rubric score bounds, draft saving, and immutable finalization', async () => {
    // Scoring before PRESENT fails with 422
    const prematureEval = await fetch(
      `${baseUrl}/api/defense-committee/schedules/${createdScheduleId}/evaluation`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: extCookie },
        body: JSON.stringify({
          scores: [{ criterionId: createdCriterionId, score: 30 }],
          isFinalized: false,
        }),
      }
    );
    assert.equal(prematureEval.status, 422);

    // Mark PRESENT
    const attRes = await fetch(
      `${baseUrl}/api/defense-committee/schedules/${createdScheduleId}/attendance`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: extCookie },
        body: JSON.stringify({ attendanceStatus: 'PRESENT' }),
      }
    );
    assert.equal(attRes.status, 200);

    // Score > maxScore (40) fails with 422
    const invalidScoreRes = await fetch(
      `${baseUrl}/api/defense-committee/schedules/${createdScheduleId}/evaluation`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: extCookie },
        body: JSON.stringify({
          scores: [{ criterionId: createdCriterionId, score: 45 }],
          isFinalized: false,
        }),
      }
    );
    assert.equal(invalidScoreRes.status, 422);

    // Save draft
    const draftRes = await fetch(
      `${baseUrl}/api/defense-committee/schedules/${createdScheduleId}/evaluation`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: extCookie },
        body: JSON.stringify({
          scores: [{ criterionId: createdCriterionId, score: 32 }],
          remarks: 'Initial draft',
          isFinalized: false,
        }),
      }
    );
    assert.equal(draftRes.status, 200);

    // Finalize evaluation (score all active criteria)
    const rubricRes = await fetch(`${baseUrl}/api/defense-committee/rubric`, {
      headers: { Cookie: extCookie },
    });
    const rubricBody = (await rubricRes.json()) as {
      data: Array<{ id: string; maxScore: number }>;
    };
    const finalScores = rubricBody.data.map((c) => ({
      criterionId: c.id,
      score: c.id === createdCriterionId ? 35 : c.maxScore,
    }));
    const expectedTotal = finalScores.reduce((sum, s) => sum + s.score, 0);

    const finalRes = await fetch(
      `${baseUrl}/api/defense-committee/schedules/${createdScheduleId}/evaluation`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: extCookie },
        body: JSON.stringify({
          scores: finalScores,
          remarks: 'Strong defense',
          isFinalized: true,
        }),
      }
    );
    const finalBody = (await finalRes.json()) as {
      data: { id: string; isFinalized: boolean; totalScore: number };
    };
    assert.equal(finalRes.status, 200);
    assert.equal(finalBody.data.isFinalized, true);
    assert.equal(finalBody.data.totalScore, expectedTotal);
    createdEvaluationId = finalBody.data.id;

    // Editing a finalized evaluation fails with 403
    const lockedRes = await fetch(
      `${baseUrl}/api/defense-committee/schedules/${createdScheduleId}/evaluation`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: extCookie },
        body: JSON.stringify({
          scores: [{ criterionId: createdCriterionId, score: 38 }],
          isFinalized: false,
        }),
      }
    );
    assert.equal(lockedRes.status, 403);

    // Department Head can unlock it
    const unlockRes = await fetch(
      `${baseUrl}/api/department-head/defense-scores/${createdEvaluationId}/unlock`,
      {
        method: 'PATCH',
        headers: { Cookie: dhCookie },
      }
    );
    assert.equal(unlockRes.status, 200);
  });

  it('automatically blocks expired external Defense Committee accounts', async () => {
    await prisma.user.update({
      where: { id: extEvaluatorId },
      data: { accessExpiresAt: new Date(Date.now() - 60_000) },
    });

    const expiredRoomRes = await fetch(
      `${baseUrl}/api/defense-committee/rooms`,
      { headers: { Cookie: extCookie } }
    );
    assert.equal(expiredRoomRes.status, 403);
  });
});
