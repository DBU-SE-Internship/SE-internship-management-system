export type SupervisionVisitStatus =
  | 'SCHEDULED'
  | 'CONFIRMED'
  | 'RESCHEDULE_REQUESTED'
  | 'COMPLETED'
  | 'CANCELLED';

export type AbsenceAlertLevel = 'NORMAL' | 'WARNING' | 'FAIL';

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
  location: string;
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

type StudentSex = 'MALE' | 'FEMALE';
export type PlacementStatus = 'ASSIGNED' | 'ACTIVE' | 'COMPLETED' | 'TERMINATED';
type StudentEvaluationStatus = 'DRAFT' | 'SUBMITTED';
type StudentFinalReportStatus = 'NOT_STARTED' | 'DRAFT' | 'SUBMITTED';
export type SupervisorTaskStatus =
  | 'ASSIGNED'
  | 'SUBMITTED'
  | 'REVIEWED'
  | 'RETURNED'
  | 'CANCELLED';
export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';

interface AcademicAdvisorContact {
  id: string;
  name: string;
  identifier: string;
  email: string;
  phoneNumber: string | null;
}

export interface AssignedStudentListItem {
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  studentEmail: string;
  studentPhoneNumber: string | null;
  studentSex: StudentSex | null;
  studentUniversity: string;
  studentDepartment: string;
  placementId: string;
  companyName: string;
  placementStatus: PlacementStatus;
  startDate: string;
  endDate: string;
  activeTasksCount: number;
  pendingReviewsCount: number;
  totalAbsentDays: number;
  absenceThresholdReached: boolean;
  absenceFailureReached?: boolean;
  absenceStatus?: AbsenceAlertLevel;
  evaluationStatus: StudentEvaluationStatus;
  finalReportStatus: StudentFinalReportStatus;
}

export interface AssignedStudentsQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: PlacementStatus | '';
  sortBy?:
    | 'studentName'
    | 'studentIdentifier'
    | 'studentUniversity'
    | 'startDate'
    | 'status';
  order?: 'asc' | 'desc';
}

export interface StudentDetails {
  student: {
    id: string;
    name: string;
    identifier: string;
    email: string;
    phoneNumber: string | null;
    sex: StudentSex | null;
    university: string;
    department: string;
    academicYear: string;
    batch: string;
  };
  company: {
    id: string;
    name: string;
    sector: string;
    address: string;
  };
  placement: {
    id: string;
    status: PlacementStatus;
    startDate: string;
    endDate: string;
  };
  academicAdvisor: AcademicAdvisorContact | null;
  tasksSummary: {
    totalActiveTasks: number;
    assignedCount: number;
    submittedCount: number;
    reviewedCount: number;
    returnedCount: number;
    cancelledCount: number;
    recentTasks: Array<{
      id: string;
      title: string;
      dueDate: string | null;
      status: SupervisorTaskStatus;
    }>;
  };
  attendanceSummary: {
    totalDaysRecorded: number;
    presentDays: number;
    absentDays: number;
    lateDays: number;
    excusedDays: number;
    threshold: number;
    absenceThresholdReached: boolean;
    absenceFailureReached?: boolean;
    absenceStatus?: AbsenceAlertLevel;
    recentRecords: Array<{
      id: string;
      date: string;
      status: AttendanceStatus;
      remark: string | null;
    }>;
  };
  evaluationSummary: {
    status: StudentEvaluationStatus;
    percentage: number | null;
    submittedAt: string | null;
  };
  finalReportSummary: {
    status: StudentFinalReportStatus;
    submittedAt: string | null;
  };
}

export type SupervisorTaskType = 'TASK' | 'PROJECT';
export type SubmissionReviewStatus = 'PENDING_REVIEW' | 'APPROVED' | 'RETURNED';
export type TaskAssignmentScope = 'SPECIFIC_STUDENT' | 'ALL_ASSIGNED_STUDENTS';

