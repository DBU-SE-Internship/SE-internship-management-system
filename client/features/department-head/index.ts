export {
  fetchDepartmentHeadNotifications,
  markAllDepartmentHeadNotificationsAsRead,
  markDepartmentHeadNotificationAsRead,
} from './api/notifications.api';
export { DEPARTMENT_HEAD_NOTIFICATIONS_UPDATED_EVENT } from './notifications.events';
export type {
  DepartmentHeadNotificationItem,
  DepartmentHeadNotificationsFeed,
} from './types/notifications.types';
