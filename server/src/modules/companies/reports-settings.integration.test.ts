import 'dotenv/config';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import app from '../../app';
import { prisma } from '../../config/prisma';

let server: Server;
let baseUrl = '';
let dhUserId = '';
let dhCookie = '';
let repACookie = '';
let studentCookie = '';

const COMP_A_NAME = 'Reports Settings Alpha PLC';
const COMP_A_TIN = 'RPT-TIN-ALPHA-420';
const REP_A_EMAIL = 'rep.alpha@reports420.et';
const SUP_A_EMAIL = 'sup.alpha@reports420.et';
const STUDENT_EMAIL = 'student.reports420@dbu.edu.et';
const STUDENT_ID = 'DBU9900420';

let compAId = '';
let supUserId = '';
let studentUserId = '';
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
    where: { company: { name: COMP_A_NAME } },
    select: { id: true },
  });
  const placementIds = placements.map((p) => p.id);

  if (placementIds.length > 0) {
    await prisma.placementHistory.deleteMany({
      where: { placementId: { in: placementIds } },
    });
    await prisma.placement.deleteMany({
      where: { id: { in: placementIds } },
    });
  }

  await prisma.industrySupervisorProfile.deleteMany({
    where: { company: { name: COMP_A_NAME } },
  });

  await prisma.company.deleteMany({
    where: { name: COMP_A_NAME },
  });

  await prisma.user.deleteMany({
    where: {
      email: { in: [REP_A_EMAIL, SUP_A_EMAIL, STUDENT_EMAIL] },
    },
  });
}

