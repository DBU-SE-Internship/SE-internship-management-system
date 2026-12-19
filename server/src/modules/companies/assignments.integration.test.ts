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
let repBCookie = '';
let supA1Cookie = '';
let supA2Cookie = '';
let student1Cookie = '';

const COMP_A_NAME = 'Assignments Test Alpha PLC';
const COMP_A_TIN = 'ASN-TIN-ALPHA-435';
const REP_A_EMAIL = 'rep.alpha@assignments435.et';
const COMP_B_NAME = 'Assignments Test Beta PLC';
const COMP_B_TIN = 'ASN-TIN-BETA-435';
const REP_B_EMAIL = 'rep.beta@assignments435.et';

const SUP_A1_EMAIL = 'sup.a1@assignments435.et';
const SUP_A2_EMAIL = 'sup.a2@assignments435.et';
const SUP_A3_INACTIVE_EMAIL = 'sup.a3@assignments435.et';
const SUP_B_EMAIL = 'sup.b@assignments435.et';

const STUDENT_1_EMAIL = 'student1.assignments435@dbu.edu.et';
const STUDENT_1_ID = 'DBU9910435';
const STUDENT_2_EMAIL = 'student2.assignments435@dbu.edu.et';
const STUDENT_2_ID = 'DBU9920435';
const STUDENT_3_EMAIL = 'student3.assignments435@dbu.edu.et';
const STUDENT_3_ID = 'DBU9930435';
const STUDENT_4_COMPLETED_EMAIL = 'student4.assignments435@dbu.edu.et';
const STUDENT_4_ID = 'DBU9940435';
const STUDENT_B_EMAIL = 'studentb.assignments435@dbu.edu.et';
const STUDENT_B_ID = 'DBU9950435';

let compAId = '';
let compBId = '';
let supA1UserId = '';
let supA2UserId = '';
let supA3ProfileId = '';
let supA3UserId = '';
let supBUserId = '';

let student1UserId = '';
let placement1Id = '';
let placement2Id = '';
let placement3Id = '';
let placementCompletedId = '';
let placementBId = '';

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
    await prisma.supervisorAssignmentNotification.deleteMany({
      where: { placementId: { in: placementIds } },
    });
    await prisma.studentSupervisorAssignment.deleteMany({
      where: { placementId: { in: placementIds } },
    });
    await prisma.placementHistory.deleteMany({
      where: { placementId: { in: placementIds } },
    });
    await prisma.placement.deleteMany({
      where: { id: { in: placementIds } },
    });
  }

  await prisma.industrySupervisorProfile.deleteMany({
    where: { company: { name: { in: [COMP_A_NAME, COMP_B_NAME] } } },
  });

  await prisma.company.deleteMany({
    where: { name: { in: [COMP_A_NAME, COMP_B_NAME] } },
  });

  await prisma.user.deleteMany({
    where: {
      email: {
        in: [
          REP_A_EMAIL,
          REP_B_EMAIL,
          SUP_A1_EMAIL,
          SUP_A2_EMAIL,
          SUP_A3_INACTIVE_EMAIL,
          SUP_B_EMAIL,
          STUDENT_1_EMAIL,
          STUDENT_2_EMAIL,
          STUDENT_3_EMAIL,
          STUDENT_4_COMPLETED_EMAIL,
          STUDENT_B_EMAIL,
        ],
      },
    },
  });
}

async function setupVerifiedCompany(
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
      specificAddress: 'Bole Street 22',
      repFirstName: 'Assign',
      repLastName: 'Rep',
      repEmail,
    }),
  });
  assert.equal(regRes.status, 201);
  const regBody = (await regRes.json()) as { data: { company: { id: string } } };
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
      newPassword: 'RepPassword@1234',
      confirmPassword: 'RepPassword@1234',
    }),
  });
  assert.equal(pwRes.status, 200);
  repCookie = extractSessionCookie(pwRes.headers.getSetCookie());

  const completeRes = await fetch(
    `${baseUrl}/api/companies/me/complete-profile`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: repCookie },
      body: JSON.stringify({
        name: companyName,
        tinNumber,
        industrySector: 'Software Engineering',
        city: 'Addis Ababa',
        region: 'Addis Ababa',
        address: 'Bole Street 22',
        website: 'https://assignments435.et',
        contactEmail: repEmail,
        contactPhone: '+251911223344',
      }),
    }
  );
  assert.equal(completeRes.status, 200);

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

  return { companyId, repCookie };
}

