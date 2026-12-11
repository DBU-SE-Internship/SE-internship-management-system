import { prisma } from '../../config/prisma';
import { getMentorAttendanceOverview } from './mentor-attendance.service';
import { listMentorDefenseSchedules } from './mentor-defense.service';
import {
  getMentorReadNotificationIds,
  markMentorNotificationsRead,
} from './mentor-notifications.store';
import { listMentorReports } from './mentor-reports.service';
import { getStudentProgressOverview } from './mentor.service';
import type {
  MentorNotificationItemDTO,
  MentorNotificationsResponseDTO,
} from './mentor.types';
import type { NotificationsQueryDTO } from './mentor.validation';

function buildVisitNotification(visit: {
  id: string;
  studentId: string;
  student: { name: string };
  company: { name: string };
  status: string;
  scheduledAt: Date;
  respondedAt: Date | null;
  supervisorNote: string | null;
  updatedAt: Date;
}): MentorNotificationItemDTO | null {
  if (visit.status === 'CONFIRMED') {
    return {
      id: `visit-confirmed-${visit.id}`,
      category: 'VISIT',
      severity: 'INFO',
      title: `Visit Confirmed · ${visit.student.name}`,
      message: `Supervisor at ${visit.company.name} confirmed the supervision visit scheduled for ${visit.scheduledAt.toLocaleDateString()}.`,
      studentId: visit.studentId,
      studentName: visit.student.name,
      actionHref: '/mentor/visits',
      actionLabel: 'View Visits',
      createdAt: (visit.respondedAt ?? visit.updatedAt).toISOString(),
      isRead: false,
    };
  }

  if (visit.status === 'RESCHEDULE_REQUESTED') {
    return {
      id: `visit-reschedule-${visit.id}`,
      category: 'VISIT',
      severity: 'ACTION_REQUIRED',
      title: `Reschedule Requested · ${visit.student.name}`,
      message:
        visit.supervisorNote?.trim() ||
        `Supervisor at ${visit.company.name} requested to reschedule the supervision visit.`,
      studentId: visit.studentId,
      studentName: visit.student.name,
      actionHref: '/mentor/visits',
      actionLabel: 'Reschedule Visit',
      createdAt: (visit.respondedAt ?? visit.updatedAt).toISOString(),
      isRead: false,
    };
  }

  if (visit.status === 'CANCELLED') {
    return {
      id: `visit-cancelled-${visit.id}`,
      category: 'VISIT',
      severity: 'WARNING',
      title: `Visit Cancelled · ${visit.student.name}`,
      message: `Supervision visit at ${visit.company.name} was cancelled.`,
      studentId: visit.studentId,
      studentName: visit.student.name,
      actionHref: '/mentor/visits',
      actionLabel: 'View Visits',
      createdAt: visit.updatedAt.toISOString(),
      isRead: false,
    };
  }

  const hoursUntil = (visit.scheduledAt.getTime() - Date.now()) / (1000 * 60 * 60);
  if (visit.status === 'SCHEDULED' && hoursUntil > 0 && hoursUntil <= 48) {
    return {
      id: `visit-upcoming-${visit.id}`,
      category: 'VISIT',
      severity: 'INFO',
      title: `Upcoming Visit · ${visit.student.name}`,
      message: `Supervision visit at ${visit.company.name} is coming up on ${visit.scheduledAt.toLocaleString()}.`,
      studentId: visit.studentId,
      studentName: visit.student.name,
      actionHref: '/mentor/visits',
      actionLabel: 'View Visit',
      createdAt: visit.updatedAt.toISOString(),
      isRead: false,
    };
  }

  return null;
}

