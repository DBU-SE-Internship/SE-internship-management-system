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
import { publishNotification } from '../../../shared/utils/notifications';
import type {
  StudentDashboardSummaryDTO,
  StudentNotificationDTO,
  StudentNotificationsFeedDTO,
} from '../types';

let server: Server;
let baseUrl = '';

const TEST_PASSWORD = 'NotifTest@1234';
const TEST_COMPANY_NAME = 'Notifications Integration Systems PLC';
const TEST_ROOM_NAME = 'Notifications Test Room';

const EMAILS = {
  studentA: 'ntf.test.student.a@dbu.edu.et',
  studentB: 'ntf.test.student.b@dbu.edu.et',
  mentor: 'ntf.test.mentor@dbu.edu.et',
  supervisor: 'ntf.test.supervisor@example.com',
  deptHead: 'ntf.test.dh@dbu.edu.et',
} as const;

const IDS = {
  studentA: '',
  studentB: '',
  mentor: '',
  supervisor: '',
  deptHead: '',
  company: '',
  capacity: '',
  placementA: '',
  room: '',
  firstNotifId: '',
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
      companyId: input.companyId,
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
      ...(input.companyId ? { companyId: input.companyId } : {}),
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
    await prisma.studentDismissedNotification.deleteMany({
      where: { recipientId: { in: userIds } },
    });
    await prisma.notification.deleteMany({
      where: { recipientId: { in: userIds } },
    });
    await prisma.departmentalGrade.deleteMany({
      where: { studentId: { in: userIds } },
    });
    await prisma.appeal.deleteMany({
      where: { studentId: { in: userIds } },
    });
    await prisma.defenseSchedule.deleteMany({
      where: { studentId: { in: userIds } },
    });
    await prisma.defenseRoom.deleteMany({
      where: { createdById: { in: userIds } },
    });
    await prisma.report.deleteMany({
      where: { studentId: { in: userIds } },
    });
    await prisma.task.deleteMany({
      where: { studentId: { in: userIds } },
    });
    await prisma.supervisorTask.deleteMany({
      where: { studentId: { in: userIds } },
    });
    await prisma.placement.deleteMany({
      where: { studentId: { in: userIds } },
    });
    await prisma.internshipApplication.deleteMany({
      where: { studentId: { in: userIds } },
    });
    await prisma.companyCapacity.deleteMany({
      where: { createdById: { in: userIds } },
    });
    await prisma.studentProfile.deleteMany({
      where: { userId: { in: userIds } },
    });
    await prisma.session.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.account.deleteMany({ where: { userId: { in: userIds } } });
  }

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

