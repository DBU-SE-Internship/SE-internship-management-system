import { prisma } from '../../../config/prisma';
import { AppError } from '../../../shared/utils/AppError';
import {
  NOTIFICATION_EVENT_ACTION_ROUTES,
  type NotificationCategoryType,
} from '../../../shared/utils/notifications';
import type {
  StudentNotificationDTO,
  StudentNotificationsFeedDTO,
} from '../types';
import type { NotificationListQueryDTO } from '../validations/notification.validation';

const DEFAULT_ACTION_BY_TYPE: Record<NotificationCategoryType, string> = {
  PLACEMENT: '/student/placement',
  REPORT: '/student/reports',
  TASK: '/student/tasks',
  DEFENSE: '/student/schedule',
  APPEAL: '/student/appeals',
  SYSTEM: '/student/notifications',
};

interface PendingNotificationInsert {
  recipientId: string;
  title: string;
  message: string;
  type: NotificationCategoryType;
  entityType: string;
  entityId: string;
  createdAt: Date;
}

function mapNotificationToDTO(record: {
  id: string;
  recipientId: string;
  title: string;
  message: string;
  type: NotificationCategoryType;
  entityType: string | null;
  entityId: string | null;
  isRead: boolean;
  readAt: Date | null;
  createdAt: Date;
}): StudentNotificationDTO {
  const actionHref =
    (record.entityType
      ? NOTIFICATION_EVENT_ACTION_ROUTES[record.entityType]
      : undefined) ?? DEFAULT_ACTION_BY_TYPE[record.type];

  return {
    id: record.id,
    recipientId: record.recipientId,
    title: record.title,
    message: record.message,
    type: record.type,
    entityType: record.entityType,
    entityId: record.entityId,
    actionHref,
    isRead: record.isRead,
    readAt: record.readAt ? record.readAt.toISOString() : null,
    createdAt: record.createdAt.toISOString(),
  };
}

/**
 * Synchronizes persisted internship events scoped strictly to `studentId`
 * into the `notifications` table (#283, #284, #285) using deterministic
 * `(entityType, entityId)` keys so alerts persist and never duplicate.
 */