export interface SupervisorProject {
  id: string;
  supervisorId: string;
  title: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UploadedAttachment {
  id: string;
  attachmentName: string;
  attachmentUrl: string;
  attachmentMimeType: string;
  attachmentSizeBytes: number;
}

interface TaskSubmissionItem {
  id: string;
  taskId: string;
  studentId: string;
  version: number;
  submissionText: string;
  attachmentName: string | null;
  attachmentUrl: string | null;
  attachmentMimeType: string | null;
  attachmentSizeBytes: number | null;
  repositoryUrl: string | null;
  liveDemoUrl: string | null;
  status: SubmissionReviewStatus;
  supervisorFeedback: string | null;
  reviewedById: string | null;
  reviewedAt: string | null;
  submittedAt: string;
}

export interface SupervisorTaskListItem {
  id: string;
  placementId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  taskType: SupervisorTaskType;
  projectName: string | null;
  title: string;
  instructions: string;
  dueDate: string | null;
  attachmentName: string | null;
  attachmentUrl: string | null;
  attachmentMimeType: string | null;
  attachmentSizeBytes: number | null;
  status: SupervisorTaskStatus;
  submissionsCount: number;
  latestSubmissionVersion: number | null;
  latestSubmittedAt: string | null;
  evaluationLocked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SupervisorTaskDetail extends SupervisorTaskListItem {
  cancelledAt: string | null;
  cancelReason: string | null;
  canEdit: boolean;
  canHardDelete: boolean;
  canCancel: boolean;
  canReview: boolean;
  submissions: TaskSubmissionItem[];
}

export interface SupervisorTasksQuery {
  page?: number;
  limit?: number;
  studentId?: string;
  status?: SupervisorTaskStatus | '';
  hasSubmissions?: boolean;
  search?: string;
  sortBy?: 'updatedAt' | 'createdAt' | 'dueDate' | 'title' | 'status' | 'studentName';
  order?: 'asc' | 'desc';
}

export interface CreateTasksResult {
  assignmentScope: TaskAssignmentScope;
  createdCount: number;
  skippedCount: number;
  tasks: SupervisorTaskDetail[];
}

export interface CreateTaskPayload {
  assignmentScope: TaskAssignmentScope;
  studentId?: string;
  taskType: SupervisorTaskType;
  projectName?: string | null;
  title: string;
  instructions: string;
  dueDate?: string | null;
  attachmentName?: string | null;
  attachmentUrl?: string | null;
  attachmentMimeType?: string | null;
  attachmentSizeBytes?: number | null;
}

export interface UpdateTaskPayload {
  taskType?: SupervisorTaskType;
  projectName?: string | null;
  title?: string;
  instructions?: string;
  dueDate?: string | null;
  attachmentName?: string | null;
  attachmentUrl?: string | null;
  attachmentMimeType?: string | null;
  attachmentSizeBytes?: number | null;
}

export interface CancelTaskPayload {
  reason?: string;
}

export interface ReviewTaskPayload {
  decision: 'REVIEWED' | 'RETURNED';
  feedback: string;
}

interface EvaluationTaskBreakdownItem {
  id: string;
  taskType: SupervisorTaskType;
  projectName: string | null;
  title: string;
  status: SupervisorTaskStatus;
  maxScore: number;
  awardedScore: number;
  effectiveScore: number;
  isUnsubmittedOrUnreviewed: boolean;
  dueDate: string | null;
}

export interface WeightedTaskComponent {
  weight: number;
  rawMaxScore: number;
  rawAwardedScore: number;
  weightedScore: number;
  tasksCount: number;
  reviewedCount: number;
  scoringSource?: 'DIRECT_EVALUATION' | 'PROJECT_TASKS';
  directScore?: number | null;
  tasks: EvaluationTaskBreakdownItem[];
}

interface WeightedAttendanceComponent {
  weight: number;
  totalDays: number;
  presentDays: number;
  excusedDays: number;
  lateDays: number;
  absentDays: number;
  effectiveAttendedDays: number;
  weightedScore: number;
  scoringSource?: 'DIRECT_EVALUATION' | 'ATTENDANCE_RECORDS';
  directScore?: number | null;
}

interface ExcludedCancelledTask {
  id: string;
  taskType: SupervisorTaskType;
  projectName: string | null;
  title: string;
  maxScore: number;
  cancelReason: string | null;
}

export interface SupervisorEvaluationListItem {
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  placementId: string;
  placementStatus: PlacementStatus;
  finalProjectWeight: number;
  dailyContributionsWeight: number;
  attendanceWeight: number;
  finalProjectScore: number;
  dailyContributionsScore: number;
  attendanceScore: number;
  totalPercentage: number;
  rawTasksMaxScore: number;
  rawTasksAwardedScore: number;
  status: StudentEvaluationStatus;
  submittedAt: string | null;
  scoredMonthsCount: number;
  submittedMonthsCount: number;
}

export type DbuCriterionKey =
  | 'ethicalBehavior'
  | 'reliability'
  | 'dedication'
  | 'effectiveCommunication'
  | 'teamCooperation'
  | 'professionalTools'
  | 'taskCompletion'
  | 'problemSolving'
  | 'professionalDevelopment'
  | 'innovationAwareness'
  | 'technicalSkills'
  | 'organizationalSkills'
  | 'timelyProjectDelivery'
  | 'projectQuality';

export interface DbuCriterionScores {
  ethicalBehavior: number;
  reliability: number;
  dedication: number;
  effectiveCommunication: number;
  teamCooperation: number;
  professionalTools: number;
  taskCompletion: number;
  problemSolving: number;
  professionalDevelopment: number;
  innovationAwareness: number;
  technicalSkills: number;
  organizationalSkills: number;
  timelyProjectDelivery: number;
  projectQuality: number;
}

export interface MonthlyAttendanceSnapshot {
  periodNumber: 1 | 2 | 3 | 4;
  periodStartDate: string;
  periodEndDate: string;
  isPeriodComplete: boolean;
  totalPresentInMonth: number;
  totalAbsentInMonth: number;
  totalLateInMonth: number;
  totalExcusedInMonth: number;
  cumulativeAbsentDays: number;
  absenceStatus: AbsenceAlertLevel;
  weeks: MonthlySheetWeekRow[];
}

export interface MonthlyDigitalSignature {
  signedByName: string;
  signedByIdentifier: string;
  signedAt: string;
}

export interface MonthlyEvaluationRecord {
  monthNumber: 1 | 2 | 3 | 4;
  monthLabel: string;
  status: 'NOT_STARTED' | 'DRAFT' | 'SUBMITTED';
  scores: DbuCriterionScores;
  generalSubtotal: number;
  personalSubtotal: number;
  professionalSubtotal: number;
  totalPercentage: number;
  remark: string | null;
  updatedAt: string | null;
  submittedAt: string | null;
  submittedToHead: boolean;
  digitalSignature: MonthlyDigitalSignature | null;
  pdfFileName: string | null;
  pdfUrl: string | null;
  attendanceSnapshot: MonthlyAttendanceSnapshot | null;
}

interface DbuOverallSummary {
  monthsStartedCount: number;
  monthsSubmittedCount: number;
  generalPerformanceAvg: number;
  personalSkillsAvg: number;
  professionalSkillsAvg: number;
  overallPercentage: number;
  suggestedScores: {
    reliability: number;
    taskCompletion: number;
    timelyProjectDelivery: number;
    projectQuality: number;
  };
}

export interface SupervisorEvaluationDetail {
  placementId: string;
  companyName: string;
  supervisorName: string;
  student: {
    id: string;
    name: string;
    identifier: string;
    department: string;
    academicYear: string;
  };
  status: StudentEvaluationStatus;
  comment: string | null;
  submittedAt: string | null;
  canSaveDraft: boolean;
  canSubmit: boolean;
  submitBlockedReason: string | null;
  weights: {
    finalProjectWeight: number;
    dailyContributionsWeight: number;
    attendanceWeight: number;
  };
  directFinalProjectScore: number | null;
  directDailyContributionsScore: number | null;
  directAttendanceScore: number | null;
  breakdown: {
    finalProject: WeightedTaskComponent;
    dailyContributions: WeightedTaskComponent;
    attendance: WeightedAttendanceComponent;
  };
  cancelledTasks: ExcludedCancelledTask[];
  rawTasksMaxScore: number;
  rawTasksAwardedScore: number;
  totalPercentage: number;
  monthlyEvaluations: MonthlyEvaluationRecord[];
  monthlyAttendanceSheets: MonthlyAttendanceSnapshot[];
  overallDbuSummary: DbuOverallSummary;
}

export interface MonthlyEvaluationActionPayload {
  monthLabel?: string;
  remark?: string | null;
  signatureName?: string;
  scores: DbuCriterionScores;
}

export interface EvaluationActionPayload {
  comment?: string | null;
  finalProjectWeight?: number;
  dailyContributionsWeight?: number;
  attendanceWeight?: number;
  finalProjectScore?: number | null;
  dailyContributionsScore?: number | null;
  attendanceScore?: number | null;
}

export interface AttendanceHistoryItem {
  id: string;
  placementId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  date: string;
  status: AttendanceStatus;
  remark: string | null;
  isEditable: boolean;
  lockReason: string | null;
  createdAt: string;
  updatedAt: string;
}

interface AttendancePeriodSummary {
  periodKey: string;
  periodLabel: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  excusedDays: number;
  attendanceRate: number;
}

export interface StudentAttendanceSummary {
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  placementId: string;
  placementStatus: PlacementStatus;
  evaluationStatus: StudentEvaluationStatus;
  totalDaysRecorded: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  excusedDays: number;
  effectiveAttendedDays: number;
  attendanceRate: number;
  threshold: number;
  absenceThresholdReached: boolean;
  absenceFailureReached?: boolean;
  absenceStatus?: AbsenceAlertLevel;
  remainingBeforeThreshold: number;
  weeklySummaries: AttendancePeriodSummary[];
  monthlySummaries: AttendancePeriodSummary[];
}

export interface DailyAttendanceSheetRow {
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  placementId: string;
  placementStatus: PlacementStatus;
  evaluationStatus: StudentEvaluationStatus;
  attendanceId: string | null;
  status: AttendanceStatus | null;
  remark: string | null;
  isEditable: boolean;
  lockReason: string | null;
  absentDaysTotal: number;
  absenceThresholdReached: boolean;
  absenceFailureReached?: boolean;
  absenceStatus?: AbsenceAlertLevel;
}

export interface DailyAttendanceSheet {
  date: string;
  rows: DailyAttendanceSheetRow[];
}

export interface AttendanceWarningAlert {
  eventType: 'ATTENDANCE_RECORDED' | 'ATTENDANCE_WARNING_5_ABSENT';
  placementId: string;
  supervisorId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  advisorId: string | null;
  date: string;
  status: AttendanceStatus;
  totalAbsentDays: number;
  threshold: number;
  absenceFailureReached?: boolean;
  absenceStatus?: AbsenceAlertLevel;
  crossedThresholdNow: boolean;
  occurredAt: string;
}

export interface RecordAttendancePayload {
  date: string;
  entries: Array<{
    studentId: string;
    status: AttendanceStatus;
    remark?: string | null;
  }>;
}

export interface RecordAttendanceResult {
  date: string;
  recordedCount: number;
  records: AttendanceHistoryItem[];
  triggeredWarnings: AttendanceWarningAlert[];
}

export interface UpdateAttendancePayload {
  status?: AttendanceStatus;
  remark?: string | null;
}

export interface AttendanceHistoryQuery {
  page?: number;
  limit?: number;
  studentId?: string;
  status?: AttendanceStatus;
  from?: string;
  to?: string;
  order?: 'asc' | 'desc';
}

export interface AttendanceSummariesResponse {
  threshold: number;
  flaggedCount: number;
  summaries: StudentAttendanceSummary[];
}

export type VisitDecision = 'CONFIRMED' | 'RESCHEDULE_REQUESTED';

export interface SupervisorVisitItem {
  id: string;
  placementId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  advisorId: string;
  advisorName: string;
  advisorEmail: string;
  advisorPhoneNumber: string | null;
  companyName: string;
  scheduledAt: string;
  purpose: string;
  location: string;
  status: SupervisionVisitStatus;
  supervisorNote: string | null;
  proposedRescheduleAt: string | null;
  respondedAt: string | null;
  observations: string | null;
  recommendations: string | null;
  canRespond: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SupervisorVisitsQuery {
  status?: SupervisionVisitStatus;
  studentId?: string;
  page?: number;
  limit?: number;
}

export interface RespondToVisitPayload {
  decision: VisitDecision;
  supervisorNote?: string;
  proposedRescheduleAt?: string;
}

interface ChatContactStudentItem {
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  placementId: string;
}

export interface ChatContactItem {
  advisorId: string;
  advisorName: string;
  advisorEmail: string;
  advisorPhoneNumber: string | null;
  students: ChatContactStudentItem[];
  conversationId: string | null;
  lastMessagePreview: string | null;
  lastMessageAt: string | null;
  unreadCount: number;
  isOnline: boolean;
  lastSeenAt: string | null;
}

interface ChatMessageReplyPreview {
  id: string;
  senderName: string;
  content: string;
  attachmentName: string | null;
  isDeletedForAll: boolean;
}

export interface DirectChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  content: string;
  isRead: boolean;
  readAt: string | null;
  editedAt: string | null;
  deletedForAllAt: string | null;
  forwardedFromId: string | null;
  replyToId: string | null;
  replyTo: ChatMessageReplyPreview | null;
  attachmentName: string | null;
  attachmentUrl: string | null;
  attachmentType: string | null;
  attachmentSize: number | null;
  createdAt: string;
}

export interface OpenConversationResult {
  conversationId: string;
  peerId: string;
  peerName: string;
  peerEmail: string;
  placementId: string | null;
  lastMessageAt: string | null;
}

export interface ChatUploadedAttachment {
  attachmentName: string;
  attachmentUrl: string;
  attachmentType: string;
  attachmentSize: number;
}

export interface SendChatMessagePayload {
  content: string;
  replyToId?: string;
  attachmentName?: string;
  attachmentUrl?: string;
  attachmentType?: string;
  attachmentSize?: number;
}

export type FinalReportStatus = 'NOT_STARTED' | 'DRAFT' | 'SUBMITTED';

export interface SupervisorFinalReportListItem {
  reportId: string | null;
  placementId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  studentDepartment: string;
  companyName: string;
  advisorName: string | null;
  placementStatus: PlacementStatus;
  evaluationStatus: 'NOT_STARTED' | 'DRAFT' | 'SUBMITTED';
  evaluationPercentage: number | null;
  status: FinalReportStatus;
  submittedAt: string | null;
  updatedAt: string | null;
}

interface FinalReportSnapshotMetrics {
  activeTasksCount: number;
  reviewedTasksCount: number;
  submittedTasksCount: number;
  totalAwardedPoints: number;
  totalMaxPoints: number;
  evaluationPercentage: number | null;
  evaluationStatus: 'NOT_STARTED' | 'DRAFT' | 'SUBMITTED';
  attendanceDaysRecorded: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  excusedDays: number;
  attendanceRate: number;
  absenceThresholdReached: boolean;
}

export type DbuOverallExperienceRating =
  | 'EXCELLENT'
  | 'GOOD'
  | 'AVERAGE'
  | 'UNSATISFACTORY';

export type DbuProjectRating =
  | 'EXCELLENT'
  | 'VERY_GOOD'
  | 'GOOD'
  | 'SATISFACTORY'
  | 'FAIL';

export type DbuEmployAgainDecision = 'YES' | 'NO' | 'MAYBE';

interface DbuFinalReportAssessment {
  organizationBenefit: string;
  functionalArea: string;
  functionalAreaStrengths: string;
  overallExperienceRating: DbuOverallExperienceRating | null;
  observedDevelopment: string;
  completedProjectsSummary: string;
  projectRating: DbuProjectRating | null;
  wouldEmployAgain: DbuEmployAgainDecision | null;
  employAgainReason: string;
}

export interface FinalReportMonthlyAttendanceRow {
  monthNumber: 1 | 2 | 3 | 4;
  monthLabel: string;
  workingDays: number;
  absentWithPermission: number;
  absentWithoutPermission: number;
  totalAbsent: number;
}

export interface FinalReportAttendanceSummary {
  months: FinalReportMonthlyAttendanceRow[];
  totalWorkingDays: number;
  totalAbsentWithPermission: number;
  totalAbsentWithoutPermission: number;
  totalAbsent: number;
  absenceLimit: number;
  absenceStatus: 'NORMAL' | 'WARNING' | 'FAIL';
}

export interface FinalReportPerformanceCriterionRow {
  key: DbuCriterionKey;
  label: string;
  category: 'GENERAL_PERFORMANCE' | 'PERSONAL_SKILLS' | 'PROFESSIONAL_SKILLS';
  maxWeight: number;
  monthScores: [number | null, number | null, number | null, number | null];
  averageScore: number;
}

export interface FinalReportPerformanceCategoryRow {
  category: 'GENERAL_PERFORMANCE' | 'PERSONAL_SKILLS' | 'PROFESSIONAL_SKILLS';
  title: string;
  maxWeight: number;
  monthSubtotals: [number | null, number | null, number | null, number | null];
  averageScore: number;
}

export interface FinalReportPerformanceSummary {
  monthsScoredCount: number;
  monthsSubmittedCount: number;
  categories: FinalReportPerformanceCategoryRow[];
  criteria: FinalReportPerformanceCriterionRow[];
  monthTotals: [number | null, number | null, number | null, number | null];
  totalWeightedScore: number;
  overallPercentage: number;
  gradeLabel: string;
}

export interface SupervisorFinalReportDetail {
  reportId: string | null;
  placementId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  studentDepartment: string;
  academicYear: string;
  batch: string;
  placementStartDate: string;
  placementEndDate: string;
  companyName: string;
  companySector: string;
  companyAddress: string;
  supervisorName: string;
  supervisorIdentifier: string | null;
  supervisorEmail: string | null;
  supervisorPhoneNumber: string | null;
  advisorName: string | null;
  advisorEmail: string | null;
  placementStatus: PlacementStatus;
  status: FinalReportStatus;
  canEdit: boolean;
  canSubmit: boolean;
  submittedAt: string | null;
  updatedAt: string | null;
  completionSummary: string;
  tasksOverview: string;
  attendanceOverview: string;
  strengths: string;
  areasForImprovement: string;
  recommendation: string;
  autoGeneratedTasksOverview: string;
  autoGeneratedAttendanceOverview: string;
  autoGeneratedProjectsSummary: string;
  dbuAssessment: DbuFinalReportAssessment;
  metrics: FinalReportSnapshotMetrics;
  attendanceSummary: FinalReportAttendanceSummary;
  performanceSummary: FinalReportPerformanceSummary;
  pdfFileName: string | null;
  pdfUrl: string | null;
}

export interface SaveFinalReportDraftPayload {
  completionSummary: string;
  tasksOverview?: string;
  attendanceOverview?: string;
  strengths?: string;
  areasForImprovement?: string;
  recommendation?: string;
  dbuAssessment?: Partial<DbuFinalReportAssessment>;
}

export interface SubmitFinalReportPayload {
  completionSummary: string;
  tasksOverview: string;
  attendanceOverview: string;
  strengths: string;
  areasForImprovement?: string;
  recommendation: string;
  dbuAssessment: {
    organizationBenefit: string;
    functionalArea: string;
    functionalAreaStrengths: string;
    overallExperienceRating: DbuOverallExperienceRating;
    observedDevelopment: string;
    completedProjectsSummary: string;
    projectRating: DbuProjectRating;
    wouldEmployAgain: DbuEmployAgainDecision;
    employAgainReason?: string;
  };
}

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

export interface SupervisorNotificationItem {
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

export interface SupervisorNotificationsFeed {
  unreadCount: number;
  totalCount: number;
  items: SupervisorNotificationItem[];
}

export interface MonthlySheetDayCell {
  date: string | null;
  dayOfMonth: number | null;
  displayDate: string | null;
  status: AttendanceStatus | null;
  remark: string | null;
  recordId: string | null;
}

export interface MonthlySheetWeekRow {
  weekNumber: number;
  weekLabel: string;
  dateRangeLabel: string;
  monday: MonthlySheetDayCell;
  tuesday: MonthlySheetDayCell;
  wednesday: MonthlySheetDayCell;
  thursday: MonthlySheetDayCell;
  friday: MonthlySheetDayCell;
}

export interface DbuReportingPeriodSummary {
  periodNumber: number;
  startDate: string;
  endDate: string;
  label: string;
  isPeriodComplete: boolean;
}

export interface DbuMonthlyAttendanceSheet {
  month: string;
  monthLabel: string;
  periodNumber: number;
  periodStartDate: string;
  periodEndDate: string;
  nextPeriodStartDate: string | null;
  isPeriodComplete: boolean;
  placementStartDate: string;
  placementEndDate: string;
  workingDaysPolicy: 'MON_FRI';
  availablePeriods: DbuReportingPeriodSummary[];
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  companyName: string;
  supervisorName: string;
  totalAbsentInMonth: number;
  totalPresentInMonth: number;
  totalLateInMonth: number;
  totalExcusedInMonth: number;
  totalAbsentOverall: number;
  absenceThresholdReached: boolean;
  absenceFailureReached?: boolean;
  absenceStatus?: AbsenceAlertLevel;
  weeks: MonthlySheetWeekRow[];
}

export interface MonthlyMatrixDay {
  date: string;
  dayLabel: string;
  displayDate: string;
}

export interface MonthlyMatrixCell {
  attendanceId: string;
  status: AttendanceStatus;
  remark: string | null;
  isEditable: boolean;
  lockReason: string | null;
}

export interface MonthlyMatrixStudentRow {
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  placementId: string;
  isEditable: boolean;
  lockReason: string | null;
  cells: Record<string, MonthlyMatrixCell>;
}

export interface MonthlyAttendanceMatrix {
  month: string;
  monthLabel: string;
  days: MonthlyMatrixDay[];
  rows: MonthlyMatrixStudentRow[];
}