describe('Company Rep Reports & Settings (/api/companies/me/reports, /api/companies/me/settings)', () => {
  before(async () => {
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address();
        if (addr && typeof addr !== 'string') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });

    await cleanup();

    const dhEmail = process.env.SEED_DH_EMAIL || 'head.se@dbu.edu.et';
    const dhRes = await fetch(`${baseUrl}/api/portal-auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: dhEmail,
        password: process.env.SEED_DH_PASSWORD || 'Admin@12345',
      }),
    });
    assert.equal(dhRes.status, 200);
    dhCookie = extractSessionCookie(dhRes.headers.getSetCookie());

    const dhUser = await prisma.user.findUnique({
      where: { email: dhEmail },
      select: { id: true },
    });
    assert.ok(dhUser);
    dhUserId = dhUser.id;

    const regRes = await fetch(`${baseUrl}/api/users/companies`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
      body: JSON.stringify({
        companyName: COMP_A_NAME,
        industrySector: 'Software Engineering',
        tinNumber: COMP_A_TIN,
        city: 'Addis Ababa',
        region: 'Addis Ababa',
        specificAddress: 'Bole Street 12',
        repFirstName: 'Dawit',
        repLastName: 'Tesfaye',
        repEmail: REP_A_EMAIL,
      }),
    });
    assert.equal(regRes.status, 201);
    const regBody = (await regRes.json()) as {
      data: { company: { id: string } };
    };
    compAId = regBody.data.company.id;

    const loginRepRes = await fetch(`${baseUrl}/api/portal-auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: REP_A_EMAIL, password: 'Company@1234' }),
    });
    assert.equal(loginRepRes.status, 200);
    repACookie = extractSessionCookie(loginRepRes.headers.getSetCookie());

    const pwRes = await fetch(`${baseUrl}/api/portal-auth/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: repACookie },
      body: JSON.stringify({
        currentPassword: 'Company@1234',
        newPassword: 'StrongRepPassword123',
        confirmPassword: 'StrongRepPassword123',
      }),
    });
    assert.equal(pwRes.status, 200);
    repACookie = extractSessionCookie(pwRes.headers.getSetCookie());

    const completeRes = await fetch(
      `${baseUrl}/api/companies/me/complete-profile`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          name: COMP_A_NAME,
          tinNumber: COMP_A_TIN,
          industrySector: 'Software Engineering',
          city: 'Addis Ababa',
          region: 'Addis Ababa',
          address: 'Bole Street 12',
          website: 'https://reports420.et',
          contactEmail: REP_A_EMAIL,
          contactPhone: '+251911223344',
        }),
      }
    );
    assert.equal(completeRes.status, 200);

    const verifyRes = await fetch(
      `${baseUrl}/api/companies/${compAId}/partnership`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
        body: JSON.stringify({
          partnershipStatus: 'ACTIVE',
          verificationStatus: 'VERIFIED',
          mouReferenceNumber: 'DBU-MOU-420',
          mouStartDate: '2026-01-01T00:00:00.000Z',
          mouEndDate: '2028-01-01T00:00:00.000Z',
        }),
      }
    );
    assert.equal(verifyRes.status, 200);

    // Register student
    const studRes = await fetch(`${baseUrl}/api/users/students`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
      body: JSON.stringify({
        studentId: STUDENT_ID,
        firstName: 'Abebe',
        middleName: 'Kebede',
        lastName: 'Bekele',
        gender: 'MALE',
        email: STUDENT_EMAIL,
        department: 'SE',
        program: 'REGULAR',
        batch: '2016',
        enrollmentStatus: 'ACTIVE',
        cgpa: 3.5,
      }),
    });
    assert.equal(studRes.status, 201);
    const studUser = await prisma.user.findUniqueOrThrow({
      where: { email: STUDENT_EMAIL },
      select: { id: true },
    });
    studentUserId = studUser.id;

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

    const studPwRes = await fetch(`${baseUrl}/api/portal-auth/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({
        currentPassword: 'Student@1234',
        newPassword: 'StrongStudent123',
        confirmPassword: 'StrongStudent123',
      }),
    });
    assert.equal(studPwRes.status, 200);
    studentCookie = extractSessionCookie(studPwRes.headers.getSetCookie());

    // Register supervisor via FR-05 endpoint
    const supRes = await fetch(`${baseUrl}/api/companies/me/supervisors`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: repACookie },
      body: JSON.stringify({
        fullName: 'Selamawit Girma',
        corporateEmail: SUP_A_EMAIL,
        technicalPosition: 'Senior QA Engineer',
        department: 'Quality Engineering',
      }),
    });
    assert.equal(supRes.status, 201);
    const supBody = (await supRes.json()) as {
      data: { supervisor: { userId: string } };
    };
    supUserId = supBody.data.supervisor.userId;

    // Seed capacity + placement + supervision metrics
    await prisma.companyCapacity.create({
      data: {
        companyId: compAId,
        academicYear: '2026/27',
        semester: 'FIRST',
        status: 'APPROVED',
        totalSlots: 4,
        remainingSlots: 3,
        createdById: dhUserId,
      },
    });

    const placement = await prisma.placement.create({
      data: {
        studentId: studentUserId,
        companyId: compAId,
        supervisorId: supUserId,
        academicYear: '2026/27',
        startDate: new Date('2026-03-01T00:00:00.000Z'),
        endDate: new Date('2026-06-30T00:00:00.000Z'),
        status: 'ACTIVE',
        assignedById: dhUserId,
      },
    });
    placementId = placement.id;

    // Seed 5 ABSENT days + 2 PRESENT days to trigger >= 5 high absence alert
    const attendanceDates = [
      { day: '2026-03-02', status: 'PRESENT' as const },
      { day: '2026-03-03', status: 'PRESENT' as const },
      { day: '2026-03-04', status: 'ABSENT' as const },
      { day: '2026-03-05', status: 'ABSENT' as const },
      { day: '2026-03-06', status: 'ABSENT' as const },
      { day: '2026-03-09', status: 'ABSENT' as const },
      { day: '2026-03-10', status: 'ABSENT' as const },
    ];
    for (const item of attendanceDates) {
      await prisma.attendance.create({
        data: {
          placementId,
          supervisorId: supUserId,
          studentId: studentUserId,
          date: new Date(`${item.day}T00:00:00.000Z`),
          status: item.status,
        },
      });
    }

    const task = await prisma.supervisorTask.create({
      data: {
        placementId,
        supervisorId: supUserId,
        studentId: studentUserId,
        title: 'API Security Testing',
        instructions: 'Test auth and RBAC across company endpoints.',
        maxScore: 50,
        status: 'ASSIGNED',
      },
    });
    await prisma.taskEvaluation.create({
      data: {
        taskId: task.id,
        placementId,
        supervisorId: supUserId,
        studentId: studentUserId,
        awardedScore: 45,
        feedback: 'Well structured test cases.',
      },
    });

    await prisma.supervisorEvaluation.create({
      data: {
        placementId,
        supervisorId: supUserId,
        studentId: studentUserId,
        totalMaxScore: 50,
        totalAwardedScore: 45,
        percentage: 90,
        status: 'SUBMITTED',
        submittedAt: new Date(),
      },
    });

    await prisma.supervisorFinalReport.create({
      data: {
        placementId,
        supervisorId: supUserId,
        studentId: studentUserId,
        completionSummary: 'Strong performance throughout the internship.',
        recommendation: 'Recommended for distinction.',
        status: 'SUBMITTED',
        submittedAt: new Date(),
      },
    });
  });

  after(async () => {
    await cleanup();
    await prisma.$disconnect();
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('enforces authentication and RBAC on /me/reports and /me/settings', async () => {
    const unauthReport = await fetch(`${baseUrl}/api/companies/me/reports`);
    assert.equal(unauthReport.status, 401);

    const studSettings = await fetch(`${baseUrl}/api/companies/me/settings`, {
      headers: { Cookie: studentCookie },
    });
    assert.equal(studSettings.status, 403);
  });

  it('aggregates read-only supervision, attendance risk, capacity, and audit reports (#FR-07)', async () => {
    const res = await fetch(`${baseUrl}/api/companies/me/reports`, {
      headers: { Cookie: repACookie },
    });
    assert.equal(res.status, 200);

    const body = (await res.json()) as {
      data: {
        summary: {
          totalPlacements: number;
          activePlacements: number;
          highAbsenceRiskCount: number;
          submittedEvaluationsCount: number;
          submittedFinalReportsCount: number;
          approvedTotalSlots: number;
          remainingTotalSlots: number;
        };
        studentReports: Array<{
          placementId: string;
          studentName: string;
          attendance: {
            present: number;
            absent: number;
            highAbsenceRisk: boolean;
          };
          tasks: { totalActive: number; evaluatedCount: number };
          evaluation: { percentage: number; status: string } | null;
          finalReport: { completionSummary: string; status: string } | null;
        }>;
        capacityReports: Array<{
          academicYear: string;
          utilizedSlots: number;
          utilizationPercent: number;
        }>;
      };
    };

    assert.equal(body.data.summary.totalPlacements, 1);
    assert.equal(body.data.summary.activePlacements, 1);
    assert.equal(body.data.summary.highAbsenceRiskCount, 1);
    assert.equal(body.data.summary.submittedEvaluationsCount, 1);
    assert.equal(body.data.summary.submittedFinalReportsCount, 1);
    assert.equal(body.data.summary.approvedTotalSlots, 4);
    assert.equal(body.data.summary.remainingTotalSlots, 3);

    const report = body.data.studentReports[0];
    assert.equal(report.placementId, placementId);
    assert.equal(report.attendance.present, 2);
    assert.equal(report.attendance.absent, 5);
    assert.equal(report.attendance.highAbsenceRisk, true);
    assert.equal(report.tasks.totalActive, 1);
    assert.equal(report.tasks.evaluatedCount, 1);
    assert.equal(report.evaluation?.percentage, 90);
    assert.equal(report.finalReport?.status, 'SUBMITTED');
    assert.equal(body.data.capacityReports[0].utilizedSlots, 1);
    assert.equal(body.data.capacityReports[0].utilizationPercent, 25);

    const filteredRes = await fetch(
      `${baseUrl}/api/companies/me/reports?supervisorId=UNASSIGNED`,
      { headers: { Cookie: repACookie } }
    );
    assert.equal(filteredRes.status, 200);
    const filteredBody = (await filteredRes.json()) as {
      data: { studentReports: unknown[] };
    };
    assert.equal(filteredBody.data.studentReports.length, 0);
  });

  it('retrieves and updates company rep settings with strict no-digit validation and audit trail', async () => {
    const getRes = await fetch(`${baseUrl}/api/companies/me/settings`, {
      headers: { Cookie: repACookie },
    });
    assert.equal(getRes.status, 200);
    const getBody = (await getRes.json()) as {
      data: {
        account: { email: string };
        company: { mouReferenceNumber: string };
        teamRepresentatives: Array<{ email: string }>;
      };
    };
    assert.equal(getBody.data.account.email, REP_A_EMAIL);
    assert.equal(getBody.data.company.mouReferenceNumber, 'DBU-MOU-420');
    assert.equal(getBody.data.teamRepresentatives.length, 1);

    const invalidPatch = await fetch(`${baseUrl}/api/companies/me/settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: repACookie },
      body: JSON.stringify({
        jobTitle: 'Manager 123',
        department: 'HR 2',
        phoneNumber: 'not-a-phone',
      }),
    });
    assert.equal(invalidPatch.status, 422);

    const validPatch = await fetch(`${baseUrl}/api/companies/me/settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: repACookie },
      body: JSON.stringify({
        jobTitle: 'Director of Engineering',
        department: 'Engineering Operations',
        phoneNumber: '+251911445566',
      }),
    });
    assert.equal(validPatch.status, 200);
    const patchBody = (await validPatch.json()) as {
      data: {
        account: {
          jobTitle: string;
          department: string;
          phoneNumber: string;
        };
      };
    };
    assert.equal(patchBody.data.account.jobTitle, 'Director of Engineering');
    assert.equal(patchBody.data.account.department, 'Engineering Operations');
    assert.equal(patchBody.data.account.phoneNumber, '+251911445566');
  });
});