async function syncStudentNotificationsFromEvents(
  studentId: string
): Promise<void> {
  const [
    existingKeys,
    dismissedKeys,
    applications,
    placements,
    mentorAssignments,
    workplaceTasks,
    academicTasks,
    reportComments,
    reviewedReports,
    defenseSchedules,
    reviewedAppeals,
    publishedGrades,
  ] = await Promise.all([
    prisma.notification.findMany({
      where: {
        recipientId: studentId,
        entityType: { not: null },
        entityId: { not: null },
      },
      select: { entityType: true, entityId: true },
    }),
    prisma.studentDismissedNotification.findMany({
      where: { recipientId: studentId },
      select: { entityType: true, entityId: true },
    }),
    prisma.internshipApplication.findMany({
      where: {
        studentId,
        status: { in: ['APPROVED', 'REJECTED'] },
      },
      select: {
        id: true,
        status: true,
        reviewedAt: true,
        updatedAt: true,
        capacity: {
          select: {
            title: true,
            company: { select: { name: true } },
          },
        },
      },
    }),
    prisma.placement.findMany({
      where: { studentId },
      select: {
        id: true,
        mentorId: true,
        supervisorId: true,
        createdAt: true,
        updatedAt: true,
        company: { select: { name: true } },
        mentor: { select: { name: true } },
        supervisor: { select: { name: true } },
      },
    }),
    prisma.studentMentorAssignment.findMany({
      where: {
        studentId,
        status: 'ACTIVE',
      },
      select: {
        id: true,
        mentorId: true,
        assignedAt: true,
        mentor: { select: { name: true } },
      },
    }),
    prisma.supervisorTask.findMany({
      where: {
        studentId,
        status: { not: 'CANCELLED' },
      },
      select: {
        id: true,
        title: true,
        taskType: true,
        createdAt: true,
        supervisor: { select: { name: true } },
      },
    }),
    prisma.task.findMany({
      where: { studentId },
      select: {
        id: true,
        title: true,
        taskType: true,
        createdAt: true,
        assignedBy: { select: { name: true } },
      },
    }),
    prisma.reportComment.findMany({
      where: {
        report: { is: { studentId } },
        authorId: { not: studentId },
      },
      select: {
        id: true,
        createdAt: true,
        author: { select: { name: true, role: true } },
        report: { select: { title: true } },
      },
    }),
    prisma.report.findMany({
      where: {
        studentId,
        status: { in: ['REVISION_REQUESTED', 'APPROVED'] },
      },
      select: {
        id: true,
        title: true,
        status: true,
        currentVersion: true,
        updatedAt: true,
      },
    }),
    prisma.defenseSchedule.findMany({
      where: { studentId },
      select: {
        id: true,
        roomId: true,
        projectTitle: true,
        scheduledStartTime: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        room: { select: { name: true } },
      },
    }),
    prisma.appeal.findMany({
      where: {
        studentId,
        status: { in: ['UNDER_REVIEW', 'RESOLVED', 'DISMISSED'] },
      },
      select: {
        id: true,
        subject: true,
        status: true,
        resolvedAt: true,
        updatedAt: true,
      },
    }),
    prisma.departmentalGrade.findMany({
      where: {
        studentId,
        isPublished: true,
      },
      select: {
        id: true,
        letterGrade: true,
        publishedAt: true,
        updatedAt: true,
      },
    }),
  ]);

  const seen = new Set([
    ...existingKeys.map((item) => `${item.entityType}::${item.entityId}`),
    ...dismissedKeys.map((item) => `${item.entityType}::${item.entityId}`),
  ]);
  const candidates: PendingNotificationInsert[] = [];

  const enqueue = (item: Omit<PendingNotificationInsert, 'recipientId'>) => {
    const key = `${item.entityType}::${item.entityId}`;
    if (seen.has(key)) return;
    seen.add(key);
    candidates.push({
      recipientId: studentId,
      ...item,
    });
  };

  for (const app of applications) {
    const approved = app.status === 'APPROVED';
    enqueue({
      title: approved
        ? `Application Approved · ${app.capacity.company.name}`
        : `Application Rejected · ${app.capacity.company.name}`,
      message: approved
        ? `Your internship application for ${app.capacity.title} at ${app.capacity.company.name} was approved.`
        : `Your internship application for ${app.capacity.title} at ${app.capacity.company.name} was not selected.`,
      type: 'PLACEMENT',
      entityType: 'APPLICATION_DECISION',
      entityId: `${app.id}:${app.status}`,
      createdAt: app.reviewedAt ?? app.updatedAt,
    });
  }

  for (const placement of placements) {
    enqueue({
      title: `Official Placement Assigned · ${placement.company.name}`,
      message: `You have been officially placed at ${placement.company.name}. Check My Placement for details and your assignment letter.`,
      type: 'PLACEMENT',
      entityType: 'PLACEMENT_ASSIGNED',
      entityId: placement.id,
      createdAt: placement.createdAt,
    });

    if (placement.mentorId && placement.mentor) {
      enqueue({
        title: 'Academic Mentor Assigned',
        message: `${placement.mentor.name} has been assigned as your Academic Mentor.`,
        type: 'PLACEMENT',
        entityType: 'MENTOR_ASSIGNED',
        entityId: `${placement.id}:${placement.mentorId}`,
        createdAt: placement.updatedAt,
      });
    }

    if (placement.supervisorId && placement.supervisor) {
      enqueue({
        title: 'Industry Supervisor Assigned',
        message: `${placement.supervisor.name} (${placement.company.name}) has been assigned as your Industry Supervisor.`,
        type: 'PLACEMENT',
        entityType: 'SUPERVISOR_ASSIGNED',
        entityId: `${placement.id}:${placement.supervisorId}`,
        createdAt: placement.updatedAt,
      });
    }
  }

  for (const assignment of mentorAssignments) {
    enqueue({
      title: 'Academic Mentor Assigned',
      message: `${assignment.mentor.name} has been assigned as your Academic Mentor.`,
      type: 'PLACEMENT',
      entityType: 'MENTOR_ASSIGNED',
      entityId: `sma:${assignment.id}:${assignment.mentorId}`,
      createdAt: assignment.assignedAt,
    });
  }

  for (const task of workplaceTasks) {
    enqueue({
      title: `New Workplace Task · ${task.title}`,
      message: `${task.supervisor.name} assigned a workplace ${task.taskType === 'PROJECT' ? 'project' : 'task'}: "${task.title}".`,
      type: 'TASK',
      entityType: 'WORKPLACE_TASK_ASSIGNED',
      entityId: task.id,
      createdAt: task.createdAt,
    });
  }

  for (const task of academicTasks) {
    const isWorkplace = task.taskType === 'WORKPLACE';
    enqueue({
      title: `${isWorkplace ? 'New Workplace Task' : 'New Academic Review Task'} · ${task.title}`,
      message: `${task.assignedBy.name} assigned: "${task.title}".`,
      type: 'TASK',
      entityType: isWorkplace
        ? 'WORKPLACE_TASK_ASSIGNED'
        : 'ACADEMIC_TASK_ASSIGNED',
      entityId: `task:${task.id}`,
      createdAt: task.createdAt,
    });
  }

  for (const comment of reportComments) {
    const roleLabel =
      comment.author.role === 'SUPERVISOR'
        ? 'Industry Supervisor'
        : comment.author.role === 'MENTOR'
          ? 'Academic Mentor'
          : 'Reviewer';
    enqueue({
      title: `New Report Feedback · ${comment.report.title}`,
      message: `${comment.author.name} (${roleLabel}) commented on "${comment.report.title}".`,
      type: 'REPORT',
      entityType: 'REPORT_COMMENT',
      entityId: comment.id,
      createdAt: comment.createdAt,
    });
  }

  for (const report of reviewedReports) {
    const approved = report.status === 'APPROVED';
    enqueue({
      title: approved
        ? `Report Approved · ${report.title}`
        : `Revision Requested · ${report.title}`,
      message: approved
        ? `Your report "${report.title}" (v${report.currentVersion}) has been approved.`
        : `Revision has been requested for "${report.title}" (v${report.currentVersion}).`,
      type: 'REPORT',
      entityType: 'REPORT_STATUS',
      entityId: `${report.id}:${report.status}:v${report.currentVersion}`,
      createdAt: report.updatedAt,
    });
  }

  for (const schedule of defenseSchedules) {
    enqueue({
      title: `Defense Scheduled · ${schedule.room.name}`,
      message: `Your defense for "${schedule.projectTitle}" is scheduled in ${schedule.room.name} on ${schedule.scheduledStartTime.toISOString().slice(0, 10)}.`,
      type: 'DEFENSE',
      entityType: 'DEFENSE_SCHEDULED',
      entityId: schedule.id,
      createdAt: schedule.createdAt,
    });

    const isModifiedAfterCreate =
      schedule.status === 'RESCHEDULED' ||
      schedule.updatedAt.getTime() - schedule.createdAt.getTime() > 5000;
    if (isModifiedAfterCreate) {
      enqueue({
        title:
          schedule.status === 'RESCHEDULED'
            ? `Defense Rescheduled · ${schedule.room.name}`
            : `Defense Schedule Updated · ${schedule.room.name}`,
        message: `Your defense schedule for "${schedule.projectTitle}" was updated (${schedule.room.name}, status: ${schedule.status}).`,
        type: 'DEFENSE',
        entityType: 'DEFENSE_UPDATED',
        entityId: `${schedule.id}:${schedule.roomId}:${schedule.scheduledStartTime.toISOString()}:${schedule.status}`,
        createdAt: schedule.updatedAt,
      });
    }
  }

  for (const appeal of reviewedAppeals) {
    enqueue({
      title: `Appeal ${appeal.status.replace('_', ' ')} · ${appeal.subject}`,
      message: `Your appeal "${appeal.subject}" status changed to ${appeal.status}.`,
      type: 'APPEAL',
      entityType: 'APPEAL_STATUS',
      entityId: `${appeal.id}:${appeal.status}`,
      createdAt: appeal.resolvedAt ?? appeal.updatedAt,
    });
  }

  for (const grade of publishedGrades) {
    enqueue({
      title: 'Official Departmental Grades Published',
      message: grade.letterGrade
        ? `Your official internship grade (${grade.letterGrade}) has been published.`
        : 'Your official departmental internship results have been published.',
      type: 'SYSTEM',
      entityType: 'GRADE_PUBLISHED',
      entityId: grade.id,
      createdAt: grade.publishedAt ?? grade.updatedAt,
    });
  }

  if (candidates.length > 0) {
    await prisma.notification.createMany({
      data: candidates,
    });
  }
}