describe('Student System Notifications (#278-#287)', () => {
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
      name: 'Dr. Notification Head',
      email: EMAILS.deptHead,
      identifier: 'DH-NTF-900',
      role: ROLES.DEPARTMENT_HEAD,
      portalType: PORTAL_TYPES.INSIDER,
    });

    IDS.studentA = await createProvisionedUser({
      name: 'Notif Student A',
      email: EMAILS.studentA,
      identifier: 'DBU1605101',
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
    });

    await prisma.studentProfile.create({
      data: {
        userId: IDS.studentA,
        studentId: 'DBU1605101',
        firstName: 'Notif',
        lastName: 'StudentA',
        department: 'SE',
        program: 'REGULAR',
        batch: '2016',
        enrollmentStatus: 'ACTIVE',
      },
    });

    IDS.studentB = await createProvisionedUser({
      name: 'Notif Student B',
      email: EMAILS.studentB,
      identifier: 'DBU1605102',
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
    });

    IDS.mentor = await createProvisionedUser({
      name: 'Mentor Dawit',
      email: EMAILS.mentor,
      identifier: 'STAFF-NTF-01',
      role: ROLES.MENTOR,
      portalType: PORTAL_TYPES.INSIDER,
    });

    IDS.supervisor = await createProvisionedUser({
      name: 'Supervisor Sara',
      email: EMAILS.supervisor,
      identifier: 'SUP-NTF-01',
      companyId: IDS.company,
      role: ROLES.SUPERVISOR,
      portalType: PORTAL_TYPES.OUTSIDER,
    });

    const capacity = await prisma.companyCapacity.create({
      data: {
        companyId: IDS.company,
        title: 'Backend Engineering Track',
        academicYear: '2026/27',
        totalSlots: 5,
        remainingSlots: 4,
        status: 'APPROVED',
        createdById: IDS.deptHead,
      },
    });
    IDS.capacity = capacity.id;

    await prisma.internshipApplication.create({
      data: {
        studentId: IDS.studentA,
        capacityId: IDS.capacity,
        priority: 1,
        preferredPosition: 'Backend Engineering Track',
        status: 'APPROVED',
        reviewedById: IDS.deptHead,
        reviewedAt: new Date('2026-06-25T10:00:00.000Z'),
      },
    });

    const placementA = await prisma.placement.create({
      data: {
        studentId: IDS.studentA,
        companyId: IDS.company,
        mentorId: IDS.mentor,
        supervisorId: IDS.supervisor,
        assignedById: IDS.deptHead,
        academicYear: '2026/27',
        startDate: new Date('2026-07-01T00:00:00.000Z'),
        endDate: new Date('2026-09-30T00:00:00.000Z'),
        status: 'ACTIVE',
      },
    });
    IDS.placementA = placementA.id;

    await prisma.supervisorTask.create({
      data: {
        placementId: IDS.placementA,
        supervisorId: IDS.supervisor,
        studentId: IDS.studentA,
        taskType: 'TASK',
        title: 'Implement Payment Webhook',
        instructions: 'Verify HMAC signatures on webhook payloads.',
        maxScore: 20,
        status: 'ASSIGNED',
      },
    });

    await prisma.task.create({
      data: {
        placementId: IDS.placementA,
        studentId: IDS.studentA,
        assignedById: IDS.mentor,
        taskType: 'ACADEMIC_REVIEW',
        title: 'Prepare Chapter 2 Architecture Review',
        description: 'Submit component diagram before mentor sync.',
        status: 'PENDING',
      },
    });

    const report = await prisma.report.create({
      data: {
        placementId: IDS.placementA,
        studentId: IDS.studentA,
        reportType: 'WEEKLY',
        weekNumber: 1,
        title: 'Week 1 Progress Report',
        summary: 'Completed onboarding and architecture review.',
        fileUrl: '/api/student/report-files/mock',
        status: 'REVISION_REQUESTED',
        currentVersion: 1,
      },
    });

    await prisma.reportComment.create({
      data: {
        reportId: report.id,
        authorId: IDS.mentor,
        comment: 'Please include API sequence details.',
      },
    });

    const room = await prisma.defenseRoom.create({
      data: {
        name: TEST_ROOM_NAME,
        buildingLocation: 'Block B - Lab 1',
        date: new Date('2026-10-05T00:00:00.000Z'),
        sessionWindow: 'Morning (08:30 - 12:30)',
        createdById: IDS.deptHead,
      },
    });
    IDS.room = room.id;

    const schedule = await prisma.defenseSchedule.create({
      data: {
        roomId: IDS.room,
        studentId: IDS.studentA,
        projectTitle: 'SEIMS Notification Engine',
        scheduledStartTime: new Date('2026-10-05T09:00:00.000Z'),
        scheduledEndTime: new Date('2026-10-05T09:30:00.000Z'),
        status: 'RESCHEDULED',
      },
    });
    assert.ok(schedule.id);

    await prisma.appeal.create({
      data: {
        studentId: IDS.studentA,
        category: 'EVALUATION',
        subject: 'Rubric Score Verification',
        description: 'Requesting verification of rubric weights.',
        status: 'RESOLVED',
        reviewedById: IDS.deptHead,
        resolutionNote: 'Scores verified and updated.',
        resolvedAt: new Date('2026-10-07T11:00:00.000Z'),
      },
    });

    await prisma.departmentalGrade.create({
      data: {
        placementId: IDS.placementA,
        studentId: IDS.studentA,
        supervisorScore: 38,
        supervisorMaxScore: 40,
        mentorScore: 28,
        mentorMaxScore: 30,
        defenseScore: 27,
        defenseMaxScore: 30,
        totalScore: 93,
        totalMaxScore: 100,
        letterGrade: 'A',
        isPublished: true,
        publishedById: IDS.deptHead,
        publishedAt: new Date('2026-10-08T14:00:00.000Z'),
      },
    });

    // Direct cross-module publisher contract (#283) + deduplication check
    const directA = await publishNotification({
      recipientId: IDS.studentA,
      title: 'System Announcement',
      message: 'Final clearance checklist is open.',
      type: 'SYSTEM',
      entityType: 'SYSTEM_ANNOUNCEMENT',
      entityId: 'clearance-2026',
    });
    const directADup = await publishNotification({
      recipientId: IDS.studentA,
      title: 'System Announcement',
      message: 'Final clearance checklist is open.',
      type: 'SYSTEM',
      entityType: 'SYSTEM_ANNOUNCEMENT',
      entityId: 'clearance-2026',
    });
    assert.equal(directADup.id, directA.id);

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

  it('rejects unauthenticated and non-student requests to notification endpoints (#286)', async () => {
    const unauthRes = await fetch(`${baseUrl}/api/student/notifications`);
    assert.equal(unauthRes.status, 401);

    const mentorRes = await fetch(`${baseUrl}/api/student/notifications`, {
      headers: { Cookie: COOKIES.mentor },
    });
    assert.equal(mentorRes.status, 403);
  });

  it('retrieves all supported placement, personnel, task, report, defense, appeal, and system notifications with unread counts (#279, #283, #284, #285)', async () => {
    const res = await fetch(`${baseUrl}/api/student/notifications`, {
      headers: { Cookie: COOKIES.studentA },
    });
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      success: boolean;
      data: StudentNotificationsFeedDTO;
    };
    assert.equal(body.success, true);

    const { items, unreadCount, totalCount } = body.data;
    assert.ok(totalCount >= 11, `Expected >=11 synced notifications, got ${totalCount}`);
    assert.equal(unreadCount, totalCount);

    const entityTypes = new Set(items.map((item) => item.entityType));
    for (const expectedKey of [
      'APPLICATION_DECISION',
      'PLACEMENT_ASSIGNED',
      'MENTOR_ASSIGNED',
      'SUPERVISOR_ASSIGNED',
      'WORKPLACE_TASK_ASSIGNED',
      'ACADEMIC_TASK_ASSIGNED',
      'REPORT_COMMENT',
      'REPORT_STATUS',
      'DEFENSE_SCHEDULED',
      'DEFENSE_UPDATED',
      'APPEAL_STATUS',
      'GRADE_PUBLISHED',
      'SYSTEM_ANNOUNCEMENT',
    ]) {
      assert.ok(
        entityTypes.has(expectedKey),
        `Expected notification for ${expectedKey}`
      );
    }

    IDS.firstNotifId = items[0].id;

    // Filter by category
    const reportFilterRes = await fetch(
      `${baseUrl}/api/student/notifications?type=REPORT`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(reportFilterRes.status, 200);
    const reportFilterBody = (await reportFilterRes.json()) as {
      data: StudentNotificationsFeedDTO;
    };
    assert.ok(reportFilterBody.data.items.length >= 2);
    assert.ok(
      reportFilterBody.data.items.every((item) => item.type === 'REPORT')
    );

    // Dashboard reflects unread count
    const dashRes = await fetch(`${baseUrl}/api/student/dashboard`, {
      headers: { Cookie: COOKIES.studentA },
    });
    assert.equal(dashRes.status, 200);
    const dashBody = (await dashRes.json()) as {
      data: StudentDashboardSummaryDTO;
    };
    assert.equal(dashBody.data.unreadNotificationsCount, unreadCount);
  });

  it('prevents cross-student notification reading or mark-read updates (#286)', async () => {
    const studentBRes = await fetch(`${baseUrl}/api/student/notifications`, {
      headers: { Cookie: COOKIES.studentB },
    });
    assert.equal(studentBRes.status, 200);
    const studentBBody = (await studentBRes.json()) as {
      data: StudentNotificationsFeedDTO;
    };
    assert.equal(studentBBody.data.items.length, 0);
    assert.equal(studentBBody.data.unreadCount, 0);

    const crossPatchRes = await fetch(
      `${baseUrl}/api/student/notifications/${IDS.firstNotifId}/read`,
      {
        method: 'PATCH',
        headers: { Cookie: COOKIES.studentB },
      }
    );
    assert.equal(crossPatchRes.status, 403);
  });

  it('marks individual notification and all notifications as read with timestamps (#281, #282)', async () => {
    const beforeCountRes = await fetch(
      `${baseUrl}/api/student/notifications/unread-count`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(beforeCountRes.status, 200);
    const beforeCount = (
      (await beforeCountRes.json()) as { data: { unreadCount: number } }
    ).data.unreadCount;
    assert.ok(beforeCount > 1);

    // Mark single notification as read
    const singleReadRes = await fetch(
      `${baseUrl}/api/student/notifications/${IDS.firstNotifId}/read`,
      {
        method: 'PATCH',
        headers: { Cookie: COOKIES.studentA },
      }
    );
    assert.equal(singleReadRes.status, 200);
    const singleReadBody = (await singleReadRes.json()) as {
      success: boolean;
      data: { notification: StudentNotificationDTO; unreadCount: number };
    };
    assert.equal(singleReadBody.success, true);
    assert.equal(singleReadBody.data.notification.isRead, true);
    assert.ok(singleReadBody.data.notification.readAt);
    assert.equal(singleReadBody.data.unreadCount, beforeCount - 1);

    // Mark all remaining notifications as read
    const markAllRes = await fetch(
      `${baseUrl}/api/student/notifications/read-all`,
      {
        method: 'PATCH',
        headers: { Cookie: COOKIES.studentA },
      }
    );
    assert.equal(markAllRes.status, 200);
    const markAllBody = (await markAllRes.json()) as {
      success: boolean;
      data: { updatedCount: number; unreadCount: number };
    };
    assert.equal(markAllBody.data.unreadCount, 0);
    assert.equal(markAllBody.data.updatedCount, beforeCount - 1);

    // Verify persistence on reload
    const afterRes = await fetch(`${baseUrl}/api/student/notifications`, {
      headers: { Cookie: COOKIES.studentA },
    });
    assert.equal(afterRes.status, 200);
    const afterBody = (await afterRes.json()) as {
      data: StudentNotificationsFeedDTO;
    };
    assert.equal(afterBody.data.unreadCount, 0);
    assert.ok(
      afterBody.data.items.every((item) => item.isRead && item.readAt !== null)
    );
  });

  it('clears individual and all notifications from page and notifications table without resurrecting on reload', async () => {
    // Cross-student delete rejected with 403
    const crossDeleteRes = await fetch(
      `${baseUrl}/api/student/notifications/${IDS.firstNotifId}`,
      {
        method: 'DELETE',
        headers: { Cookie: COOKIES.studentB },
      }
    );
    assert.equal(crossDeleteRes.status, 403);

    // Clear a single notification
    const clearOneRes = await fetch(
      `${baseUrl}/api/student/notifications/${IDS.firstNotifId}`,
      {
        method: 'DELETE',
        headers: { Cookie: COOKIES.studentA },
      }
    );
    assert.equal(clearOneRes.status, 200);
    const clearOneBody = (await clearOneRes.json()) as {
      data: { deletedId: string; unreadCount: number; totalCount: number };
    };
    assert.equal(clearOneBody.data.deletedId, IDS.firstNotifId);

    const deletedRow = await prisma.notification.findUnique({
      where: { id: IDS.firstNotifId },
    });
    assert.equal(deletedRow, null);

    // Reload feed: cleared notification does not come back
    const afterOneRes = await fetch(`${baseUrl}/api/student/notifications`, {
      headers: { Cookie: COOKIES.studentA },
    });
    assert.equal(afterOneRes.status, 200);
    const afterOneBody = (await afterOneRes.json()) as {
      data: StudentNotificationsFeedDTO;
    };
    assert.ok(
      afterOneBody.data.items.every((item) => item.id !== IDS.firstNotifId)
    );
    assert.equal(afterOneBody.data.totalCount, clearOneBody.data.totalCount);

    // Clear all remaining notifications
    const clearAllRes = await fetch(`${baseUrl}/api/student/notifications`, {
      method: 'DELETE',
      headers: { Cookie: COOKIES.studentA },
    });
    assert.equal(clearAllRes.status, 200);
    const clearAllBody = (await clearAllRes.json()) as {
      data: { deletedCount: number; unreadCount: number; totalCount: number };
    };
    assert.equal(clearAllBody.data.totalCount, 0);
    assert.equal(clearAllBody.data.unreadCount, 0);
    assert.ok(clearAllBody.data.deletedCount > 0);

    const remainingDbCount = await prisma.notification.count({
      where: { recipientId: IDS.studentA },
    });
    assert.equal(remainingDbCount, 0);

    // Reload feed after clearing all: remains empty
    const finalRes = await fetch(`${baseUrl}/api/student/notifications`, {
      headers: { Cookie: COOKIES.studentA },
    });
    assert.equal(finalRes.status, 200);
    const finalBody = (await finalRes.json()) as {
      data: StudentNotificationsFeedDTO;
    };
    assert.equal(finalBody.data.items.length, 0);
    assert.equal(finalBody.data.totalCount, 0);
    assert.equal(finalBody.data.unreadCount, 0);
  });
});