async function registerAndActivateSupervisor(
  repCookie: string,
  fullName: string,
  corporateEmail: string,
  technicalPosition: string,
  department: string
): Promise<{ profileId: string; userId: string; cookie: string }> {
  const res = await fetch(`${baseUrl}/api/companies/me/supervisors`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: repCookie },
    body: JSON.stringify({
      fullName,
      corporateEmail,
      technicalPosition,
      department,
    }),
  });
  assert.equal(res.status, 201);
  const body = (await res.json()) as {
    data: { supervisor: { id: string; userId: string } };
  };

  const loginRes = await fetch(`${baseUrl}/api/portal-auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: corporateEmail,
      password: 'Supervisor@1234',
    }),
  });
  assert.equal(loginRes.status, 200);
  let cookie = extractSessionCookie(loginRes.headers.getSetCookie());

  const pwRes = await fetch(`${baseUrl}/api/portal-auth/change-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({
      currentPassword: 'Supervisor@1234',
      newPassword: 'SupPassword@1234',
      confirmPassword: 'SupPassword@1234',
    }),
  });
  assert.equal(pwRes.status, 200);
  cookie = extractSessionCookie(pwRes.headers.getSetCookie());

  return {
    profileId: body.data.supervisor.id,
    userId: body.data.supervisor.userId,
    cookie,
  };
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
      batch: '2016',
      enrollmentStatus: 'ACTIVE',
      cgpa: 3.6,
    }),
  });
  assert.equal(res.status, 201);
  const studentUser = await prisma.user.findUniqueOrThrow({
    where: { email },
    select: { id: true },
  });
  return studentUser.id;
}

