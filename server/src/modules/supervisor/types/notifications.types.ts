export type SupervisorNotificationCategory =
  | 'ASSIGNMENT'
  | 'STUDENT'
  | 'TASK'
  | 'ATTENDANCE'
  | 'VISIT'
  | 'MESSAGE'
  | 'EVALUATION'
  | 'FINAL_REPORT';

export type SupervisorNotificationType =
  | 'STUDENT_ASSIGNED_TO_SUPERVISOR'
  | 'STUDENT_REASSIGNED_TO_SUPERVISOR'
  | 'STUDENT_ASSIGNED'
  | 'TASK_SUBMITTED'
  | 'TASK_ASSIGNED'
  | 'TASK_REVIEWED'
  | 'VISIT_SCHEDULED'
  | 'VISIT_UPDATED'
  | 'VISIT_CANCELLED'
  | 'VISIT_RESPONDED'
  | 'MESSAGE_RECEIVED'
  | 'ABSENCE_THRESHOLD_5'
  | 'EVALUATION_SUBMITTED'
  | 'FINAL_REPORT_SUBMITTED';

export interface SupervisorNotificationItemDTO {
  id: string;
  type: SupervisorNotificationType;
  category: SupervisorNotificationCategory;
  title: string;
  message: string;
  isRead: boolean;
  actionUrl: string;
  entityId: string | null;
  studentId: string | null;
  createdAt: string;
}

export interface SupervisorNotificationsFeedDTO {
  unreadCount: number;
  totalCount: number;
  items: SupervisorNotificationItemDTO[];
}

export interface ListNotificationsQueryInput {
  category?: SupervisorNotificationCategory;
  unreadOnly: boolean;
}

export interface NotificationReadStateRecord {
  readIds: string[];
  readAllBefore: string | null;
}

export interface RawNotificationEventInput {
  id: string;
  type: SupervisorNotificationType;
  category: SupervisorNotificationCategory;
  title: string;
  message: string;
  actionUrl: string;
  entityId: string | null;
  studentId: string | null;
  createdAt: string;
  forceUnread?: boolean;
  forceRead?: boolean;
}

export interface SupervisorDomainNotificationEvent {
  supervisorId: string;
  type: SupervisorNotificationType;
  category: SupervisorNotificationCategory;
  title: string;
  message: string;
  actionUrl: string;
  entityId: string | null;
  studentId: string | null;
  occurredAt: string;
}
