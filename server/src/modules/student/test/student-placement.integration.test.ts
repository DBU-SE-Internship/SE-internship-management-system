import 'dotenv/config';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import app from '../../../app';
import { prisma } from '../../../config/prisma';
import { auth } from '../../../lib/auth';
import { PORTAL_TYPES, ROLES, USER_STATUSES } from '../../../shared/constants/roles';
import type {
  StudentAssignedMentorDetailsDTO,
  StudentAssignedSupervisorDetailsDTO,
  StudentDashboardSummaryDTO,
  StudentDefenseScheduleDTO,
  StudentPlacementDTO,
  StudentPlacementRunSummaryDTO,
} from '../types';
import { resetStudentStoreForTests, seedStudentTestState } from '../services/student-store';

let server: Server;
let baseUrl = '';

const TEST_PASSWORD = 'PlacementTest@1234';
const TEST_COMPANY_NAME = 'Placement Integration Tech PLC';
const TEST_ROOM_NAME = 'Placement Integration Defense Room A';

const EMAILS = {
  studentA: 'plc.test.student.a@dbu.edu.et',
  studentB: 'plc.test.student.b@dbu.edu.et',
  mentor: 'plc.test.mentor@dbu.edu.et',
  supervisor: 'plc.test.supervisor@example.com',
  deptHead: 'plc.test.dh@dbu.edu.et',
} as const;

const IDS = {
  studentA: '',
  studentB: '',
  mentor: '',
  supervisor: '',
  deptHead: '',
  company: '',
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
  phoneNumber?: string;
  companyId?: string;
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
      phoneNumber: input.phoneNumber ?? null,
      companyId: input.companyId ?? null,
    },
  });

  return created.user.id;
}