describe('FR-06 Student–Supervisor Assignment Management (#421–#435)', () => {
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

    const dhUser = await prisma.user.findUniqueOrThrow({
      where: { email: dhEmail },
      select: { id: true },
    });
    dhUserId = dhUser.id;

    const compA = await setupVerifiedCompany(
      COMP_A_NAME,
      COMP_A_TIN,
      REP_A_EMAIL
    );
    compAId = compA.companyId;
    repACookie = compA.repCookie;

    const compB = await setupVerifiedCompany(
      COMP_B_NAME,
      COMP_B_TIN,
      REP_B_EMAIL
    );
    compBId = compB.companyId;
    repBCookie = compB.repCookie;

    const supA1 = await registerAndActivateSupervisor(
      repACookie,
      'Meron Tadesse',
      SUP_A1_EMAIL,
      'Lead Backend Engineer',
      'Platform Engineering'
    );
    supA1UserId = supA1.userId;
    supA1Cookie = supA1.cookie;

    const supA2 = await registerAndActivateSupervisor(
      repACookie,
      'Yonas Alemu',
      SUP_A2_EMAIL,
      'Cloud Architect',
      'Cloud Infrastructure'
    );
    supA2UserId = supA2.userId;
    supA2Cookie = supA2.cookie;

    const supA3 = await registerAndActivateSupervisor(
      repACookie,
      'Inactive Supervisor',
      SUP_A3_INACTIVE_EMAIL,
      'QA Lead',
      'Quality Engineering'
    );
    supA3ProfileId = supA3.profileId;
    supA3UserId = supA3.userId;

    const deactRes = await fetch(
      `${baseUrl}/api/companies/me/supervisors/${supA3ProfileId}/deactivate`,
      { method: 'PATCH', headers: { Cookie: repACookie } }
    );
    assert.equal(deactRes.status, 200);

    const supB = await registerAndActivateSupervisor(
      repBCookie,
      'Other Company Supervisor',
      SUP_B_EMAIL,
      'Tech Lead',
      'Engineering'
    );
    supBUserId = supB.userId;

    student1UserId = await provisionStudent(
      STUDENT_1_ID,
      'Tigist',
      'Mekonnen',
      STUDENT_1_EMAIL
    );
    const s2Id = await provisionStudent(
      STUDENT_2_ID,
      'Bereket',
      'Haile',
      STUDENT_2_EMAIL
    );
    const s3Id = await provisionStudent(
      STUDENT_3_ID,
      'Rahel',
      'Solomon',
      STUDENT_3_EMAIL
    );
    const s4Id = await provisionStudent(
      STUDENT_4_ID,
      'Completed',
      'Student',
      STUDENT_4_COMPLETED_EMAIL
    );
    const sBId = await provisionStudent(
      STUDENT_B_ID,
      'External',
      'Student',
      STUDENT_B_EMAIL
    );

    const stud1Login = await fetch(`${baseUrl}/api/portal-auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: STUDENT_1_EMAIL,
        password: 'Student@1234',
      }),
    });
    assert.equal(stud1Login.status, 200);
    student1Cookie = extractSessionCookie(stud1Login.headers.getSetCookie());

    const studPwRes = await fetch(`${baseUrl}/api/portal-auth/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: student1Cookie },
      body: JSON.stringify({
        currentPassword: 'Student@1234',
        newPassword: 'StudentPass@1234',
        confirmPassword: 'StudentPass@1234',
      }),
    });
    assert.equal(studPwRes.status, 200);
    student1Cookie = extractSessionCookie(studPwRes.headers.getSetCookie());

    const startDate = new Date('2026-03-01T00:00:00.000Z');
    const endDate = new Date('2026-06-30T00:00:00.000Z');

    const [p1, p2, p3, p4, pB] = await Promise.all([
      prisma.placement.create({
        data: {
          studentId: student1UserId,
          companyId: compAId,
          academicYear: '2026/27',
          startDate,
          endDate,
          status: 'ACTIVE',
          assignedById: dhUserId,
        },
      }),
      prisma.placement.create({
        data: {
          studentId: s2Id,
          companyId: compAId,
          academicYear: '2026/27',
          startDate,
          endDate,
          status: 'ASSIGNED',
          assignedById: dhUserId,
        },
      }),
      prisma.placement.create({
        data: {
          studentId: s3Id,
          companyId: compAId,
          academicYear: '2026/27',
          startDate,
          endDate,
          status: 'ACTIVE',
          assignedById: dhUserId,
        },
      }),
      prisma.placement.create({
        data: {
          studentId: s4Id,
          companyId: compAId,
          academicYear: '2026/27',
          startDate,
          endDate,
          status: 'COMPLETED',
          assignedById: dhUserId,
        },
      }),
      prisma.placement.create({
        data: {
          studentId: sBId,
          companyId: compBId,
          academicYear: '2026/27',
          startDate,
          endDate,
          status: 'ACTIVE',
          assignedById: dhUserId,
        },
      }),
    ]);

    placement1Id = p1.id;
    placement2Id = p2.id;
    placement3Id = p3.id;
    placementCompletedId = p4.id;
    placementBId = pB.id;
  });

  after(async () => {
    await cleanup();
    await prisma.$disconnect();
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('enforces eligibility, company isolation, and validation on individual assignment (#422, #429)', async () => {
    // Reject digits in technicalArea
    const invalidArea = await fetch(`${baseUrl}/api/companies/me/assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: repACookie },
      body: JSON.stringify({
        placementId: placement1Id,
        supervisorId: supA1UserId,
        technicalArea: 'Backend 2',
      }),
    });
    assert.equal(invalidArea.status, 422);

    // Reject inactive/deactivated supervisor
    const inactiveSup = await fetch(`${baseUrl}/api/companies/me/assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: repACookie },
      body: JSON.stringify({
        placementId: placement1Id,
        supervisorId: supA3UserId,
        technicalArea: 'Quality Engineering',
      }),
    });
    assert.equal(inactiveSup.status, 400);

    // Reject cross-company supervisor
    const crossSup = await fetch(`${baseUrl}/api/companies/me/assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: repACookie },
      body: JSON.stringify({
        placementId: placement1Id,
        supervisorId: supBUserId,
      }),
    });
    assert.equal(crossSup.status, 403);

    // Reject cross-company student placement
    const crossStudent = await fetch(
      `${baseUrl}/api/companies/me/assignments`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          placementId: placementBId,
          supervisorId: supA1UserId,
        }),
      }
    );
    assert.equal(crossStudent.status, 403);

    // Reject COMPLETED placement
    const completedRes = await fetch(
      `${baseUrl}/api/companies/me/assignments`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          placementId: placementCompletedId,
          supervisorId: supA1UserId,
        }),
      }
    );
    assert.equal(completedRes.status, 400);
  });

  it('creates individual assignment, prevents duplicates, notifies supervisor, and updates student & supervisor dashboards (#422, #430-#432)', async () => {
    const res = await fetch(`${baseUrl}/api/companies/me/assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: repACookie },
      body: JSON.stringify({
        placementId: placement1Id,
        supervisorId: supA1UserId,
        technicalArea: 'Backend Engineering',
      }),
    });
    assert.equal(res.status, 201);

    const body = (await res.json()) as {
      data: {
        id: string;
        status: string;
        supervisorId: string;
        technicalArea: string;
      };
    };
    assert.equal(body.data.status, 'ACTIVE');
    assert.equal(body.data.supervisorId, supA1UserId);
    assert.equal(body.data.technicalArea, 'Backend Engineering');

    // Duplicate active assignment rejected via API with 409
    const dupRes = await fetch(`${baseUrl}/api/companies/me/assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: repACookie },
      body: JSON.stringify({
        placementId: placement1Id,
        supervisorId: supA2UserId,
      }),
    });
    assert.equal(dupRes.status, 409);

    // DB partial unique index enforces at most one ACTIVE row per placement
    await assert.rejects(
      prisma.studentSupervisorAssignment.create({
        data: {
          placementId: placement1Id,
          studentId: student1UserId,
          supervisorId: supA2UserId,
          companyId: compAId,
          assignedById: dhUserId,
          academicYear: '2026/27',
          status: 'ACTIVE',
        },
      })
    );

    // Supervisor A1 sees notification
    const supNotifRes = await fetch(
      `${baseUrl}/api/supervisor/notifications?category=ASSIGNMENT`,
      { headers: { Cookie: supA1Cookie } }
    );
    assert.equal(supNotifRes.status, 200);
    const supNotifBody = (await supNotifRes.json()) as {
      data: { items: Array<{ type: string; entityId: string }> };
    };
    assert.equal(supNotifBody.data.items.length, 1);
    assert.equal(supNotifBody.data.items[0].type, 'STUDENT_ASSIGNED_TO_SUPERVISOR');

    // Supervisor A1 sees student in supervisor module
    const supStudentsRes = await fetch(`${baseUrl}/api/supervisor/students`, {
      headers: { Cookie: supA1Cookie },
    });
    assert.equal(supStudentsRes.status, 200);
    const supStudentsBody = (await supStudentsRes.json()) as {
      data: Array<{ studentId: string }>;
    };
    assert.ok(supStudentsBody.data.some((s) => s.studentId === student1UserId));

    // Student 1 sees assigned supervisor on student dashboard
    const studPlacementRes = await fetch(
      `${baseUrl}/api/student/placement`,
      { headers: { Cookie: student1Cookie } }
    );
    assert.equal(studPlacementRes.status, 200);
    const studPlacementBody = (await studPlacementRes.json()) as {
      data: {
        supervisor: {
          id: string;
          fullName: string;
          technicalPosition?: string | null;
        } | null;
      };
    };
    assert.equal(studPlacementBody.data.supervisor?.id, supA1UserId);
    assert.equal(studPlacementBody.data.supervisor?.fullName, 'Meron Tadesse');
  });

  it('supports atomic group assignment and rolls back on invalid batch items (#423, #429)', async () => {
    // Mixed valid + already-assigned batch must fail completely without assigning placement2
    const invalidBatch = await fetch(
      `${baseUrl}/api/companies/me/assignments/group`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          placementIds: [placement2Id, placement1Id],
          supervisorId: supA1UserId,
          technicalArea: 'Distributed Systems',
        }),
      }
    );
    assert.equal(invalidBatch.status, 409);

    const p2Active = await prisma.studentSupervisorAssignment.count({
      where: { placementId: placement2Id, status: 'ACTIVE' },
    });
    assert.equal(p2Active, 0);

    // Valid group assignment for placement2 + placement3
    const validBatch = await fetch(
      `${baseUrl}/api/companies/me/assignments/group`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          placementIds: [placement2Id, placement3Id],
          supervisorId: supA1UserId,
          technicalArea: 'Distributed Systems',
        }),
      }
    );
    assert.equal(validBatch.status, 201);
    const batchBody = (await validBatch.json()) as {
      data: { assignedCount: number; groupBatchKey: string };
    };
    assert.equal(batchBody.data.assignedCount, 2);
    assert.ok(batchBody.data.groupBatchKey.startsWith('grp_'));
  });

  it('lists assignments cleanly by company, supervisor, and student while blocking cross-company reads (#424-#426)', async () => {
    const listRes = await fetch(`${baseUrl}/api/companies/me/assignments`, {
      headers: { Cookie: repACookie },
    });
    assert.equal(listRes.status, 200);
    const listBody = (await listRes.json()) as {
      data: {
        items: unknown[];
        summary: { totalActive: number; unassignedPlacementsCount: number };
      };
    };
    assert.equal(listBody.data.summary.totalActive, 3);
    assert.equal(listBody.data.summary.unassignedPlacementsCount, 0);

    const bySupRes = await fetch(
      `${baseUrl}/api/companies/me/assignments/by-supervisor/${supA1UserId}`,
      { headers: { Cookie: repACookie } }
    );
    assert.equal(bySupRes.status, 200);
    const bySupBody = (await bySupRes.json()) as {
      data: { activeAssignments: unknown[] };
    };
    assert.equal(bySupBody.data.activeAssignments.length, 3);

    const crossSupRes = await fetch(
      `${baseUrl}/api/companies/me/assignments/by-supervisor/${supBUserId}`,
      { headers: { Cookie: repACookie } }
    );
    assert.equal(crossSupRes.status, 403);

    const byStudRes = await fetch(
      `${baseUrl}/api/companies/me/assignments/by-student/${student1UserId}`,
      { headers: { Cookie: repACookie } }
    );
    assert.equal(byStudRes.status, 200);
  });

  it('reassigns student, preserves history & supervision records, notifies replacement supervisor, and updates dashboards (#427-#432)', async () => {
    // Seed supervision task + attendance under Supervisor A1 before reassignment
    const preTask = await prisma.supervisorTask.create({
      data: {
        placementId: placement1Id,
        supervisorId: supA1UserId,
        studentId: student1UserId,
        title: 'API Gateway Spike',
        instructions: 'Design initial gateway spec.',
        maxScore: 20,
      },
    });
    const preAttendance = await prisma.attendance.create({
      data: {
        placementId: placement1Id,
        supervisorId: supA1UserId,
        studentId: student1UserId,
        date: new Date('2026-03-02T00:00:00.000Z'),
        status: 'PRESENT',
      },
    });

    // Reject reassigning to inactive supervisor
    const inactiveReassign = await fetch(
      `${baseUrl}/api/companies/me/assignments/${placement1Id}/reassign`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({ supervisorId: supA3UserId }),
      }
    );
    assert.equal(inactiveReassign.status, 400);

    // Reassign from Supervisor A1 -> Supervisor A2
    const reassignRes = await fetch(
      `${baseUrl}/api/companies/me/assignments/${placement1Id}/reassign`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          supervisorId: supA2UserId,
          technicalArea: 'Cloud Infrastructure',
          reassignmentReason: 'Team restructuring to cloud platform group.',
        }),
      }
    );
    assert.equal(reassignRes.status, 200);

    const reassignBody = (await reassignRes.json()) as {
      data: {
        previousAssignment: { status: string; supervisorId: string; endedAt: string };
        currentAssignment: { status: string; supervisorId: string };
      };
    };
    assert.equal(reassignBody.data.previousAssignment.status, 'ENDED');
    assert.equal(reassignBody.data.previousAssignment.supervisorId, supA1UserId);
    assert.ok(reassignBody.data.previousAssignment.endedAt);
    assert.equal(reassignBody.data.currentAssignment.status, 'ACTIVE');
    assert.equal(reassignBody.data.currentAssignment.supervisorId, supA2UserId);

    // Historical supervision task and attendance remain preserved
    const preservedTask = await prisma.supervisorTask.findUnique({
      where: { id: preTask.id },
    });
    const preservedAttendance = await prisma.attendance.findUnique({
      where: { id: preAttendance.id },
    });
    assert.ok(preservedTask);
    assert.ok(preservedAttendance);

    // History endpoint preserves both ENDED and ACTIVE records
    const histRes = await fetch(
      `${baseUrl}/api/companies/me/assignments/by-student/${student1UserId}`,
      { headers: { Cookie: repACookie } }
    );
    assert.equal(histRes.status, 200);
    const histBody = (await histRes.json()) as {
      data: Array<{
        currentAssignment: { supervisorId: string } | null;
        history: Array<{ status: string; supervisorId: string }>;
      }>;
    };
    assert.equal(histBody.data[0].currentAssignment?.supervisorId, supA2UserId);
    assert.equal(histBody.data[0].history.length, 2);
    assert.ok(
      histBody.data[0].history.some(
        (h) => h.supervisorId === supA1UserId && h.status === 'ENDED'
      )
    );

    // Supervisor A2 receives STUDENT_REASSIGNED_TO_SUPERVISOR notification
    const supA2NotifRes = await fetch(
      `${baseUrl}/api/supervisor/notifications?category=ASSIGNMENT`,
      { headers: { Cookie: supA2Cookie } }
    );
    assert.equal(supA2NotifRes.status, 200);
    const supA2NotifBody = (await supA2NotifRes.json()) as {
      data: { items: Array<{ type: string }> };
    };
    assert.equal(
      supA2NotifBody.data.items[0]?.type,
      'STUDENT_REASSIGNED_TO_SUPERVISOR'
    );

    // Student 1 dashboard immediately shows Supervisor A2 instead of Supervisor A1
    const studUpdatedRes = await fetch(
      `${baseUrl}/api/student/placement`,
      { headers: { Cookie: student1Cookie } }
    );
    assert.equal(studUpdatedRes.status, 200);
    const studUpdatedBody = (await studUpdatedRes.json()) as {
      data: { supervisor: { id: string; fullName: string } | null };
    };
    assert.equal(studUpdatedBody.data.supervisor?.id, supA2UserId);
    assert.equal(studUpdatedBody.data.supervisor?.fullName, 'Yonas Alemu');

    const studSupRes = await fetch(
      `${baseUrl}/api/student/placement/supervisor`,
      { headers: { Cookie: student1Cookie } }
    );
    assert.equal(studSupRes.status, 200);
    const studSupBody = (await studSupRes.json()) as {
      data: { supervisor: { id: string; fullName: string } | null };
    };
    assert.equal(studSupBody.data.supervisor?.id, supA2UserId);

    // Supervisor A2 sees Student 1; Supervisor A1 no longer sees Student 1 actively
    const [supA1StudentsRes, supA2StudentsRes] = await Promise.all([
      fetch(`${baseUrl}/api/supervisor/students`, {
        headers: { Cookie: supA1Cookie },
      }),
      fetch(`${baseUrl}/api/supervisor/students`, {
        headers: { Cookie: supA2Cookie },
      }),
    ]);
    const supA1Students = (await supA1StudentsRes.json()) as {
      data: Array<{ studentId: string }>;
    };
    const supA2Students = (await supA2StudentsRes.json()) as {
      data: Array<{ studentId: string }>;
    };
    assert.equal(
      supA1Students.data.some((s) => s.studentId === student1UserId),
      false
    );
    assert.equal(
      supA2Students.data.some((s) => s.studentId === student1UserId),
      true
    );
  });
});
