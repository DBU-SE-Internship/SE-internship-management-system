import 'dotenv/config';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import app from '../../../app';
import { prisma } from '../../../config/prisma';
import { auth } from '../../../lib/auth';
import {
  PORTAL_TYPES,
  ROLES,
  USER_STATUSES,
} from '../../../shared/constants/roles';
import type {
  StudentDashboardSummaryDTO,
  StudentDefenseEvaluationDTO,
  StudentDepartmentalGradeDTO,
  StudentGradesOverviewDTO,
} from '../types';

let server: Server;
let baseUrl = '';

const TEST_PASSWORD = 'GradesTest@1234';
const TEST_COMPANY_NAME = 'Grades Integration Systems PLC';
const TEST_ROOM_NAME = 'Grades Test Defense Room';
const TEST_CRITERION_1 = 'Grades Test System Architecture';
const TEST_CRITERION_2 = 'Grades Test Presentation';

const EMAILS = {
  studentA: 'grd.test.student.a@dbu.edu.et',
  studentB: 'grd.test.student.b@dbu.edu.et',
  mentor: 'grd.test.mentor@dbu.edu.et',
  evaluator1: 'grd.test.eval1@dbu.edu.et',
  evaluator2: 'grd.test.eval2@dbu.edu.et',
  deptHead: 'grd.test.dh@dbu.edu.et',
} as const;

const IDS = {
  studentA: '',
  studentB: '',
  mentor: '',
  evaluator1: '',
  evaluator2: '',
  deptHead: '',
  company: '',
  placementA: '',
  room: '',
  scheduleA: '',
  criterion1: '',
  criterion2: '',
  draftEvaluationId: '',
  finalizedEvaluationId: '',
  departmentalGradeId: '',
};

const COOKIES = {
  studentA: '',
  studentB: '',
  mentor: '',
};

function extractSessionCookie(setCookieHeaders: string[]): string {
  const tokenCookie = setCookieHeaders.find((c) =>
    c.startsWith('better-auth.session_token=')
  );
  assert.ok(tokenCookie, 'Expected better-auth.session_token in Set-Cookie');
  return tokenCookie.split(';')[0];
}

async function createProvisionedUser(input: {
  name: string;
  email: string;
  identifier: string;
  role: (typeof ROLES)[keyof typeof ROLES];
  portalType: (typeof PORTAL_TYPES)[keyof typeof PORTAL_TYPES];
}): Promise<string> {
  const created = await auth.api.signUpEmail({
    body: {
      name: input.name,
      email: input.email,
      password: TEST_PASSWORD,
      identifier: input.identifier,
      role: input.role,
      portalType: input.portalType,
      status: USER_STATUSES.ACTIVE,
    },
  });

  assert.ok(created?.user, `Failed to provision ${input.email}`);

  await prisma.user.update({
    where: { id: created.user.id },
    data: {
      emailVerified: true,
      status: USER_STATUSES.ACTIVE,
    },
  });

  return created.user.id;
}

