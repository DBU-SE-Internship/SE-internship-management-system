export type Role =
  | 'DEPARTMENT_HEAD'
  | 'STUDENT'
  | 'MENTOR'
  | 'COMPANY_REP'
  | 'SUPERVISOR'
  | 'DEFENSE_COMMITTEE';

export interface MentorAuthenticatedUser {
  id: string;
  name: string;
  email: string;
  identifier: string;
  role: Role;
}

export interface AssignedStudentCountDTO {
  mentorId: string;
  assignedStudentsCount: number;
  activePlacementsCount: number;
}

export interface PendingWeeklyReportsCountDTO {
  mentorId: string;
  pendingWeeklyReportsCount: number;
}

export type SupervisionVisitStatus =
  | 'SCHEDULED'
  | 'CONFIRMED'
  | 'RESCHEDULE_REQUESTED'
  | 'CANCELLED'
  | 'COMPLETED';

export interface NextSupervisionVisitDTO {
  id: string;
  mentorId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  companyName: string;
  supervisorName: string;
  scheduledAt: string;
  purpose: string;
  location: string;
  status: SupervisionVisitStatus;
}

export interface MentorDashboardSummaryDTO {
  mentorId: string;
  assignedStudentsCount: number;
  activePlacementsCount: number;
  pendingWeeklyReportsCount: number;
  upcomingVisitsCount: number;
  nextVisit: NextSupervisionVisitDTO | null;
  lastUpdatedAt: string;
}

export type ProgressHealthStatus = 'ON_TRACK' | 'DELAYED' | 'INSUFFICIENT';

export type Weekday =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';

export type ActivityWorkContext = 'IN_COMPANY' | 'BY_OWN';

export interface StudentActivityDTO {
  id: string;
  title: string;
  category: string;
  weekday: Weekday;
  workContext: ActivityWorkContext;
  completedAt: string;
  hoursSpent: number;
}

export interface StudentProgressReportDTO {
  id: string;
  weekNumber: number;
  dateFrom: string;
  dateTo: string;
  title: string;
  summary: string; // Maps to DBU Weekly Report "Abstract"
  submittedAt: string;
  status: 'SUBMITTED' | 'REVISION_REQUESTED' | 'APPROVED';
}

export interface SupervisorProgressUpdateDTO {
  id: string;
  supervisorName: string;
  summary: string;
  rating: 'EXCELLENT' | 'GOOD' | 'NEEDS_ATTENTION';
  submittedAt: string;
}

export interface MentorProgressFeedbackDTO {
  id: string;
  studentId: string;
  mentorId: string;
  mentorName: string;
  comment: string;
  rating: 'EXCELLENT' | 'SATISFACTORY' | 'NEEDS_IMPROVEMENT';
  createdAt: string;
}

export interface ProgressInfoRequestDTO {
  id: string;
  studentId: string;
  mentorId: string;
  mentorName: string;
  target: 'STUDENT' | 'SUPERVISOR';
  message: string;
  status: 'PENDING' | 'RESPONDED';
  createdAt: string;
}

export interface StudentProgressOverviewItemDTO {
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  companyName: string;
  supervisorName: string;
  completedActivitiesCount: number;
  submittedReportsCount: number;
  supervisorUpdatesCount: number;
  lastActivityAt: string | null;
  progressStatus: ProgressHealthStatus;
  flagReason: string | null;
}

export interface StudentProgressDetailDTO extends StudentProgressOverviewItemDTO {
  activities: StudentActivityDTO[];
  progressReports: StudentProgressReportDTO[];
  supervisorUpdates: SupervisorProgressUpdateDTO[];
  feedbackHistory: MentorProgressFeedbackDTO[];
  infoRequests: ProgressInfoRequestDTO[];
}
