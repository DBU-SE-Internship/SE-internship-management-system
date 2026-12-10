import 'dotenv/config';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import app from '../../../app';
import { prisma } from '../../../config/prisma';
import { auth } from '../../../lib/auth';
import { PORTAL_TYPES, ROLES, USER_STATUSES } from '../../../shared/constants/roles';
import type {
  StudentAcademicMilestonesDTO,
  StudentDefenseScheduleDTO,
} from '../types';

let server: Server;
let baseUrl = '';

const TEST_PASSWORD = 'ScheduleTest@1234';
const TEST_COMPANY_NAME = 'Schedule Integration Systems PLC';
const TEST_ROOM_A = 'Schedule Test Hall A';
const TEST_ROOM_B = 'Schedule Test Online Room B';

const EMAILS = {
  studentA: 'sch.test.student.a@dbu.edu.et',
  studentB: 'sch.test.student.b@dbu.edu.et',
  mentor: 'sch.test.mentor@dbu.edu.et',
  deptHead: 'sch.test.dh@dbu.edu.et',
} as const;

const IDS = {
  studentA: '',
  studentB: '',
  mentor: '',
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
  const userIds = users.map((user) => user.id);

  if (userIds.length > 0) {
    await prisma.defenseSchedule.deleteMany({
      where: { studentId: { in: userIds } },
    });
    await prisma.defenseRoom.deleteMany({
      where: { name: { in: [TEST_ROOM_A, TEST_ROOM_B] } },
    });
    await prisma.report.deleteMany({
      where: { studentId: { in: userIds } },
    });
    await prisma.placement.deleteMany({
      where: {
        OR: [{ studentId: { in: userIds } }, { assignedById: { in: userIds } }],
      },
    });
  }

  await prisma.user.deleteMany({
    where: { email: { in: Object.values(EMAILS) } },
  });
  await prisma.company.deleteMany({
    where: { name: TEST_COMPANY_NAME },
  });
}

