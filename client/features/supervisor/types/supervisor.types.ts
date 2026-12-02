export type SupervisionVisitStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'RESCHEDULE_REQUESTED'
  | 'COMPLETED'
  | 'CANCELLED';

export interface AbsenceWarningItem {
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  placementId: string;
  companyName: string;
  totalAbsentDays: number;
  threshold: number;
  lastAbsentDate: string | null;
}

export interface UpcomingSupervisionVisit {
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
  status: SupervisionVisitStatus;
}

export interface SupervisorDashboardSummary {
  supervisorId: string;
  assignedStudentsCount: number;
  activePlacementsCount: number;
  pendingTaskReviewsCount: number;
  absenceWarningsCount: number;
  absenceWarnings: AbsenceWarningItem[];
  upcomingVisitsCount: number;
  upcomingVisits: UpcomingSupervisionVisit[];
  unreadMessagesCount: number;
  lastUpdatedAt: string;
}
