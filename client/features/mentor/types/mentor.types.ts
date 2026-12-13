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

export interface SupervisionVisit extends NextSupervisionVisit {
  placementId: string;
  supervisorId: string;
  supervisorNote: string | null;
  proposedRescheduleAt: string | null;
  respondedAt: string | null;
  observations: string | null;
  recommendations: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface VisitSchedulableStudent {
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  placementId: string;
  companyName: string;
  supervisorId: string | null;
  supervisorName: string;
}

export interface CreateSupervisionVisitPayload {
  studentId: string;
  scheduledAt: string;
  purpose: string;
  location: string;
}

export interface UpdateSupervisionVisitPayload {
  action: 'RESCHEDULE' | 'CANCEL';
  scheduledAt?: string;
  purpose?: string;
  location?: string;
}

export interface CompleteSupervisionVisitPayload {
  observations: string;
  recommendations: string;
}

export interface ChatContactConversation {
  conversationId: string | null;
  peerId: string;
  peerName: string;
  peerRole: 'SUPERVISOR' | 'STUDENT';
  companyName: string;
  studentNames: string[];
  placementId: string;
  isOnline: boolean;
  lastSeenAt: string | null;
  lastMessageText: string | null;
  lastMessageAt: string | null;
  unreadCount: number;
}

export interface ChatUploadedAttachment {
  attachmentName: string;
  attachmentUrl: string;
  attachmentType: string;
  attachmentSize: number;
}

export interface DirectMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  content: string;
  isRead: boolean;
  readAt: string | null;
  editedAt: string | null;
  deletedForAllAt: string | null;
  replyToId: string | null;
  replyToPreview: {
    id: string;
    senderName: string;
    content: string;
  } | null;
  forwardedFromId: string | null;
  attachmentName: string | null;
  attachmentUrl: string | null;
  attachmentType: string | null;
  attachmentSize: number | null;
  createdAt: string;
}

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';

export interface AttendanceRecord {
  id: string;
  placementId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  companyName: string;
  supervisorId: string;
  supervisorName: string;
  date: string;
  status: AttendanceStatus;
  remark: string | null;
}

export interface AttendancePeriodSummary {
  present: number;
  absent: number;
  late: number;
  excused: number;
  total: number;
  attendanceRate: number;
}

export interface StudentAttendanceSummary {
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  companyName: string;
  supervisorId: string | null;
  supervisorName: string;
  weekly: AttendancePeriodSummary;
  monthly: AttendancePeriodSummary;
  warningReasons: string[];
}

export interface MentorAttendanceOverview {
  records: AttendanceRecord[];
  summaries: StudentAttendanceSummary[];
  warningsCount: number;
}

export type ReportCategory = 'WEEKLY' | 'MIDTERM' | 'FINAL';

export type ReportReviewStatus =
  | 'SUBMITTED'
  | 'REVISION_REQUESTED'
  | 'APPROVED'
  | 'SUBMITTED_TO_DEPARTMENT';

export interface ReportComment {
  id: string;
  authorName: string;
  comment: string;
  action:
    | 'COMMENT'
    | 'APPROVED'
    | 'REVISION_REQUESTED'
    | 'REOPENED'
    | 'SIGNED'
    | 'SUBMITTED_TO_DEPARTMENT';
  createdAt: string;
}

export interface ReportDigitalSignature {
  signedByName: string;
  signedByIdentifier: string;
  signedAt: string;
}

export interface MentorEvaluationSummary {
  id: string;
  placementId: string;
  studentId: string;
  awardedScore: number;
  maxScore: number;
  comment: string | null;
  status: 'DRAFT' | 'SUBMITTED';
  submittedAt: string | null;
}

export interface MentorReport {
  id: string;
  placementId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  companyName: string;
  category: ReportCategory;
  weekNumber: number | null;
  dateFrom: string | null;
  dateTo: string | null;
  title: string;
  abstract: string;
  activitiesSummary: string | null;
  challenges: string | null;
  attachmentName: string | null;
  attachmentUrl: string | null;
  status: ReportReviewStatus;
  submittedAt: string;
  reviewedAt: string | null;
  comments: ReportComment[];
  digitalSignature: ReportDigitalSignature | null;
  submittedToDepartmentAt: string | null;
  mentorEvaluation?: MentorEvaluationSummary | null;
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
export type ActivityTaskType = 'PROJECT' | 'TASK';

export type ActivitySubmissionStatus = 'PENDING_REVIEW' | 'APPROVED' | 'RETURNED';

export interface StudentActivity {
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
  taskId: string | null;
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
  supervisorId: string | null;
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

export type MentorNotificationCategory =
  | 'REPORT'
  | 'ATTENDANCE'
  | 'VISIT'
  | 'MESSAGE'
  | 'ACTIVITY'
  | 'DEFENSE';

export type MentorNotificationSeverity = 'INFO' | 'WARNING' | 'ACTION_REQUIRED';

export interface MentorNotificationItem {
  id: string;
  category: MentorNotificationCategory;
  severity: MentorNotificationSeverity;
  title: string;
  message: string;
  studentId: string | null;
  studentName: string | null;
  actionHref: string;
  actionLabel: string;
  createdAt: string;
  isRead: boolean;
}

export interface MentorNotificationsResponse {
  items: MentorNotificationItem[];
  unreadCount: number;
  totalCount: number;
}

export interface MentorDefenseScheduleSlot {
  id: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  projectTitle: string;
  scheduledStartTime: string;
  scheduledEndTime: string;
  status: string;
}

export interface MentorDefenseRoomAssignment {
  panelMemberId: string;
  roomId: string;
  roomName: string;
  buildingLocation: string;
  date: string;
  sessionWindow: string;
  panelRole: string;
  assignedAt: string;
  schedules: MentorDefenseScheduleSlot[];
}