describe('Student Academic Milestones & Defense Schedule (#254-#260)', () => {
  before(async () => {
    await cleanupTestData();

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
        industrySector: 'Software Engineering',
        address: 'Debre Birhan, Ethiopia',
        partnershipStatus: 'ACTIVE',
      },
    });
    IDS.company = company.id;

    IDS.studentA = await createProvisionedUser({
      name: 'Schedule Student A',
      email: EMAILS.studentA,
      identifier: 'DBU-SCH-001',
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
    });

    IDS.studentB = await createProvisionedUser({
      name: 'Schedule Student B',
      email: EMAILS.studentB,
      identifier: 'DBU-SCH-002',
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
    });

    IDS.mentor = await createProvisionedUser({
      name: 'Schedule Mentor',
      email: EMAILS.mentor,
      identifier: 'STAFF-SCH-001',
      role: ROLES.MENTOR,
      portalType: PORTAL_TYPES.INSIDER,
    });

    IDS.deptHead = await createProvisionedUser({
      name: 'Schedule Dept Head',
      email: EMAILS.deptHead,
      identifier: 'STAFF-SCH-DH01',
      role: ROLES.DEPARTMENT_HEAD,
      portalType: PORTAL_TYPES.INSIDER,
    });

    COOKIES.studentA = await login(EMAILS.studentA);
    COOKIES.studentB = await login(EMAILS.studentB);
    COOKIES.mentor = await login(EMAILS.mentor);
  });

  after(async () => {
    await cleanupTestData();
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    await prisma.$disconnect();
  });

  it('enforces auth & STUDENT RBAC and returns empty states before placement/schedule (#255-#260)', async () => {
    const unauthSchedule = await fetch(`${baseUrl}/api/student/schedule`);
    assert.equal(unauthSchedule.status, 401);

    const mentorMilestones = await fetch(
      `${baseUrl}/api/student/schedule/milestones`,
      { headers: { Cookie: COOKIES.mentor } }
    );
    assert.equal(mentorMilestones.status, 403);

    const milestonesRes = await fetch(
      `${baseUrl}/api/student/schedule/milestones`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(milestonesRes.status, 200);
    const milestonesBody = (await milestonesRes.json()) as {
      data: StudentAcademicMilestonesDTO;
    };
    assert.equal(milestonesBody.data.hasPlacement, false);
    assert.deepEqual(milestonesBody.data.milestones, []);

    const scheduleRes = await fetch(`${baseUrl}/api/student/schedule`, {
      headers: { Cookie: COOKIES.studentA },
    });
    assert.equal(scheduleRes.status, 200);
    const scheduleBody = (await scheduleRes.json()) as {
      data: StudentDefenseScheduleDTO[];
    };
    assert.deepEqual(scheduleBody.data, []);

    // Student module is read-only for defense schedules
    const createAttempt = await fetch(`${baseUrl}/api/student/schedule`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: COOKIES.studentA,
      },
      body: JSON.stringify({ projectTitle: 'Unauthorized' }),
    });
    assert.equal(createAttempt.status, 404);
  });

  it('retrieves academic milestones, defense schedule, rescheduling updates, and enforces isolation (#255-#260)', async () => {
    const placement = await prisma.placement.create({
      data: {
        studentId: IDS.studentA,
        companyId: IDS.company,
        academicYear: '2026',
        startDate: new Date('2026-10-01T00:00:00.000Z'),
        endDate: new Date('2027-01-31T00:00:00.000Z'),
        status: 'ACTIVE',
        assignedById: IDS.deptHead,
      },
    });

    await prisma.report.create({
      data: {
        studentId: IDS.studentA,
        placementId: placement.id,
        reportType: 'INTERIM',
        title: 'Interim Internship Report',
        summary: 'Completed API and database integration deliverables.',
        fileUrl: '/uploads/interim-test.pdf',
        fileName: 'interim-test.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 1024,
        status: 'APPROVED',
      },
    });

    const roomA = await prisma.defenseRoom.create({
      data: {
        name: TEST_ROOM_A,
        buildingLocation: 'Engineering Block 2, Room 204',
        date: new Date('2027-02-10T00:00:00.000Z'),
        sessionWindow: 'Morning Session',
        createdById: IDS.deptHead,
        panelMembers: {
          create: [
            { userId: IDS.deptHead, panelRole: 'CHAIR' },
            { userId: IDS.mentor, panelRole: 'MEMBER' },
          ],
        },
      },
    });

    const roomB = await prisma.defenseRoom.create({
      data: {
        name: TEST_ROOM_B,
        buildingLocation: 'https://meet.google.com/dbu-se-defense-room',
        date: new Date('2027-02-14T00:00:00.000Z'),
        sessionWindow: 'Afternoon Session',
        createdById: IDS.deptHead,
        panelMembers: {
          create: [{ userId: IDS.deptHead, panelRole: 'CHAIR' }],
        },
      },
    });

    const schedule = await prisma.defenseSchedule.create({
      data: {
        roomId: roomA.id,
        studentId: IDS.studentA,
        projectTitle: 'SEIMS Student Portal Defense',
        scheduledStartTime: new Date('2027-02-10T09:00:00.000Z'),
        scheduledEndTime: new Date('2027-02-10T09:40:00.000Z'),
        status: 'SCHEDULED',
      },
    });

    // 1. Academic milestones reflect start/end dates, interim/final deadlines & report completion
    const milestonesRes = await fetch(
      `${baseUrl}/api/student/schedule/milestones`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(milestonesRes.status, 200);
    const milestonesBody = (await milestonesRes.json()) as {
      data: StudentAcademicMilestonesDTO;
    };
    assert.equal(milestonesBody.data.hasPlacement, true);
    assert.equal(milestonesBody.data.companyName, TEST_COMPANY_NAME);
    assert.equal(
      milestonesBody.data.internshipStartDate,
      '2026-10-01T00:00:00.000Z'
    );
    assert.equal(
      milestonesBody.data.internshipEndDate,
      '2027-01-31T00:00:00.000Z'
    );
    assert.ok(milestonesBody.data.interimReportDeadline);
    assert.ok(milestonesBody.data.finalReportDeadline);
    assert.equal(milestonesBody.data.interimReportStatus, 'APPROVED');
    assert.equal(milestonesBody.data.finalReportStatus, null);
    assert.equal(milestonesBody.data.milestones.length, 5);

    // 2. Defense schedule retrieval returns room, physical location, time, status, and panel
    const listRes = await fetch(`${baseUrl}/api/student/schedule`, {
      headers: { Cookie: COOKIES.studentA },
    });
    assert.equal(listRes.status, 200);
    const listBody = (await listRes.json()) as {
      data: StudentDefenseScheduleDTO[];
    };
    assert.equal(listBody.data.length, 1);
    assert.equal(listBody.data[0].id, schedule.id);
    assert.equal(listBody.data[0].room.name, TEST_ROOM_A);
    assert.equal(
      listBody.data[0].room.buildingLocation,
      'Engineering Block 2, Room 204'
    );
    assert.equal(listBody.data[0].meetingLink, null);
    assert.equal(listBody.data[0].status, 'SCHEDULED');
    assert.equal(listBody.data[0].panelMembers.length, 2);

    // 3. Rescheduling updates in DB reflect immediately on Student API (including meetingLink)
    await prisma.defenseSchedule.update({
      where: { id: schedule.id },
      data: {
        roomId: roomB.id,
        scheduledStartTime: new Date('2027-02-14T14:00:00.000Z'),
        scheduledEndTime: new Date('2027-02-14T14:45:00.000Z'),
        status: 'RESCHEDULED',
      },
    });

    const rescheduledRes = await fetch(
      `${baseUrl}/api/student/schedule/${schedule.id}`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(rescheduledRes.status, 200);
    const rescheduledBody = (await rescheduledRes.json()) as {
      data: StudentDefenseScheduleDTO;
    };
    assert.equal(rescheduledBody.data.status, 'RESCHEDULED');
    assert.equal(rescheduledBody.data.statusLabel, 'Rescheduled');
    assert.equal(rescheduledBody.data.room.name, TEST_ROOM_B);
    assert.equal(
      rescheduledBody.data.meetingLink,
      'https://meet.google.com/dbu-se-defense-room'
    );
    assert.equal(
      rescheduledBody.data.scheduledStartTime,
      '2027-02-14T14:00:00.000Z'
    );

    // 4. Student B cannot view Student A's schedule directly or via ?studentId= query override
    const studentBListRes = await fetch(
      `${baseUrl}/api/student/schedule?studentId=${encodeURIComponent(IDS.studentA)}`,
      { headers: { Cookie: COOKIES.studentB } }
    );
    assert.equal(studentBListRes.status, 200);
    const studentBListBody = (await studentBListRes.json()) as {
      data: StudentDefenseScheduleDTO[];
    };
    assert.deepEqual(studentBListBody.data, []);

    const crossStudentRes = await fetch(
      `${baseUrl}/api/student/schedule/${schedule.id}`,
      { headers: { Cookie: COOKIES.studentB } }
    );
    assert.equal(crossStudentRes.status, 403);

    const notFoundRes = await fetch(
      `${baseUrl}/api/student/schedule/sch-does-not-exist`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(notFoundRes.status, 404);
  });
});
