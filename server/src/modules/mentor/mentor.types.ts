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

export type ActivityTaskType = 'PROJECT' | 'TASK';

export type ActivitySubmissionStatus = 'PENDING_REVIEW' | 'APPROVED' | 'RETURNED';

export interface StudentActivityDTO {
  id: string;
  title: string;
  category: string;
  taskType: ActivityTaskType;
  submissionStatus: ActivitySubmissionStatus;
  submissionText: string | null;
  repositoryUrl: string | null;
  liveDemoUrl: string | null;
  weekday: Weekday;
  completedAt: string;
  updateId: string | null;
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
  taskId: string | null;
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
  supervisorId: string | null;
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
