export type SupervisionVisitStatus =
  | 'SCHEDULED'
  | 'CONFIRMED'
  | 'RESCHEDULE_REQUESTED'
  | 'CANCELLED'
  | 'COMPLETED';

export interface NextSupervisionVisit {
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

export interface MentorDashboardSummary {
  mentorId: string;
  assignedStudentsCount: number;
  activePlacementsCount: number;
  pendingWeeklyReportsCount: number;
  upcomingVisitsCount: number;
  nextVisit: NextSupervisionVisit | null;
  lastUpdatedAt: string;
}

export type ProgressHealthStatus = 'ON_TRACK' | 'DELAYED' | 'INSUFFICIENT';
export type ProgressFilterStatus = 'ALL' | ProgressHealthStatus;
export type Weekday =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';
export type ActivityWorkContext = 'IN_COMPANY' | 'BY_OWN';

export interface StudentActivity {
  id: string;
  title: string;
  category: string;
  weekday: Weekday;
  workContext: ActivityWorkContext;
  completedAt: string;
  hoursSpent: number;
}

export interface StudentProgressReport {
  id: string;
  weekNumber: number;
  dateFrom: string;
  dateTo: string;
  title: string;
  summary: string;
  submittedAt: string;
  status: 'SUBMITTED' | 'REVISION_REQUESTED' | 'APPROVED';
}

export interface SupervisorProgressUpdate {
  id: string;
  supervisorName: string;
  summary: string;
  rating: 'EXCELLENT' | 'GOOD' | 'NEEDS_ATTENTION';
  submittedAt: string;
}

export interface MentorProgressFeedback {
  id: string;
  studentId: string;
  mentorId: string;
  mentorName: string;
  comment: string;
  rating: 'EXCELLENT' | 'SATISFACTORY' | 'NEEDS_IMPROVEMENT';
  createdAt: string;
}

export interface ProgressInfoRequest {
  id: string;
  studentId: string;
  mentorId: string;
  mentorName: string;
  target: 'STUDENT' | 'SUPERVISOR';
  message: string;
  status: 'PENDING' | 'RESPONDED';
  createdAt: string;
}

export interface StudentProgressOverviewItem {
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

export interface StudentProgressDetail extends StudentProgressOverviewItem {
  activities: StudentActivity[];
  progressReports: StudentProgressReport[];
  supervisorUpdates: SupervisorProgressUpdate[];
  feedbackHistory: MentorProgressFeedback[];
  infoRequests: ProgressInfoRequest[];
}

export interface CreateProgressFeedbackPayload {
  comment: string;
  rating: 'EXCELLENT' | 'SATISFACTORY' | 'NEEDS_IMPROVEMENT';
}

export interface CreateInfoRequestPayload {
  target: 'STUDENT' | 'SUPERVISOR';
  message: string;
}
