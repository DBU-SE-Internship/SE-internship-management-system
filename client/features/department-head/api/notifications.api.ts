import { apiClient } from '@/lib/api-client';
import type { DepartmentHeadNotificationsFeed } from '../types/notifications.types';

export async function fetchDepartmentHeadNotifications(): Promise<DepartmentHeadNotificationsFeed> {
  const response = await apiClient<DepartmentHeadNotificationsFeed>(
    '/department-head/notifications'
  );
  return response.data;
}

export async function markDepartmentHeadNotificationAsRead(
  notificationId: string
): Promise<{ notificationId: string; isRead: true }> {
  const response = await apiClient<{ notificationId: string; isRead: true }>(
    `/department-head/notifications/${encodeURIComponent(notificationId)}/read`,
    { method: 'PATCH' }
  );
  return response.data;
}

export async function markAllDepartmentHeadNotificationsAsRead(): Promise<{
  readAllBefore: string;
}> {
  const response = await apiClient<{ readAllBefore: string }>(
    '/department-head/notifications/read-all',
    { method: 'PATCH' }
  );
  return response.data;
}
