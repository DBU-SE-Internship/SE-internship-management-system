import { supervisorNotificationEventBus } from '../domain/notifications.events';
import {
  supervisorNotificationRepository,
  type ISupervisorNotificationRepository,
} from '../repositories/notification.repository';
import type {
  ListNotificationsQueryInput,
  NotificationReadStateRecord,
  RawNotificationEventInput,
  SupervisorNotificationItemDTO,
  SupervisorNotificationsFeedDTO,
} from '../types/notifications.types';

export function composeNotificationsFeed(
  rawSources: RawNotificationEventInput[],
  readState: NotificationReadStateRecord,
  query: ListNotificationsQueryInput
): SupervisorNotificationsFeedDTO {
  const readIdSet = new Set(readState.readIds);
  const readAllCutoffMs = readState.readAllBefore
    ? Date.parse(readState.readAllBefore)
    : Number.NaN;

  const sortedItems: SupervisorNotificationItemDTO[] = [...rawSources]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((item) => {
      const createdMs = Date.parse(item.createdAt);
      const markedByCutoff =
        Number.isFinite(readAllCutoffMs) &&
        Number.isFinite(createdMs) &&
        createdMs <= readAllCutoffMs;
      const isRead =
        Boolean(item.forceRead) ||
        readIdSet.has(item.id) ||
        markedByCutoff;

      return {
        id: item.id,
        type: item.type,
        category: item.category,
        title: item.title,
        message: item.message,
        isRead,
        actionUrl: item.actionUrl,
        entityId: item.entityId,
        studentId: item.studentId,
        createdAt: item.createdAt,
      };
    });

  const unreadCount = sortedItems.filter((item) => !item.isRead).length;
  const filtered = sortedItems.filter((item) => {
    if (query.category && item.category !== query.category) {
      return false;
    }
    if (query.unreadOnly && item.isRead) {
      return false;
    }
    return true;
  });

  return {
    unreadCount,
    totalCount: sortedItems.length,
    items: filtered,
  };
}

export class SupervisorNotificationsService {
  constructor(
    private readonly notificationRepo: ISupervisorNotificationRepository = supervisorNotificationRepository
  ) {}

  async listNotifications(
    supervisorId: string,
    query: ListNotificationsQueryInput
  ): Promise<SupervisorNotificationsFeedDTO> {
    const [rawDbSources, readState] = await Promise.all([
      this.notificationRepo.findDerivedNotificationSources(supervisorId),
      this.notificationRepo.getReadState(supervisorId),
    ]);

    const recentObserverEvents =
      supervisorNotificationEventBus.getRecentEvents(supervisorId);

    const existingEntityKeys = new Set(
      rawDbSources.map((item) => `${item.type}:${item.entityId ?? ''}`)
    );

    const mergedSources: RawNotificationEventInput[] = [...rawDbSources];
    for (const evt of recentObserverEvents) {
      const key = `${evt.type}:${evt.entityId ?? ''}`;
      if (!existingEntityKeys.has(key)) {
        mergedSources.push({
          id: `live:${evt.type}:${evt.entityId ?? evt.occurredAt}`,
          type: evt.type,
          category: evt.category,
          title: evt.title,
          message: evt.message,
          actionUrl: evt.actionUrl,
          entityId: evt.entityId,
          studentId: evt.studentId,
          createdAt: evt.occurredAt,
        });
      }
    }

    return composeNotificationsFeed(mergedSources, readState, query);
  }

  async getUnreadCount(supervisorId: string): Promise<{ unreadCount: number }> {
    const feed = await this.listNotifications(supervisorId, {
      unreadOnly: false,
    });
    return { unreadCount: feed.unreadCount };
  }

  async markAsRead(
    supervisorId: string,
    notificationId: string
  ): Promise<{ notificationId: string; isRead: true }> {
    const current = await this.notificationRepo.getReadState(supervisorId);
    if (!current.readIds.includes(notificationId)) {
      const nextIds = Array.from(
        new Set([...current.readIds, notificationId])
      ).slice(-500);
      await this.notificationRepo.saveReadState(supervisorId, {
        readIds: nextIds,
        readAllBefore: current.readAllBefore,
      });
    }

    return { notificationId, isRead: true };
  }

  async markAllAsRead(supervisorId: string): Promise<{ readAllBefore: string }> {
    const nowIso = new Date().toISOString();
    const current = await this.notificationRepo.getReadState(supervisorId);
    const sources =
      await this.notificationRepo.findDerivedNotificationSources(supervisorId);
    const allIds = Array.from(
      new Set([...current.readIds, ...sources.map((item) => item.id)])
    ).slice(-500);

    await this.notificationRepo.saveReadState(supervisorId, {
      readIds: allIds,
      readAllBefore: nowIso,
    });

    return { readAllBefore: nowIso };
  }
}

export const supervisorNotificationsService =
  new SupervisorNotificationsService();
