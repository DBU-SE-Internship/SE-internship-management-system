export type PlacementStatus = 'ASSIGNED' | 'ACTIVE' | 'COMPLETED' | 'TERMINATED';

export type SupervisionVisitStatus =
  | 'SCHEDULED'
  | 'CONFIRMED'
  | 'RESCHEDULE_REQUESTED'
  | 'COMPLETED'
  | 'CANCELLED';

export interface AssignedStudentCountDTO {
  supervisorId: string;
  assignedStudentsCount: number;
  activePlacementsCount: number;
}

export interface PendingTaskReviewsCountDTO {
  supervisorId: string;
  pendingTaskReviewsCount: number;
}

export interface AbsenceWarningItemDTO {
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  placementId: string;
  companyName: string;
  totalAbsentDays: number;
  threshold: number;
  lastAbsentDate: string | null;
}

export interface AbsenceWarningsResponseDTO {
  supervisorId: string;
  threshold: number;
  warningsCount: number;
  warnings: AbsenceWarningItemDTO[];
}

export interface UpcomingSupervisionVisitDTO {
  id: string;
  placementId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  advisorId: string;
  advisorName: string;
  companyName: string;
  scheduledAt: string;
  purpose: string;
  location: string;
  status: SupervisionVisitStatus;
}

export interface UpcomingVisitsResponseDTO {
  supervisorId: string;
  upcomingVisitsCount: number;
  visits: UpcomingSupervisionVisitDTO[];
}

export interface UnreadMessagesCountDTO {
  supervisorId: string;
  unreadMessagesCount: number;
}

export interface SupervisorDashboardSummaryDTO {
  supervisorId: string;
  assignedStudentsCount: number;
  activePlacementsCount: number;
  pendingTaskReviewsCount: number;
  absenceWarningsCount: number;
  absenceWarnings: AbsenceWarningItemDTO[];
  upcomingVisitsCount: number;
  upcomingVisits: UpcomingSupervisionVisitDTO[];
  unreadMessagesCount: number;
  lastUpdatedAt: string;
}
