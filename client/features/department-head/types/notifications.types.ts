export type DepartmentHeadNotificationType =
  | 'NEW_STUDENT_APPEAL'
  | 'INTERNSHIP_OPPORTUNITY_SUBMITTED'
  | 'INTERNSHIP_APPLICATION_SUBMITTED'
  | 'COMPANY_CAPACITY_UPDATED'
  | 'AUTOMATED_PLACEMENT_COMPLETED';

export type DepartmentHeadNotificationCategory =
  | 'APPEAL'
  | 'OPPORTUNITY'
  | 'APPLICATION'
  | 'CAPACITY'
  | 'PLACEMENT';

export interface DepartmentHeadNotificationItem {
  id: string;
  type: DepartmentHeadNotificationType;
  category: DepartmentHeadNotificationCategory;
  title: string;
  message: string;
  isRead: boolean;
  actionUrl: string;
  entityId: string;
  createdAt: string;
}

export interface DepartmentHeadNotificationsFeed {
  items: DepartmentHeadNotificationItem[];
  unreadCount: number;
  totalCount: number;
}