export async function listStudentNotifications(
  studentId: string,
  query: NotificationListQueryDTO = {}
): Promise<StudentNotificationsFeedDTO> {
  await syncStudentNotificationsFromEvents(studentId);

  const whereFilter = {
    recipientId: studentId,
    ...(query.type ? { type: query.type } : {}),
    ...(query.unreadOnly === 'true' ? { isRead: false } : {}),
  };

  const [rows, unreadCount, totalCount] = await Promise.all([
    prisma.notification.findMany({
      where: whereFilter,
      orderBy: [{ createdAt: 'desc' }],
      ...(query.limit ? { take: query.limit } : {}),
    }),
    prisma.notification.count({
      where: { recipientId: studentId, isRead: false },
    }),
    prisma.notification.count({
      where: { recipientId: studentId },
    }),
  ]);

  return {
    items: rows.map(mapNotificationToDTO),
    unreadCount,
    totalCount,
  };
}

export async function getUnreadNotificationCount(
  studentId: string
): Promise<number> {
  await syncStudentNotificationsFromEvents(studentId);
  return prisma.notification.count({
    where: { recipientId: studentId, isRead: false },
  });
}

export async function markStudentNotificationAsRead(
  studentId: string,
  notificationId: string
): Promise<{
  notification: StudentNotificationDTO;
  unreadCount: number;
}> {
  const existing = await prisma.notification.findUnique({
    where: { id: notificationId },
  });

  if (!existing) {
    throw new AppError('Notification not found.', 404, 'NOT_FOUND');
  }

  if (existing.recipientId !== studentId) {
    throw new AppError(
      'You are not authorized to access or update another user’s notification.',
      403,
      'FORBIDDEN'
    );
  }

  const updated = existing.isRead
    ? existing
    : await prisma.notification.update({
        where: { id: existing.id },
        data: {
          isRead: true,
          readAt: new Date(),
        },
      });

  const unreadCount = await prisma.notification.count({
    where: { recipientId: studentId, isRead: false },
  });

  return {
    notification: mapNotificationToDTO(updated),
    unreadCount,
  };
}