async function loginInsider(email: string): Promise<string> {
  const res = await fetch(`${baseUrl}/api/portal-auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: TEST_PASSWORD }),
  });
  assert.equal(res.status, 200, `Expected 200 login for ${email}`);
  return extractSessionCookie(res.headers.getSetCookie());
}

async function cleanupTestRecords(): Promise<void> {
  const users = await prisma.user.findMany({
    where: { email: { in: Object.values(EMAILS) } },
    select: { id: true },
  });
  const userIds = users.map((user) => user.id);

  if (userIds.length > 0) {
    await prisma.defenseSchedule.deleteMany({
      where: { studentId: { in: userIds } },
    });
    await prisma.defenseRoom.deleteMany({
      where: { name: TEST_ROOM_NAME },
    });
    await prisma.placement.deleteMany({
      where: {
        OR: [{ studentId: { in: userIds } }, { assignedById: { in: userIds } }],
      },
    });
    await prisma.studentMentorAssignment.deleteMany({
      where: {
        OR: [{ studentId: { in: userIds } }, { mentorId: { in: userIds } }],
      },
    });
  }

  await prisma.user.deleteMany({
    where: {
      email: { in: Object.values(EMAILS) },
    },
  });
  await prisma.company.deleteMany({
    where: { name: TEST_COMPANY_NAME },
  });
}

describe('Student Placement & Assigned Personnel View (#226-#234)', () => {
  before(async () => {
    resetStudentStoreForTests();
    await cleanupTestRecords();

    server = app.listen(0);
    await new Promise<void>((resolve) => {
      server.once('listening', () => resolve());
    });
    const address = server.address();
    if (!address || typeof address === 'string') {
      throw new Error('Failed to bind test HTTP server.');
    }
    baseUrl = `http://127.0.0.1:${address.port}`;

    const company = await prisma.company.create({
      data: {
        name: TEST_COMPANY_NAME,
        industrySector: 'Cloud & Distributed Systems',
        address: 'Bole Sub-City, Addis Ababa',
        contactEmail: 'placement@techplc.et',
        contactPhone: '+251-11-555-0199',
        website: 'https://techplc.et',
        partnershipStatus: 'ACTIVE',
      },
    });
    IDS.company = company.id;

    IDS.studentA = await createProvisionedUser({
      name: 'Placement Student A',
      email: EMAILS.studentA,
      identifier: 'DBU-PLC-901',
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
    });

    IDS.studentB = await createProvisionedUser({
      name: 'Placement Student B',
      email: EMAILS.studentB,
      identifier: 'DBU-PLC-902',
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
    });

    IDS.mentor = await createProvisionedUser({
      name: 'Abebe Kebede',
      email: EMAILS.mentor,
      identifier: 'STAFF/DBU/SE/099',
      phoneNumber: '+251-91-122-3344',
      role: ROLES.MENTOR,
      portalType: PORTAL_TYPES.INSIDER,
    });

    await prisma.mentorProfile.create({
      data: {
        userId: IDS.mentor,
        title: 'Dr',
        firstName: 'Abebe',
        lastName: 'Kebede',
      },
    });

    IDS.supervisor = await createProvisionedUser({
      name: 'Sara Tadesse',
      email: EMAILS.supervisor,
      identifier: 'SUP-TECHPLC-01',
      phoneNumber: '+251-91-233-4455',
      companyId: IDS.company,
      role: ROLES.SUPERVISOR,
      portalType: PORTAL_TYPES.OUTSIDER,
    });

    IDS.deptHead = await createProvisionedUser({
      name: 'Dept Head Placement Test',
      email: EMAILS.deptHead,
      identifier: 'STAFF/DBU/SE/DH99',
      role: ROLES.DEPARTMENT_HEAD,
      portalType: PORTAL_TYPES.INSIDER,
    });

    COOKIES.studentA = await loginInsider(EMAILS.studentA);
    COOKIES.studentB = await loginInsider(EMAILS.studentB);
    COOKIES.mentor = await loginInsider(EMAILS.mentor);
  });

  after(async () => {
    resetStudentStoreForTests();
    await cleanupTestRecords();
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    await prisma.$disconnect();
  });

  it('returns null on GET /api/student/placement and 404 on assignment letter when no placement exists (#232)', async () => {
    const res = await fetch(`${baseUrl}/api/student/placement`, {
      headers: { Cookie: COOKIES.studentA },
    });
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      success: boolean;
      data: StudentPlacementDTO | null;
    };
    assert.equal(body.success, true);
    assert.equal(body.data, null);

    const letterRes = await fetch(
      `${baseUrl}/api/student/placement/assignment-letter`,
      {
        headers: { Cookie: COOKIES.studentA },
      }
    );
    assert.equal(letterRes.status, 404);
  });

  it('retrieves finalized company, mentor, supervisor details and official PDF letter for owning student (#227-#231)', async () => {
    seedStudentTestState({
      placement: {
        id: 'plc-student-a-001',
        studentId: IDS.studentA,
        companyId: IDS.company,
        mentorId: IDS.mentor,
        supervisorId: IDS.supervisor,
        academicYear: '2026/27',
        startDate: '2026-11-01T00:00:00.000Z',
        endDate: '2027-02-28T00:00:00.000Z',
        status: 'ACTIVE',
        createdAt: '2026-10-25T08:00:00.000Z',
        updatedAt: '2026-10-26T09:00:00.000Z',
      },
    });

    const res = await fetch(`${baseUrl}/api/student/placement`, {
      headers: { Cookie: COOKIES.studentA },
    });
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      success: boolean;
      data: StudentPlacementDTO;
    };
    assert.equal(body.success, true);
    assert.equal(body.data.id, 'plc-student-a-001');
    assert.equal(body.data.studentId, IDS.studentA);
    assert.equal(body.data.status, 'ACTIVE');
    assert.equal(body.data.company.name, TEST_COMPANY_NAME);
    assert.equal(body.data.company.industrySector, 'Cloud & Distributed Systems');
    assert.equal(body.data.company.address, 'Bole Sub-City, Addis Ababa');
    assert.equal(body.data.company.contactEmail, 'placement@techplc.et');
    assert.equal(body.data.company.contactPhone, '+251-11-555-0199');
    assert.equal(
      body.data.assignmentLetterUrl,
      '/api/student/placements/plc-student-a-001/assignment-letter'
    );

    assert.ok(body.data.supervisor);
    assert.equal(body.data.supervisor.fullName, 'Sara Tadesse');
    assert.equal(body.data.supervisor.email, EMAILS.supervisor);
    assert.equal(body.data.supervisor.phoneNumber, '+251-91-233-4455');

    assert.ok(body.data.mentor);
    assert.equal(body.data.mentor.fullName, 'Dr Abebe Kebede');
    assert.equal(body.data.mentor.staffId, 'STAFF/DBU/SE/099');
    assert.equal(body.data.mentor.email, EMAILS.mentor);
    assert.equal(body.data.mentor.phoneNumber, '+251-91-122-3344');

    // Assignment letter download returns a valid PDF document
    const letterRes = await fetch(
      `${baseUrl}${body.data.assignmentLetterUrl}`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(letterRes.status, 200);
    assert.equal(letterRes.headers.get('content-type'), 'application/pdf');
    assert.match(
      letterRes.headers.get('content-disposition') || '',
      /^attachment; filename="SEIMS-Assignment-Letter-/
    );
    const pdfBuffer = Buffer.from(await letterRes.arrayBuffer());
    const pdfText = pdfBuffer.toString('utf8');
    assert.ok(pdfText.startsWith('%PDF-1.4'));
    assert.ok(pdfText.includes(TEST_COMPANY_NAME));
    assert.ok(pdfText.includes('%%EOF'));

    // /placement/assignment-letter alias also streams the PDF
    const aliasLetterRes = await fetch(
      `${baseUrl}/api/student/placement/assignment-letter`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(aliasLetterRes.status, 200);
    assert.equal(aliasLetterRes.headers.get('content-type'), 'application/pdf');
  });

  it('handles missing supervisor and mentor relationships gracefully as null (#229, #230)', async () => {
    seedStudentTestState({
      placement: {
        id: 'plc-student-b-001',
        studentId: IDS.studentB,
        companyId: IDS.company,
        mentorId: null,
        supervisorId: null,
        academicYear: '2026/27',
        startDate: '2026-11-01T00:00:00.000Z',
        endDate: '2027-02-28T00:00:00.000Z',
        status: 'ASSIGNED',
        createdAt: '2026-10-25T08:00:00.000Z',
        updatedAt: '2026-10-26T09:00:00.000Z',
      },
    });

    const res = await fetch(`${baseUrl}/api/student/placement`, {
      headers: { Cookie: COOKIES.studentB },
    });
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      data: StudentPlacementDTO;
    };
    assert.equal(body.data.id, 'plc-student-b-001');
    assert.equal(body.data.status, 'ASSIGNED');
    assert.equal(body.data.supervisor, null);
    assert.equal(body.data.mentor, null);
  });

  it('enforces student-only authorization and prevents accessing another student placement or letter (#233, #234)', async () => {
    // 1. Unauthenticated access rejected with 401
    const unauthRes = await fetch(`${baseUrl}/api/student/placement`);
    assert.equal(unauthRes.status, 401);

    // 2. Non-student role (MENTOR) rejected with 403
    const mentorRes = await fetch(`${baseUrl}/api/student/placement`, {
      headers: { Cookie: COOKIES.mentor },
    });
    assert.equal(mentorRes.status, 403);

    // 3. Passing arbitrary ?studentId query param does NOT expose Student A's placement to Student B
    const arbitraryQueryRes = await fetch(
      `${baseUrl}/api/student/placement?studentId=${encodeURIComponent(IDS.studentA)}`,
      { headers: { Cookie: COOKIES.studentB } }
    );
    assert.equal(arbitraryQueryRes.status, 200);
    const arbitraryBody = (await arbitraryQueryRes.json()) as {
      data: StudentPlacementDTO;
    };
    assert.equal(arbitraryBody.data.studentId, IDS.studentB);
    assert.equal(arbitraryBody.data.id, 'plc-student-b-001');

    // 4. Direct placement lookup by another student's ID denied with 403
    const crossStudentRes = await fetch(
      `${baseUrl}/api/student/placements/plc-student-a-001`,
      { headers: { Cookie: COOKIES.studentB } }
    );
    assert.equal(crossStudentRes.status, 403);

    // 5. Cross-student assignment letter download denied with 403
    const crossLetterRes = await fetch(
      `${baseUrl}/api/student/placements/plc-student-a-001/assignment-letter`,
      { headers: { Cookie: COOKIES.studentB } }
    );
    assert.equal(crossLetterRes.status, 403);

    // 6. Unknown placement ID returns 404
    const notFoundRes = await fetch(
      `${baseUrl}/api/student/placements/plc-does-not-exist`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(notFoundRes.status, 404);
  });

  it('reads persisted PostgreSQL placement, active mentor assignment, company supervisor, defense schedule, and dashboard summary', async () => {
    resetStudentStoreForTests();

    await prisma.studentMentorAssignment.create({
      data: {
        studentId: IDS.studentA,
        mentorId: IDS.mentor,
        assignedById: IDS.deptHead,
        status: 'ACTIVE',
      },
    });

    const dbPlacement = await prisma.placement.create({
      data: {
        studentId: IDS.studentA,
        companyId: IDS.company,
        mentorId: null,
        supervisorId: IDS.supervisor,
        academicYear: '2026',
        startDate: new Date('2026-11-01T00:00:00.000Z'),
        endDate: new Date('2027-02-28T00:00:00.000Z'),
        status: 'ACTIVE',
        assignedById: IDS.deptHead,
      },
    });

    const room = await prisma.defenseRoom.create({
      data: {
        name: TEST_ROOM_NAME,
        buildingLocation: 'Block 402 - Room 12',
        date: new Date('2027-03-10T00:00:00.000Z'),
        sessionWindow: 'Morning Session',
        createdById: IDS.deptHead,
        panelMembers: {
          create: [
            {
              userId: IDS.deptHead,
              panelRole: 'CHAIR',
            },
          ],
        },
      },
    });

    await prisma.defenseSchedule.create({
      data: {
        roomId: room.id,
        studentId: IDS.studentA,
        projectTitle: 'Cloud Internship Final Defense',
        scheduledStartTime: new Date('2027-03-10T09:00:00.000Z'),
        scheduledEndTime: new Date('2027-03-10T09:45:00.000Z'),
        status: 'SCHEDULED',
      },
    });

    // 1. My Placement resolves DB placement, mentor from StudentMentorAssignment, and company supervisor
    const placementRes = await fetch(`${baseUrl}/api/student/placement`, {
      headers: { Cookie: COOKIES.studentA },
    });
    assert.equal(placementRes.status, 200);
    const placementBody = (await placementRes.json()) as {
      data: StudentPlacementDTO;
    };
    assert.equal(placementBody.data.id, dbPlacement.id);
    assert.equal(placementBody.data.company.name, TEST_COMPANY_NAME);
    assert.ok(placementBody.data.mentor);
    assert.equal(placementBody.data.mentor.fullName, 'Dr Abebe Kebede');
    assert.ok(placementBody.data.supervisor);
    assert.equal(placementBody.data.supervisor.fullName, 'Sara Tadesse');

    // 2. Schedule endpoint returns DefenseSchedule + Room + Panel for Student A and [] for Student B
    const scheduleRes = await fetch(`${baseUrl}/api/student/schedule`, {
      headers: { Cookie: COOKIES.studentA },
    });
    assert.equal(scheduleRes.status, 200);
    const scheduleBody = (await scheduleRes.json()) as {
      data: StudentDefenseScheduleDTO[];
    };
    assert.equal(scheduleBody.data.length, 1);
    assert.equal(scheduleBody.data[0].projectTitle, 'Cloud Internship Final Defense');
    assert.equal(scheduleBody.data[0].room.name, TEST_ROOM_NAME);
    assert.equal(scheduleBody.data[0].room.buildingLocation, 'Block 402 - Room 12');
    assert.equal(scheduleBody.data[0].panelMembers.length, 1);
    assert.equal(scheduleBody.data[0].panelMembers[0].panelRole, 'CHAIR');

    const otherScheduleRes = await fetch(`${baseUrl}/api/student/schedule`, {
      headers: { Cookie: COOKIES.studentB },
    });
    assert.equal(otherScheduleRes.status, 200);
    const otherScheduleBody = (await otherScheduleRes.json()) as {
      data: StudentDefenseScheduleDTO[];
    };
    assert.equal(otherScheduleBody.data.length, 0);

    // 3. Dashboard endpoint combines placement, mentor, supervisor, and defense schedules
    const dashboardRes = await fetch(`${baseUrl}/api/student/dashboard`, {
      headers: { Cookie: COOKIES.studentA },
    });
    assert.equal(dashboardRes.status, 200);
    const dashboardBody = (await dashboardRes.json()) as {
      data: StudentDashboardSummaryDTO;
    };
    assert.ok(dashboardBody.data.placement);
    assert.equal(dashboardBody.data.placement.id, dbPlacement.id);
    assert.equal(dashboardBody.data.defenseSchedules.length, 1);
    assert.equal(
      dashboardBody.data.defenseSchedules[0].projectTitle,
      'Cloud Internship Final Defense'
    );

    // 4. Separate tab endpoints: Mentor (even without Placement for Student B), Supervisor, and Run Status
    await prisma.studentMentorAssignment.create({
      data: {
        studentId: IDS.studentB,
        mentorId: IDS.mentor,
        assignedById: IDS.deptHead,
        status: 'ACTIVE',
      },
    });
    const mentorTabBRes = await fetch(`${baseUrl}/api/student/placement/mentor`, {
      headers: { Cookie: COOKIES.studentB },
    });
    assert.equal(mentorTabBRes.status, 200);
    const mentorTabBBody = (await mentorTabBRes.json()) as {
      data: StudentAssignedMentorDetailsDTO;
    };
    assert.ok(mentorTabBBody.data.mentor);
    assert.equal(mentorTabBBody.data.mentor.fullName, 'Dr Abebe Kebede');
    assert.equal(mentorTabBBody.data.source, 'MENTOR_ASSIGNMENT');

    const supervisorTabARes = await fetch(
      `${baseUrl}/api/student/placement/supervisor`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(supervisorTabARes.status, 200);
    const supervisorTabABody = (await supervisorTabARes.json()) as {
      data: StudentAssignedSupervisorDetailsDTO;
    };
    assert.ok(supervisorTabABody.data.supervisor);
    assert.equal(supervisorTabABody.data.supervisor.fullName, 'Sara Tadesse');
    assert.equal(supervisorTabABody.data.company?.name, TEST_COMPANY_NAME);

    const runStatusRes = await fetch(
      `${baseUrl}/api/student/placement/run-status`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(runStatusRes.status, 200);
    const runStatusBody = (await runStatusRes.json()) as {
      data: StudentPlacementRunSummaryDTO | null;
    };
    assert.ok(
      runStatusBody.data === null || typeof runStatusBody.data.id === 'string'
    );
  });
});
