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

export interface DepartmentHeadNotificationDTO {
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

export interface DepartmentHeadNotificationsFeedDTO {
  items: DepartmentHeadNotificationDTO[];
  unreadCount: number;
  totalCount: number;
}

export interface DepartmentHeadNotificationReadState {
  readIds: string[];
  readAllBefore: string | null;
}

export interface RawDepartmentHeadNotificationInput
  extends Omit<DepartmentHeadNotificationDTO, 'isRead'> {
  forceRead?: boolean;
}
