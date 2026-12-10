import { prisma } from '../../config/prisma';

export type NotificationCategoryType =
  | 'PLACEMENT'
  | 'REPORT'
  | 'TASK'
  | 'DEFENSE'
  | 'APPEAL'
  | 'SYSTEM';

export type StudentNotificationEventKey =
  | 'APPLICATION_DECISION'
  | 'PLACEMENT_ASSIGNED'
  | 'MENTOR_ASSIGNED'
  | 'SUPERVISOR_ASSIGNED'
  | 'WORKPLACE_TASK_ASSIGNED'
  | 'ACADEMIC_TASK_ASSIGNED'
  | 'REPORT_COMMENT'
  | 'REPORT_STATUS'
  | 'DEFENSE_SCHEDULED'
  | 'DEFENSE_UPDATED'
  | 'APPEAL_STATUS'
  | 'GRADE_PUBLISHED';

export interface NotificationEventContract {
  recipientId: string;
  title: string;
  message: string;
  type: NotificationCategoryType;
  entityType?: StudentNotificationEventKey | string;
  entityId?: string;
}

export const NOTIFICATION_EVENT_ACTION_ROUTES: Record<string, string> = {
  APPLICATION_DECISION: '/student/companies',
  PLACEMENT_ASSIGNED: '/student/placement',
  MENTOR_ASSIGNED: '/student/placement',
  SUPERVISOR_ASSIGNED: '/student/placement',
  WORKPLACE_TASK_ASSIGNED: '/student/tasks',
  ACADEMIC_TASK_ASSIGNED: '/student/tasks',
  REPORT_COMMENT: '/student/reports',
  REPORT_STATUS: '/student/reports',
  DEFENSE_SCHEDULED: '/student/schedule',
  DEFENSE_UPDATED: '/student/schedule',
  APPEAL_STATUS: '/student/appeals',
  GRADE_PUBLISHED: '/student/grades',
};

/**
 * Shared cross-module notification publisher (#283).
 * Uses deterministic (recipientId, entityType, entityId) deduplication when
 * entityType and entityId are provided so re-emissions never duplicate alerts.
 */
export async function publishNotification(
  event: NotificationEventContract
): Promise<{
  id: string;
  recipientId: string;
  title: string;
  message: string;
  type: NotificationCategoryType;
  entityType: string | null;
  entityId: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}> {
  if (event.entityType && event.entityId) {
    const existing = await prisma.notification.findFirst({
      where: {
        recipientId: event.recipientId,
        entityType: event.entityType,
        entityId: event.entityId,
      },
    });
    if (existing) {
      return {
        id: existing.id,
        recipientId: existing.recipientId,
        title: existing.title,
        message: existing.message,
        type: existing.type,
        entityType: existing.entityType,
        entityId: existing.entityId,
        isRead: existing.isRead,
        readAt: existing.readAt ? existing.readAt.toISOString() : null,
        createdAt: existing.createdAt.toISOString(),
      };
    }
  }

  const created = await prisma.notification.create({
    data: {
      recipientId: event.recipientId,
      title: event.title,
      message: event.message,
      type: event.type,
      entityType: event.entityType ?? null,
      entityId: event.entityId ?? null,
    },
  });

  return {
    id: created.id,
    recipientId: created.recipientId,
    title: created.title,
    message: created.message,
    type: created.type,
    entityType: created.entityType,
    entityId: created.entityId,
    isRead: created.isRead,
    readAt: created.readAt ? created.readAt.toISOString() : null,
    createdAt: created.createdAt.toISOString(),
  };
}