async function login(email: string): Promise<string> {
  const res = await fetch(`${baseUrl}/api/portal-auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: TEST_PASSWORD }),
  });
  assert.equal(res.status, 200, `Expected 200 login for ${email}`);
  return extractSessionCookie(res.headers.getSetCookie());
}

async function cleanupTestData(): Promise<void> {
  const users = await prisma.user.findMany({
    where: { email: { in: Object.values(EMAILS) } },
    select: { id: true },
  });
  const userIds = users.map((u) => u.id);

  if (userIds.length > 0) {
    await prisma.departmentalGrade.deleteMany({
      where: {
        OR: [{ studentId: { in: userIds } }, { publishedById: { in: userIds } }],
      },
    });
    await prisma.defenseEvaluation.deleteMany({
      where: {
        OR: [
          { evaluatorId: { in: userIds } },
          { schedule: { studentId: { in: userIds } } },
        ],
      },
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
    await prisma.studentProfile.deleteMany({
      where: { userId: { in: userIds } },
    });
    await prisma.session.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.account.deleteMany({ where: { userId: { in: userIds } } });
  }

  await prisma.defenseRubricCriterion.deleteMany({
    where: { name: { in: [TEST_CRITERION_1, TEST_CRITERION_2] } },
  });
  await prisma.defenseRoom.deleteMany({
    where: { name: TEST_ROOM_NAME },
  });
  await prisma.user.deleteMany({
    where: { email: { in: Object.values(EMAILS) } },
  });
  await prisma.company.deleteMany({
    where: { name: TEST_COMPANY_NAME },
  });
}

describe('Student Evaluation and Final Grade Viewing (#261-#268)', () => {
  before(async () => {
    await cleanupTestData();

    server = app.listen(0);
    await new Promise<void>((resolve) => {
      server.once('listening', () => resolve());
    });
    const address = server.address();
    if (!address || typeof address === 'string') {
      throw new Error('Failed to bind HTTP server.');
    }
    baseUrl = `http://127.0.0.1:${address.port}`;

    const company = await prisma.company.create({
      data: {
        name: TEST_COMPANY_NAME,
        industrySector: 'Software Engineering',
        address: 'Addis Ababa',
        partnershipStatus: 'ACTIVE',
      },
    });
    IDS.company = company.id;

    IDS.deptHead = await createProvisionedUser({
      name: 'Dr. Tigist DeptHead',
      email: EMAILS.deptHead,
      identifier: 'DH-GRD-900',
      role: ROLES.DEPARTMENT_HEAD,
      portalType: PORTAL_TYPES.INSIDER,
    });

    IDS.studentA = await createProvisionedUser({
      name: 'Grade Student A',
      email: EMAILS.studentA,
      identifier: 'DBU1604101',
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
    });

    await prisma.studentProfile.create({
      data: {
        userId: IDS.studentA,
        studentId: 'DBU1604101',
        firstName: 'Grade',
        lastName: 'StudentA',
        department: 'SE',
        program: 'REGULAR',
        batch: '2016',
        enrollmentStatus: 'ACTIVE',
      },
    });

    IDS.studentB = await createProvisionedUser({
      name: 'Grade Student B',
      email: EMAILS.studentB,
      identifier: 'DBU1604102',
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
    });

    IDS.mentor = await createProvisionedUser({
      name: 'Mentor Blocked User',
      email: EMAILS.mentor,
      identifier: 'STAFF-GRD-01',
      role: ROLES.MENTOR,
      portalType: PORTAL_TYPES.INSIDER,
    });

    IDS.evaluator1 = await createProvisionedUser({
      name: 'Dr. Panel Chair',
      email: EMAILS.evaluator1,
      identifier: 'DC-GRD-01',
      role: ROLES.DEFENSE_COMMITTEE,
      portalType: PORTAL_TYPES.INSIDER,
    });

    IDS.evaluator2 = await createProvisionedUser({
      name: 'Eng. Draft Evaluator',
      email: EMAILS.evaluator2,
      identifier: 'DC-GRD-02',
      role: ROLES.DEFENSE_COMMITTEE,
      portalType: PORTAL_TYPES.INSIDER,
    });

    const placementA = await prisma.placement.create({
      data: {
        studentId: IDS.studentA,
        companyId: IDS.company,
        mentorId: IDS.mentor,
        assignedById: IDS.deptHead,
        academicYear: '2026/27',
        startDate: new Date('2026-07-01T00:00:00.000Z'),
        endDate: new Date('2026-09-30T00:00:00.000Z'),
        status: 'ACTIVE',
      },
    });
    IDS.placementA = placementA.id;

    const room = await prisma.defenseRoom.create({
      data: {
        name: TEST_ROOM_NAME,
        buildingLocation: 'Engineering Block C, Room 204',
        date: new Date('2026-10-05T00:00:00.000Z'),
        sessionWindow: 'Morning (08:30 - 12:30)',
        createdById: IDS.deptHead,
        panelMembers: {
          create: [
            { userId: IDS.evaluator1, panelRole: 'CHAIR' },
            { userId: IDS.evaluator2, panelRole: 'MEMBER' },
          ],
        },
      },
    });
    IDS.room = room.id;

    const scheduleA = await prisma.defenseSchedule.create({
      data: {
        roomId: IDS.room,
        studentId: IDS.studentA,
        projectTitle: 'Automated Internship Portal Architecture',
        scheduledStartTime: new Date('2026-10-05T09:00:00.000Z'),
        scheduledEndTime: new Date('2026-10-05T09:45:00.000Z'),
        status: 'EVALUATED',
      },
    });
    IDS.scheduleA = scheduleA.id;

    const criterion1 = await prisma.defenseRubricCriterion.create({
      data: {
        name: TEST_CRITERION_1,
        description: 'Quality of system design and modularity',
        maxScore: 60,
        displayOrder: 1,
        isActive: true,
      },
    });
    IDS.criterion1 = criterion1.id;

    const criterion2 = await prisma.defenseRubricCriterion.create({
      data: {
        name: TEST_CRITERION_2,
        description: 'Clarity of defense presentation and Q&A',
        maxScore: 40,
        displayOrder: 2,
        isActive: true,
      },
    });
    IDS.criterion2 = criterion2.id;

    const finalizedEvaluation = await prisma.defenseEvaluation.create({
      data: {
        scheduleId: IDS.scheduleA,
        evaluatorId: IDS.evaluator1,
        totalScore: 88,
        remarks: 'Strong architectural separation and clear demo.',
        isFinalized: true,
        submittedAt: new Date('2026-10-05T10:00:00.000Z'),
        scores: {
          create: [
            { criterionId: IDS.criterion1, score: 54 },
            { criterionId: IDS.criterion2, score: 34 },
          ],
        },
      },
    });
    IDS.finalizedEvaluationId = finalizedEvaluation.id;

    const draftEvaluation = await prisma.defenseEvaluation.create({
      data: {
        scheduleId: IDS.scheduleA,
        evaluatorId: IDS.evaluator2,
        totalScore: 41,
        remarks: 'Internal draft remarks not meant for student eyes yet.',
        isFinalized: false,
        scores: {
          create: [{ criterionId: IDS.criterion1, score: 41 }],
        },
      },
    });
    IDS.draftEvaluationId = draftEvaluation.id;

    const departmentalGrade = await prisma.departmentalGrade.create({
      data: {
        placementId: IDS.placementA,
        studentId: IDS.studentA,
        supervisorScore: 36,
        supervisorMaxScore: 40,
        mentorScore: 27,
        mentorMaxScore: 30,
        defenseScore: 26.4,
        defenseMaxScore: 30,
        totalScore: 89.4,
        totalMaxScore: 100,
        letterGrade: 'A',
        remarks: 'Confidential pre-publication remark.',
        isPublished: false,
      },
    });
    IDS.departmentalGradeId = departmentalGrade.id;

    COOKIES.studentA = await login(EMAILS.studentA);
    COOKIES.studentB = await login(EMAILS.studentB);
    COOKIES.mentor = await login(EMAILS.mentor);
  });

  after(async () => {
    await cleanupTestData();
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('blocks unauthenticated and non-student users from grades APIs (#266, #267)', async () => {
    const unauthRes = await fetch(`${baseUrl}/api/student/grades`);
    assert.equal(unauthRes.status, 401);

    const mentorRes = await fetch(`${baseUrl}/api/student/grades`, {
      headers: { Cookie: COOKIES.mentor },
    });
    assert.equal(mentorRes.status, 403);
  });

  it('exposes finalized defense evaluations only and blocks direct access to drafts (#262, #266)', async () => {
    const evalsRes = await fetch(`${baseUrl}/api/student/grades/evaluations`, {
      headers: { Cookie: COOKIES.studentA },
    });
    assert.equal(evalsRes.status, 200);
    const evalsBody = (await evalsRes.json()) as {
      success: boolean;
      data: StudentDefenseEvaluationDTO[];
    };
    assert.equal(evalsBody.success, true);
    assert.equal(evalsBody.data.length, 1);

    const finalized = evalsBody.data[0];
    assert.equal(finalized.id, IDS.finalizedEvaluationId);
    assert.equal(finalized.totalScore, 88);
    assert.equal(finalized.totalMaxScore, 100);
    assert.equal(
      finalized.remarks,
      'Strong architectural separation and clear demo.'
    );
    assert.equal(finalized.evaluatorName, 'Dr. Panel Chair');
    assert.equal(finalized.evaluatorRoleLabel, 'Defense Committee Chair');
    assert.equal(finalized.isFinalized, true);
    assert.equal(finalized.criterionScores.length, 2);

    // Direct retrieval of finalized evaluation succeeds
    const finalizedDetailRes = await fetch(
      `${baseUrl}/api/student/grades/evaluations/${IDS.finalizedEvaluationId}`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(finalizedDetailRes.status, 200);

    // Direct retrieval of draft evaluation is rejected (403)
    const draftDetailRes = await fetch(
      `${baseUrl}/api/student/grades/evaluations/${IDS.draftEvaluationId}`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(draftDetailRes.status, 403);
  });

  it('hides unpublished departmental marks and exposes full component breakdown once published (#263, #265, #266)', async () => {
    // 1. Before publication -> hidden everywhere
    const hiddenRes = await fetch(`${baseUrl}/api/student/grades/departmental`, {
      headers: { Cookie: COOKIES.studentA },
    });
    assert.equal(hiddenRes.status, 200);
    const hiddenBody = (await hiddenRes.json()) as {
      success: boolean;
      data: StudentDepartmentalGradeDTO | null;
    };
    assert.equal(hiddenBody.data, null);

    const directHiddenRes = await fetch(
      `${baseUrl}/api/student/grades/departmental/${IDS.departmentalGradeId}`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(directHiddenRes.status, 403);

    const prePublishOverviewRes = await fetch(`${baseUrl}/api/student/grades`, {
      headers: { Cookie: COOKIES.studentA },
    });
    assert.equal(prePublishOverviewRes.status, 200);
    const prePublishOverview = (
      (await prePublishOverviewRes.json()) as { data: StudentGradesOverviewDTO }
    ).data;
    assert.equal(prePublishOverview.isDepartmentalResultPublished, false);
    assert.equal(prePublishOverview.departmentalGrade, null);
    assert.equal(prePublishOverview.hasFinalizedEvaluations, true);
    assert.ok(prePublishOverview.liveProgress);
    assert.equal(prePublishOverview.liveProgress.submittedComponentsCount, 1);
    assert.equal(prePublishOverview.liveProgress.isComplete, false);

    const preDashRes = await fetch(`${baseUrl}/api/student/dashboard`, {
      headers: { Cookie: COOKIES.studentA },
    });
    assert.equal(preDashRes.status, 200);
    const preDash = (
      (await preDashRes.json()) as { data: StudentDashboardSummaryDTO }
    ).data;
    assert.equal(preDash.gradesSummary.isDepartmentalResultPublished, false);
    assert.equal(preDash.gradesSummary.totalScore, null);
    assert.equal(preDash.gradesSummary.letterGrade, null);

    // 2. Department Head publishes official results
    await prisma.departmentalGrade.update({
      where: { id: IDS.departmentalGradeId },
      data: {
        isPublished: true,
        publishedById: IDS.deptHead,
        publishedAt: new Date('2026-10-10T12:00:00.000Z'),
        remarks: 'Congratulations on completing your internship.',
      },
    });

    const publishedRes = await fetch(
      `${baseUrl}/api/student/grades/departmental`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(publishedRes.status, 200);
    const publishedGrade = (
      (await publishedRes.json()) as { data: StudentDepartmentalGradeDTO | null }
    ).data;
    assert.ok(publishedGrade);
    assert.equal(publishedGrade.totalScore, 89.4);
    assert.equal(publishedGrade.totalMaxScore, 100);
    assert.equal(publishedGrade.percentage, 89.4);
    assert.equal(publishedGrade.letterGrade, 'A');
    assert.equal(publishedGrade.publisherName, 'Dr. Tigist DeptHead');
    assert.equal(publishedGrade.components.length, 3);
    assert.equal(publishedGrade.components[0].score, 36);
    assert.equal(publishedGrade.components[1].score, 27);
    assert.equal(publishedGrade.components[2].score, 26.4);

    const directPublishedRes = await fetch(
      `${baseUrl}/api/student/grades/departmental/${IDS.departmentalGradeId}`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(directPublishedRes.status, 200);

    const postDashRes = await fetch(`${baseUrl}/api/student/dashboard`, {
      headers: { Cookie: COOKIES.studentA },
    });
    assert.equal(postDashRes.status, 200);
    const postDash = (
      (await postDashRes.json()) as { data: StudentDashboardSummaryDTO }
    ).data;
    assert.equal(postDash.gradesSummary.isDepartmentalResultPublished, true);
    assert.equal(postDash.gradesSummary.totalScore, 89.4);
    assert.equal(postDash.gradesSummary.letterGrade, 'A');
  });

  it('prevents cross-student access to another student’s evaluations and grades (#267)', async () => {
    const otherOverviewRes = await fetch(`${baseUrl}/api/student/grades`, {
      headers: { Cookie: COOKIES.studentB },
    });
    assert.equal(otherOverviewRes.status, 200);
    const otherOverview = (
      (await otherOverviewRes.json()) as { data: StudentGradesOverviewDTO }
    ).data;
    assert.equal(otherOverview.finalizedEvaluations.length, 0);
    assert.equal(otherOverview.departmentalGrade, null);

    const crossEvalRes = await fetch(
      `${baseUrl}/api/student/grades/evaluations/${IDS.finalizedEvaluationId}`,
      { headers: { Cookie: COOKIES.studentB } }
    );
    assert.equal(crossEvalRes.status, 403);

    const crossGradeRes = await fetch(
      `${baseUrl}/api/student/grades/departmental/${IDS.departmentalGradeId}`,
      { headers: { Cookie: COOKIES.studentB } }
    );
    assert.equal(crossGradeRes.status, 403);
  });
});
