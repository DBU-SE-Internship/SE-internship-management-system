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

const DH_EMAIL = 'test.grading.dh@dbu.edu.et';
const STUDENT_EMAIL = 'test.grading.student@dbu.edu.et';
const MENTOR_EMAIL = 'test.grading.mentor@dbu.edu.et';
const OTHER_MENTOR_EMAIL = 'test.grading.other.mentor@dbu.edu.et';
const SUPERVISOR_EMAIL = 'test.grading.supervisor@example.com';
const DC1_EMAIL = 'test.grading.dc1@dbu.edu.et';
const DC2_EMAIL = 'test.grading.dc2@dbu.edu.et';
const TEST_COMPANY_NAME = 'Test Grading Tech PLC';
const TEST_PASS = 'TestPass@1234';

let dhId = '';
let studentId = '';
let mentorId = '';
let otherMentorId = '';
let supervisorId = '';
let dc1Id = '';
let dc2Id = '';
let companyId = '';
let placementId = '';
let roomId = '';
let scheduleId = '';
let criterionId = '';
let gradeId = '';

let dhCookie = '';
let studentCookie = '';
let mentorCookie = '';
let otherMentorCookie = '';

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
  portalType?: (typeof PORTAL_TYPES)[keyof typeof PORTAL_TYPES];
  companyId?: string;
}) {
  const res = await auth.api.signUpEmail({
    body: {
      name: params.name,
      email: params.email,
      password: TEST_PASS,
      identifier: params.identifier,
      role: params.role,
      portalType: params.portalType ?? PORTAL_TYPES.INSIDER,
      status: USER_STATUSES.ACTIVE,
      companyId: params.companyId,
    },
  });
  assert.ok(res?.user, `Failed to create ${params.email}`);
  await prisma.user.update({
    where: { id: res.user.id },
    data: { emailVerified: true, status: USER_STATUSES.ACTIVE },
  });
  return res.user.id;
}