export async function listMentorNotifications(
  mentorId: string,
  query: Partial<NotificationsQueryDTO> = {}
): Promise<MentorNotificationsResponseDTO> {
  const [reports, attendance, visits, unreadMessages, progressItems, defenseRooms, readIds] =
    await Promise.all([
      listMentorReports(mentorId, {}),
      getMentorAttendanceOverview(mentorId, {}),
      prisma.supervisionVisit.findMany({
        where: { mentorId },
        include: {
          student: { select: { name: true } },
          placement: { include: { company: { select: { name: true } } } },
        },
        orderBy: { updatedAt: 'desc' },
        take: 25,
      }),
      prisma.directMessage.findMany({
        where: {
          isRead: false,
          deletedForAllAt: null,
          senderId: { not: mentorId },
          conversation: {
            OR: [{ participantOneId: mentorId }, { participantTwoId: mentorId }],
          },
        },
        include: {
          sender: { select: { id: true, name: true, role: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
      getStudentProgressOverview(mentorId, {}),
      listMentorDefenseSchedules(mentorId),
      getMentorReadNotificationIds(mentorId),
    ]);

  const items: MentorNotificationItemDTO[] = [];

  // 1. Report notifications (pending review or ready to forward)
  for (const r of reports) {
    if (r.status === 'SUBMITTED') {
      items.push({
        id: `report-submitted-${r.id}`,
        category: 'REPORT',
        severity: 'ACTION_REQUIRED',
        title: `${r.category === 'FINAL' ? 'Final Report' : 'Weekly Report'} Pending Review`,
        message: `${r.studentName} (${r.studentIdentifier}) submitted "${r.title}" from ${r.companyName}.`,
        studentId: r.studentId,
        studentName: r.studentName,
        actionHref: '/mentor/reports',
        actionLabel: 'Review Report',
        createdAt: r.submittedAt,
        isRead: false,
      });
    } else if (
      r.category === 'FINAL' &&
      r.digitalSignature &&
      r.status !== 'SUBMITTED_TO_DEPARTMENT'
    ) {
      items.push({
        id: `report-signed-${r.id}`,
        category: 'REPORT',
        severity: 'INFO',
        title: 'Signed Final Report Ready to Send',
        message: `${r.studentName}'s signed final report is ready to submit to the Department Head.`,
        studentId: r.studentId,
        studentName: r.studentName,
        actionHref: '/mentor/reports',
        actionLabel: 'Send to Head',
        createdAt: r.digitalSignature.signedAt ?? r.submittedAt,
        isRead: false,
      });
    }
  }

  // 2. Attendance warning notifications
  for (const s of attendance.summaries) {
    if (s.warningReasons.length > 0) {
      items.push({
        id: `attendance-warning-${s.studentId}-${s.monthly.absent}-${s.monthly.late}`,
        category: 'ATTENDANCE',
        severity: 'WARNING',
        title: `Attendance Alert · ${s.studentName}`,
        message: `${s.warningReasons.join(' · ')} (${s.monthly.attendanceRate}% 30d rate at ${s.companyName}).`,
        studentId: s.studentId,
        studentName: s.studentName,
        actionHref: '/mentor/attendance',
        actionLabel: 'View Attendance',
        createdAt: new Date().toISOString(),
        isRead: false,
      });
    }
  }

  // 3. Supervision visit notifications
  for (const visit of visits) {
    const item = buildVisitNotification({
      ...visit,
      company: { name: visit.placement.company.name },
    });
    if (item) items.push(item);
  }

  // 4. Unread direct message notifications (grouped per sender)
  const latestBySender = new Map<
    string,
    { count: number; latest: (typeof unreadMessages)[number] }
  >();
  for (const msg of unreadMessages) {
    const existing = latestBySender.get(msg.senderId);
    if (!existing) {
      latestBySender.set(msg.senderId, { count: 1, latest: msg });
    } else {
      existing.count += 1;
    }
  }
  for (const [, group] of latestBySender) {
    const msg = group.latest;
    const roleLabel = msg.sender.role === 'SUPERVISOR' ? 'Supervisor' : 'Student';
    items.push({
      id: `message-unread-${msg.id}`,
      category: 'MESSAGE',
      severity: 'ACTION_REQUIRED',
      title:
        group.count > 1
          ? `${group.count} Unread Messages from ${msg.sender.name}`
          : `New Message from ${msg.sender.name} (${roleLabel})`,
      message: msg.content
        ? msg.content.slice(0, 120)
        : msg.attachmentName
          ? `Sent attachment: ${msg.attachmentName}`
          : 'New message received.',
      studentId: msg.sender.role === 'STUDENT' ? msg.senderId : null,
      studentName: msg.sender.role === 'STUDENT' ? msg.sender.name : null,
      actionHref: '/mentor/messages',
      actionLabel: 'Open Chat',
      createdAt: msg.createdAt.toISOString(),
      isRead: false,
    });
  }

  // 5. Student activity / progress alerts
  for (const p of progressItems) {
    if (p.progressStatus !== 'ON_TRACK' && p.flagReason) {
      items.push({
        id: `activity-flag-${p.studentId}-${p.progressStatus}`,
        category: 'ACTIVITY',
        severity: p.progressStatus === 'DELAYED' ? 'WARNING' : 'ACTION_REQUIRED',
        title: `Progress ${p.progressStatus === 'DELAYED' ? 'Delayed' : 'Insufficient'} · ${p.studentName}`,
        message: `${p.flagReason} (${p.companyName}).`,
        studentId: p.studentId,
        studentName: p.studentName,
        actionHref: `/mentor/students/${p.studentId}`,
        actionLabel: 'Inspect Student',
        createdAt: p.lastActivityAt ?? new Date().toISOString(),
        isRead: false,
      });
    }
  }

  // 6. Defense Committee room & schedule assignments
  for (const room of defenseRooms) {
    items.push({
      id: `defense-panel-${room.panelMemberId}`,
      category: 'DEFENSE',
      severity: 'ACTION_REQUIRED',
      title: `Defense Committee Assignment · ${room.roomName}`,
      message: `Assigned as ${room.panelRole} at ${room.buildingLocation} (${new Date(room.date).toLocaleDateString()} · ${room.sessionWindow}) · ${room.schedules.length} student(s) scheduled.`,
      studentId: null,
      studentName: null,
      actionHref: '/mentor/defense',
      actionLabel: 'View Schedule',
      createdAt: room.assignedAt,
      isRead: false,
    });
  }

  const enriched = items
    .map((item) => ({
      ...item,
      isRead: readIds.has(item.id),
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const unreadCount = enriched.filter((item) => !item.isRead).length;
  const totalCount = enriched.length;

  let filtered = enriched;
  if (query.category && query.category !== 'ALL') {
    filtered = filtered.filter((item) => item.category === query.category);
  }
  if (query.unreadOnly) {
    filtered = filtered.filter((item) => !item.isRead);
  }

  return {
    items: filtered,
    unreadCount,
    totalCount,
  };
}

export async function markNotificationAsRead(
  mentorId: string,
  notificationId: string
): Promise<{ notificationId: string; isRead: true }> {
  await markMentorNotificationsRead(mentorId, [notificationId]);
  return { notificationId, isRead: true };
}

export async function markAllMentorNotificationsAsRead(
  mentorId: string
): Promise<{ markedCount: number }> {
  const all = await listMentorNotifications(mentorId, {});
  const unreadIds = all.items.filter((item) => !item.isRead).map((item) => item.id);
  await markMentorNotificationsRead(mentorId, unreadIds);
  return { markedCount: unreadIds.length };
}