export async function markAllStudentNotificationsAsRead(
  studentId: string
): Promise<{
  updatedCount: number;
  unreadCount: number;
}> {
  await syncStudentNotificationsFromEvents(studentId);

  const result = await prisma.notification.updateMany({
    where: {
      recipientId: studentId,
      isRead: false,
    },
    data: {
      isRead: true,
      readAt: new Date(),
    },
  });

  return {
    updatedCount: result.count,
    unreadCount: 0,
  };
}

export async function clearStudentNotification(
  studentId: string,
  notificationId: string
): Promise<{
  deletedId: string;
  unreadCount: number;
  totalCount: number;
}> {
  const existing = await prisma.notification.findUnique({
    where: { id: notificationId },
  });

  if (!existing) {
    throw new AppError('Notification not found.', 404, 'NOT_FOUND');
  }

  if (existing.recipientId !== studentId) {
    throw new AppError(
      'You are not authorized to access or delete another user’s notification.',
      403,
      'FORBIDDEN'
    );
  }

  await prisma.$transaction(async (tx) => {
    if (existing.entityType && existing.entityId) {
      await tx.studentDismissedNotification.upsert({
        where: {
          recipientId_entityType_entityId: {
            recipientId: studentId,
            entityType: existing.entityType,
            entityId: existing.entityId,
          },
        },
        update: { dismissedAt: new Date() },
        create: {
          recipientId: studentId,
          entityType: existing.entityType,
          entityId: existing.entityId,
        },
      });
    }

    await tx.notification.delete({
      where: { id: existing.id },
    });
  });

  const [unreadCount, totalCount] = await Promise.all([
    prisma.notification.count({
      where: { recipientId: studentId, isRead: false },
    }),
    prisma.notification.count({
      where: { recipientId: studentId },
    }),
  ]);

  return {
    deletedId: existing.id,
    unreadCount,
    totalCount,
  };
}

export async function clearAllStudentNotifications(
  studentId: string
): Promise<{
  deletedCount: number;
  unreadCount: number;
  totalCount: number;
}> {
  await syncStudentNotificationsFromEvents(studentId);

  const deletedCount = await prisma.$transaction(async (tx) => {
    const existingRows = await tx.notification.findMany({
      where: {
        recipientId: studentId,
        entityType: { not: null },
        entityId: { not: null },
      },
      select: { entityType: true, entityId: true },
    });

    const dismissalData = existingRows
      .filter(
        (row): row is { entityType: string; entityId: string } =>
          Boolean(row.entityType && row.entityId)
      )
      .map((row) => ({
        recipientId: studentId,
        entityType: row.entityType,
        entityId: row.entityId,
      }));

    if (dismissalData.length > 0) {
      await tx.studentDismissedNotification.createMany({
        data: dismissalData,
        skipDuplicates: true,
      });
    }

    const result = await tx.notification.deleteMany({
      where: { recipientId: studentId },
    });
    return result.count;
  });

  return {
    deletedCount,
    unreadCount: 0,
    totalCount: 0,
  };
}