async function loginAs(email: string): Promise<string> {
  const res = await fetch(`${baseUrl}/api/portal-auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: TEST_PASS }),
  });
  assert.equal(res.status, 200, `Expected 200 login for ${email}`);
  return extractSessionCookie(res.headers.getSetCookie());
}

async function cleanupTestData() {
  const testEmails = [
    DH_EMAIL,
    STUDENT_EMAIL,
    MENTOR_EMAIL,
    OTHER_MENTOR_EMAIL,
    SUPERVISOR_EMAIL,
    DC1_EMAIL,
    DC2_EMAIL,
  ];
  const users = await prisma.user.findMany({
    where: { email: { in: testEmails } },
    select: { id: true },
  });
  const userIds = users.map((u) => u.id);

  if (criterionId) {
    await prisma.defenseEvaluationScore.deleteMany({ where: { criterionId } });
    await prisma.defenseRubricCriterion.deleteMany({ where: { id: criterionId } });
  }

  if (userIds.length > 0) {
    await prisma.departmentalGrade.deleteMany({
      where: { studentId: { in: userIds } },
    });
    await prisma.mentorEvaluation.deleteMany({
      where: { studentId: { in: userIds } },
    });
    await prisma.supervisorEvaluation.deleteMany({
      where: { studentId: { in: userIds } },
    });
    await prisma.defenseEvaluation.deleteMany({
      where: { evaluatorId: { in: userIds } },
    });
    await prisma.defenseSchedule.deleteMany({
      where: { studentId: { in: userIds } },
    });
    await prisma.defenseRoom.deleteMany({
      where: { createdById: { in: userIds } },
    });
    await prisma.placement.deleteMany({
      where: { studentId: { in: userIds } },
    });
    await prisma.gradingWeightConfig.deleteMany({
      where: { updatedById: { in: userIds } },
    });
    await prisma.notification.deleteMany({
      where: { recipientId: { in: userIds } },
    });
    await prisma.user.deleteMany({
      where: { id: { in: userIds } },
    });
  }

  await prisma.company.deleteMany({ where: { name: TEST_COMPANY_NAME } });
}

describe('Grading System Module (/api/grading)', () => {
  before(async () => {
    await cleanupTestData();

    const company = await prisma.company.create({
      data: {
        name: TEST_COMPANY_NAME,
        industrySector: 'Software & Information Technology',
        address: 'Bole, Addis Ababa',
      },
    });
    companyId = company.id;

    dhId = await createActiveUser({
      name: 'Grading Test Head',
      email: DH_EMAIL,
      identifier: 'DH-GR-001',
      role: ROLES.DEPARTMENT_HEAD,
    });
    studentId = await createActiveUser({
      name: 'Grading Test Student',
      email: STUDENT_EMAIL,
      identifier: 'DBU9980001',
      role: ROLES.STUDENT,
    });
    mentorId = await createActiveUser({
      name: 'Grading Assigned Mentor',
      email: MENTOR_EMAIL,
      identifier: 'STAFF-GR-M1',
      role: ROLES.MENTOR,
    });
    otherMentorId = await createActiveUser({
      name: 'Grading Other Mentor',
      email: OTHER_MENTOR_EMAIL,
      identifier: 'STAFF-GR-M2',
      role: ROLES.MENTOR,
    });
    supervisorId = await createActiveUser({
      name: 'Grading Test Supervisor',
      email: SUPERVISOR_EMAIL,
      identifier: 'SUP-GR-001',
      role: ROLES.SUPERVISOR,
      portalType: PORTAL_TYPES.OUTSIDER,
      companyId,
    });
    dc1Id = await createActiveUser({
      name: 'Grading DC One',
      email: DC1_EMAIL,
      identifier: 'DC-GR-001',
      role: ROLES.DEFENSE_COMMITTEE,
    });
    dc2Id = await createActiveUser({
      name: 'Grading DC Two',
      email: DC2_EMAIL,
      identifier: 'DC-GR-002',
      role: ROLES.DEFENSE_COMMITTEE,
    });

    const placement = await prisma.placement.create({
      data: {
        studentId,
        companyId,
        mentorId,
        supervisorId,
        assignedById: dhId,
        academicYear: '2026',
        startDate: new Date('2026-09-01T00:00:00.000Z'),
        endDate: new Date('2026-12-20T00:00:00.000Z'),
      },
    });
    placementId = placement.id;

    // 50% component: 80 / 100 -> 40 / 50
    await prisma.supervisorEvaluation.create({
      data: {
        placementId,
        supervisorId,
        studentId,
        totalMaxScore: 100,
        totalAwardedScore: 80,
        percentage: 80,
        status: 'SUBMITTED',
        submittedAt: new Date(),
      },
    });

    // 25% Defense component: active criterion max 40, two finalized panelists (30 + 34 -> avg 32 / 40 -> 20 / 25)
    const criterion = await prisma.defenseRubricCriterion.create({
      data: {
        name: 'Grading Integration Rubric Criterion',
        description: 'Overall defense quality',
        maxScore: 40,
        isActive: true,
      },
    });
    criterionId = criterion.id;

    const room = await prisma.defenseRoom.create({
      data: {
        name: 'Grading Test Room',
        buildingLocation: 'Block G',
        date: new Date('2026-12-20T09:00:00.000Z'),
        sessionWindow: 'Morning',
        createdById: dhId,
      },
    });
    roomId = room.id;

    const schedule = await prisma.defenseSchedule.create({
      data: {
        roomId,
        studentId,
        projectTitle: 'Grading System Test Project',
        scheduledStartTime: new Date('2026-12-20T09:00:00.000Z'),
        scheduledEndTime: new Date('2026-12-20T09:45:00.000Z'),
        status: 'EVALUATED',
      },
    });
    scheduleId = schedule.id;

    const ev1 = await prisma.defenseEvaluation.create({
      data: {
        scheduleId,
        evaluatorId: dc1Id,
        totalScore: 30,
        isFinalized: true,
        submittedAt: new Date(),
        scores: {
          create: [{ criterionId, score: 30 }],
        },
      },
    });
    const ev2 = await prisma.defenseEvaluation.create({
      data: {
        scheduleId,
        evaluatorId: dc2Id,
        totalScore: 34,
        isFinalized: true,
        submittedAt: new Date(),
        scores: {
          create: [{ criterionId, score: 34 }],
        },
      },
    });
    assert.ok(ev1.id && ev2.id);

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
    mentorCookie = await loginAs(MENTOR_EMAIL);
    otherMentorCookie = await loginAs(OTHER_MENTOR_EMAIL);
  });

  after(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('validates grading weights sum to 100 and restricts updates to DEPARTMENT_HEAD', async () => {
    const nonDhRes = await fetch(`${baseUrl}/api/grading/weights`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: mentorCookie },
      body: JSON.stringify({
        mentorWeight: 25,
        defenseWeight: 25,
        supervisorWeight: 50,
      }),
    });
    assert.equal(nonDhRes.status, 403);

    const invalidSumRes = await fetch(`${baseUrl}/api/grading/weights`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
      body: JSON.stringify({
        academicYear: '2026',
        mentorWeight: 30,
        defenseWeight: 30,
        supervisorWeight: 50,
      }),
    });
    assert.equal(invalidSumRes.status, 422);

    const validRes = await fetch(`${baseUrl}/api/grading/weights`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
      body: JSON.stringify({
        academicYear: '2026',
        mentorWeight: 25,
        defenseWeight: 25,
        supervisorWeight: 50,
      }),
    });
    assert.equal(validRes.status, 200);
  });

  it('enforces mentor ownership and locks submitted MentorEvaluation', async () => {
    const unassignedRes = await fetch(
      `${baseUrl}/api/grading/mentor/evaluations/${placementId}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: otherMentorCookie },
        body: JSON.stringify({ awardedScore: 80, maxScore: 100, submit: true }),
      }
    );
    assert.equal(unassignedRes.status, 403);

    const draftRes = await fetch(
      `${baseUrl}/api/grading/mentor/evaluations/${placementId}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: mentorCookie },
        body: JSON.stringify({
          awardedScore: 75,
          maxScore: 100,
          comment: 'Draft review',
          submit: false,
        }),
      }
    );
    assert.equal(draftRes.status, 200);

    // 25% Mentor component: 80 / 100 -> 20 / 25
    const submitRes = await fetch(
      `${baseUrl}/api/grading/mentor/evaluations/${placementId}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: mentorCookie },
        body: JSON.stringify({
          awardedScore: 80,
          maxScore: 100,
          comment: 'Strong mentorship progress',
          submit: true,
        }),
      }
    );
    assert.equal(submitRes.status, 200);

    const lockedRes = await fetch(
      `${baseUrl}/api/grading/mentor/evaluations/${placementId}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: mentorCookie },
        body: JSON.stringify({ awardedScore: 95, maxScore: 100, submit: true }),
      }
    );
    assert.equal(lockedRes.status, 403);
  });

  it('auto-calculates & publishes 25/25/50 DepartmentalGrade when all 3 actors submit, and supports DH unpublish/recalculate', async () => {
    // Automatically consolidated & published as soon as mentor submitted the 3rd evaluation
    const autoPublishedRes = await fetch(
      `${baseUrl}/api/student/grades/departmental`,
      { headers: { Cookie: studentCookie } }
    );
    const autoPublishedBody = (await autoPublishedRes.json()) as {
      data: {
        id: string;
        totalScore: number;
        letterGrade: string;
        isPublished: boolean;
        components: Array<{ key: string; score: number | null }>;
      } | null;
    };
    assert.equal(autoPublishedRes.status, 200);
    assert.ok(autoPublishedBody.data);
    assert.equal(autoPublishedBody.data.components[0]?.score, 40);
    assert.equal(autoPublishedBody.data.components[1]?.score, 20);
    assert.equal(autoPublishedBody.data.components[2]?.score, 20);
    assert.equal(autoPublishedBody.data.totalScore, 80);
    assert.equal(autoPublishedBody.data.letterGrade, 'A-');
    assert.equal(autoPublishedBody.data.isPublished, true);
    gradeId = autoPublishedBody.data.id;

    // Recalculate while published is blocked with 409 CONFLICT
    const recalcBlocked = await fetch(
      `${baseUrl}/api/grading/departmental/${placementId}/calculate`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
        body: JSON.stringify({}),
      }
    );
    assert.equal(recalcBlocked.status, 409);

    // Unpublish, recalculate with remarks, and republish manually
    const unpubRes = await fetch(
      `${baseUrl}/api/grading/departmental/${gradeId}/unpublish`,
      {
        method: 'PATCH',
        headers: { Cookie: dhCookie },
      }
    );
    assert.equal(unpubRes.status, 200);

    const calcRes = await fetch(
      `${baseUrl}/api/grading/departmental/${placementId}/calculate`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
        body: JSON.stringify({ remarks: 'Consolidated final grade' }),
      }
    );
    const calcBody = (await calcRes.json()) as {
      data: { totalScore: number; letterGrade: string; isPublished: boolean };
    };
    assert.equal(calcRes.status, 200);
    assert.equal(calcBody.data.totalScore, 80);
    assert.equal(calcBody.data.letterGrade, 'A-');
    assert.equal(calcBody.data.isPublished, false);

    const pubRes = await fetch(
      `${baseUrl}/api/grading/departmental/${gradeId}/publish`,
      {
        method: 'PATCH',
        headers: { Cookie: dhCookie },
      }
    );
    assert.equal(pubRes.status, 200);
  });
});
