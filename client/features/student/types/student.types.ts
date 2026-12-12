import type { PaginationMeta } from '@/types/api.types';
import type { PaginationParams } from '@/types/common.types';

export type DepartmentCode = 'SE' | 'CS' | 'DS' | 'IS' | 'IT';
export type ProgramType = 'REGULAR' | 'EXTENSION';
export type GenderType = 'MALE' | 'FEMALE';
export type EnrollmentStatus =
  | 'ACTIVE'
  | 'INACTIVE'
  | 'GRADUATED'
  | 'SUSPENDED'
  | 'WITHDRAWN';
export type PartnershipStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'EXPIRED';
export type CapacityStatus = 'PUBLISHED' | 'APPROVED' | 'CLOSED';
export type ApplicationStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN';

export interface AvailableCompanyCapacityItem {
  capacityId: string;
  companyId: string;
  companyName: string;
  industrySector: string;
  address: string;
  website: string | null;
  contactEmail: string;
  partnershipStatus: PartnershipStatus;
  title: string;
  description: string;
  specialization: string;
  location: string;
  academicYear: string;
  totalSlots: number;
  remainingSlots: number;
  maleCapacity: number | null;
  femaleCapacity: number | null;
  minimumGpa: number | null;
  requiredSkills: string[];
  criteria: string;
  availablePositions: string[];
  benefits: string[];
  duration: string;
  applicationDeadline: string;
  isPaid: boolean;
  status: CapacityStatus;
  approvedAt: string | null;
  createdAt: string;
  hasApplied: boolean;
  applicationStatus: ApplicationStatus | null;
}

export interface CompanyFilterOptions {
  sectors: string[];
  academicYears: string[];
}

export interface CompanySearchFilters extends PaginationParams {
  industrySector?: string;
  academicYear?: string;
  minSlots?: number;
  sortBy?: 'companyName' | 'remainingSlots' | 'academicYear' | 'createdAt';
}

export interface StudentEligibility {
  userId: string;
  studentId: string;
  fullName: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  gender: GenderType | null;
  email: string;
  phoneNumber: string | null;
  department: DepartmentCode;
  program: ProgramType;
  batch: string;
  enrollmentStatus: EnrollmentStatus;
  academicYear: string;
  cgpa: number | null;
  skills: string[];
  isEligible: boolean;
  accountStatus: string;
  hasActivePlacement: boolean;
  applicationCycle: {
    isOpen: boolean;
    batchEligible: boolean;
    canAccessOpportunities: boolean;
  };
  canApply: boolean;
  reasons: string[];
}

export interface SubmitApplicationPayload {
  capacityId: string;
  priority: number;
  preferredPosition?: string;
  preferredLocation: string;
  skills: string[];
  coverNote?: string;
}

export interface StudentApplicationItem {
  id: string;
  studentId: string;
  capacityId: string;
  opportunityTitle: string;
  companyId: string;
  companyName: string;
  industrySector: string;
  address: string;
  academicYear: string;
  priority: number;
  preferredPosition: string | null;
  preferredLocation: string;
  skills: string[];
  cgpaSnapshot: number | null;
  resumeUrl: string | null;
  resumeFileName: string | null;
  previousExperience: string | null;
  certificateUrl: string | null;
  certificateFileName: string | null;
  coverNote: string | null;
  status: ApplicationStatus;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CompanyListResult {
  items: AvailableCompanyCapacityItem[];
  pagination: PaginationMeta;
}

export type PlacementStatus = 'ASSIGNED' | 'ACTIVE' | 'COMPLETED' | 'TERMINATED';

export interface PlacementCompanySummary {
  id: string;
  name: string;
  industrySector: string;
  address: string;
  contactEmail: string | null;
  contactPhone: string | null;
  website: string | null;
}

export interface AssignedSupervisor {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string | null;
}

export interface AssignedMentor {
  id: string;
  fullName: string;
  staffId: string;
  email: string;
  phoneNumber: string | null;
}

export interface StudentPlacementDetails {
  id: string;
  studentId: string;
  academicYear: string;
  startDate: string;
  endDate: string;
  status: PlacementStatus;
  assignmentLetterUrl: string;
  company: PlacementCompanySummary;
  supervisor: AssignedSupervisor | null;
  mentor: AssignedMentor | null;
  createdAt: string;
  updatedAt: string;
}

export type ReportType = 'WEEKLY' | 'FINAL';

export type ReportStatus = 'SUBMITTED' | 'REVISION_REQUESTED' | 'APPROVED';

export interface UploadedReportFileResult {
  fileId: string;
  fileUrl: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface ReportVersionItem {
  id: string;
  reportId: string;
  versionNumber: number;
  title: string;
  summary: string;
  fileUrl: string;
  fileName: string | null;
  mimeType: string | null;
  sizeBytes: number | null;
  weekStartDate: string | null;
  weekEndDate: string | null;
  mondayActivity: string | null;
  tuesdayActivity: string | null;
  wednesdayActivity: string | null;
  thursdayActivity: string | null;
  fridayActivity: string | null;
  saturdayActivity: string | null;
  sundayActivity: string | null;
  submittedAt: string;
}

export interface ReportCommentItem {
  id: string;
  reportId: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  comment: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudentReportItem {
  id: string;
  placementId: string;
  studentId: string;
  reportType: ReportType;
  weekNumber: number | null;
  title: string;
  summary: string;
  fileUrl: string;
  fileName: string | null;
  mimeType: string | null;
  sizeBytes: number | null;
  weekStartDate: string | null;
  weekEndDate: string | null;
  mondayActivity: string | null;
  tuesdayActivity: string | null;
  wednesdayActivity: string | null;
  thursdayActivity: string | null;
  fridayActivity: string | null;
  saturdayActivity: string | null;
  sundayActivity: string | null;
  acceptedByMentorName: string | null;
  acceptedByMentorAt: string | null;
  mentorSignature: string | null;
  departmentComments: string | null;
  status: ReportStatus;
  currentVersion: number;
  canEdit: boolean;
  editDeadline: string | null;
  submittedAt: string;
  updatedAt: string;
  versions: ReportVersionItem[];
  comments: ReportCommentItem[];
}

export interface StudentReportContext {
  studentName: string;
  studentIdentifier: string;
  department: DepartmentCode;
  placementId: string | null;
  placementStatus: PlacementStatus | null;
  companyName: string | null;
  mentorName: string | null;
  supervisorName: string | null;
  hasAssignedMentor: boolean;
  hasAssignedSupervisor: boolean;
  canSubmitReport: boolean;
}

export interface WeeklyLogFieldsPayload {
  weekStartDate?: string;
  weekEndDate?: string;
  mondayActivity?: string;
  tuesdayActivity?: string;
  wednesdayActivity?: string;
  thursdayActivity?: string;
  fridayActivity?: string;
  saturdayActivity?: string;
  sundayActivity?: string;
}

export interface SubmitReportPayload extends WeeklyLogFieldsPayload {
  reportType: ReportType;
  weekNumber?: number;
  title: string;
  summary: string;
  fileUrl: string;
  fileName?: string;
}

export interface ResubmitReportPayload extends WeeklyLogFieldsPayload {
  title: string;
  summary: string;
  fileUrl: string;
  fileName?: string;
}

export interface UpdateReportPayload extends WeeklyLogFieldsPayload {
  weekNumber?: number;
  title: string;
  summary: string;
  fileUrl?: string;
  fileName?: string;
}

export type FeedbackSourceType =
  | 'REPORT_COMMENT'
  | 'TASK_FEEDBACK'
  | 'TASK_EVALUATION'
  | 'SUPERVISION_VISIT'
  | 'FINAL_EVALUATION'
  | 'FINAL_REPORT'
  | 'DIRECT_MESSAGE';

export interface StudentFeedbackItem {
  id: string;
  sourceType: FeedbackSourceType;
  sourceTitle: string;
  authorId: string | null;
  authorName: string;
  authorRole: string;
  comment: string;
  ratingOrScore: string | null;
  relatedEntityId: string | null;
  createdAt: string;
}

export interface StudentFeedbackSummary {
  studentId: string;
  placementId: string | null;
  companyName: string | null;
  mentorName: string | null;
  mentorEmail: string | null;
  supervisorName: string | null;
  supervisorEmail: string | null;
  items: StudentFeedbackItem[];
}

export type SupervisorTaskStatus =
  | 'ASSIGNED'
  | 'SUBMITTED'
  | 'REVIEWED'
  | 'RETURNED'
  | 'CANCELLED';

export type SupervisorTaskType = 'TASK' | 'PROJECT';

export type SubmissionReviewStatus =
  | 'PENDING_REVIEW'
  | 'APPROVED'
  | 'RETURNED';

export interface UploadedTaskAttachmentResult {
  id: string;
  attachmentName: string;
  attachmentUrl: string;
  attachmentMimeType: string;
  attachmentSizeBytes: number;
}

export interface StudentTaskSubmissionItem {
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

export interface StudentTaskEvaluationItem {
  id: string;
  taskId: string;
  placementId: string;
  supervisorId: string;
  studentId: string;
  awardedScore: number;
  feedback: string;
  evaluatedAt: string;
  updatedAt: string;
}

export interface StudentAssignedTaskItem {
  id: string;
  placementId: string;
  supervisorId: string;
  taskType: SupervisorTaskType;
  projectName: string | null;
  title: string;
  instructions: string;
  maxScore: number;
  awardedScore: number | null;
  dueDate: string | null;
  attachmentName: string | null;
  attachmentUrl: string | null;
  attachmentMimeType: string | null;
  attachmentSizeBytes: number | null;
  status: SupervisorTaskStatus;
  canSubmit: boolean;
  submissions: StudentTaskSubmissionItem[];
  activeEvaluation: StudentTaskEvaluationItem | null;
  createdAt: string;
  updatedAt: string;
}

export interface SubmitTaskWorkPayload {
  submissionText: string;
  attachmentName?: string;
  attachmentUrl?: string;
  attachmentMimeType?: string;
  attachmentSizeBytes?: number;
  repositoryUrl?: string;
  liveDemoUrl?: string;
}

export type StudentTaskType = 'WORKPLACE' | 'ACADEMIC_REVIEW';

export type StudentTaskStatus =
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'SUBMITTED'
  | 'COMPLETED';

export interface StudentPlacementTaskItem {
  id: string;
  placementId: string;
  studentId: string;
  assignedById: string;
  assignedByName: string;
  assignedByRole: string;
  taskType: StudentTaskType;
  title: string;
  description: string;
  dueDate: string | null;
  status: StudentTaskStatus;
  requiresArtifact: boolean;
  studentNote: string | null;
  attachmentUrl: string | null;
  startedAt: string | null;
  submittedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateStudentTaskProgressPayload {
  status: StudentTaskStatus;
  studentNote?: string;
  attachmentUrl?: string;
}

export type StudentDefenseScheduleStatus =
  | 'SCHEDULED'
  | 'IN_PROGRESS'
  | 'EVALUATED'
  | 'ABSENT'
  | 'RESCHEDULED';

export type DefensePanelRoleType = 'CHAIR' | 'MEMBER' | 'SECRETARY';

export interface StudentDefensePanelMemberItem {
  userId: string;
  fullName: string;
  email: string;
  panelRole: DefensePanelRoleType;
}

export interface StudentDefenseScheduleItem {
  id: string;
  projectTitle: string;
  status: StudentDefenseScheduleStatus;
  statusLabel: string;
  scheduledStartTime: string;
  scheduledEndTime: string;
  meetingLink: string | null;
  room: {
    id: string;
    name: string;
    buildingLocation: string;
    date: string;
    sessionWindow: string;
  };
  panelMembers: StudentDefensePanelMemberItem[];
  evaluationSummary: {
    submittedCount: number;
    finalizedCount: number;
    averageScore: number | null;
  };
  createdAt: string;
  updatedAt: string;
}

export interface StudentAcademicMilestoneItem {
  key:
    | 'INTERNSHIP_START'
    | 'INTERIM_REPORT_DEADLINE'
    | 'FINAL_REPORT_DEADLINE'
    | 'INTERNSHIP_END'
    | 'DEFENSE_SESSION';
  title: string;
  description: string;
  date: string;
  status: 'UPCOMING' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE' | 'RESCHEDULED';
}

export interface StudentAcademicMilestones {
  hasPlacement: boolean;
  placementId: string | null;
  companyName: string | null;
  academicYear: string | null;
  internshipStartDate: string | null;
  internshipEndDate: string | null;
  interimReportDeadline: string | null;
  finalReportDeadline: string | null;
  interimReportStatus: ReportStatus | null;
  finalReportStatus: ReportStatus | null;
  milestones: StudentAcademicMilestoneItem[];
}

export type PlacementRunStatusType =
  | 'PENDING'
  | 'RUNNING'
  | 'COMPLETED'
  | 'FAILED'
  | 'FINALIZED';

export type PlacementRunReviewStatusType = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface StudentPlacementRunSummary {
  id: string;
  academicYear: string;
  status: PlacementRunStatusType;
  reviewStatus: PlacementRunReviewStatusType;
  completedAt: string | null;
  finalizedAt: string | null;
  updatedAt: string;
}

export interface StudentAssignedMentorDetails {
  mentor: AssignedMentor | null;
  assignedAt: string | null;
  source: 'MENTOR_ASSIGNMENT' | 'PLACEMENT' | null;
}

export interface StudentAssignedSupervisorDetails {
  supervisor: AssignedSupervisor | null;
  company: PlacementCompanySummary | null;
  placementId: string | null;
  placementStatus: PlacementStatus | null;
}

export interface StudentDashboardSummary {
  eligibility: StudentEligibility;
  placement: StudentPlacementDetails | null;
  assignedMentor: StudentAssignedMentorDetails;
  latestPlacementRun: StudentPlacementRunSummary | null;
  applicationsSummary: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
    withdrawn: number;
  };
  tasksSummary: {
    total: number;
    pending: number;
    inProgress: number;
    submitted: number;
    completed: number;
  };
  reportsSummary: {
    total: number;
    submitted: number;
    revisionRequested: number;
    approved: number;
  };
  appealsSummary: {
    total: number;
    open: number;
    underReview: number;
    resolved: number;
    dismissed: number;
  };
  gradesSummary: {
    finalizedEvaluationCount: number;
    isDepartmentalResultPublished: boolean;
    totalScore: number | null;
    totalMaxScore: number | null;
    letterGrade: string | null;
  };
  unreadNotificationsCount: number;
  defenseSchedules: StudentDefenseScheduleItem[];
}

export type AppealCategoryType =
  | 'PLACEMENT'
  | 'EVALUATION'
  | 'ATTENDANCE'
  | 'OTHER';

export type AppealStatusType =
  | 'OPEN'
  | 'UNDER_REVIEW'
  | 'RESOLVED'
  | 'DISMISSED';

export interface UploadedAppealEvidenceResult {
  fileId: string;
  fileUrl: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface SubmitAppealPayload {
  category: AppealCategoryType;
  subject: string;
  description: string;
  evidenceUrl?: string;
}

export interface UpdateAppealPayload {
  category?: AppealCategoryType;
  subject?: string;
  description?: string;
  evidenceUrl?: string | null;
}

export interface StudentAppealItem {
  id: string;
  studentId: string;
  category: AppealCategoryType;
  subject: string;
  description: string;
  evidenceUrl: string | null;
  evidenceFileName: string | null;
  evidenceMimeType: string | null;
  evidenceSizeBytes: number | null;
  status: AppealStatusType;
  resolutionNote: string | null;
  reviewedById: string | null;
  reviewerName: string | null;
  resolvedAt: string | null;
  canModify: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StudentDefenseEvaluationCriterionScore {
  criterionId: string;
  criterionName: string;
  description: string;
  score: number;
  maxScore: number;
}

export interface StudentDefenseEvaluationItem {
  id: string;
  scheduleId: string;
  projectTitle: string;
  defenseStatus: StudentDefenseScheduleStatus;
  defenseDate: string;
  roomName: string;
  evaluatorId: string;
  evaluatorName: string;
  evaluatorRoleLabel: string;
  totalScore: number;
  totalMaxScore: number;
  remarks: string | null;
  isFinalized: boolean;
  submittedAt: string | null;
  criterionScores: StudentDefenseEvaluationCriterionScore[];
}

export type DepartmentalMarkComponentKey = 'SUPERVISOR' | 'MENTOR' | 'DEFENSE';

export interface DepartmentalMarkComponent {
  key: DepartmentalMarkComponentKey;
  label: string;
  score: number | null;
  maxScore: number | null;
}

export interface StudentDepartmentalGrade {
  id: string;
  placementId: string;
  academicYear: string;
  companyName: string;
  totalScore: number;
  totalMaxScore: number;
  percentage: number;
  letterGrade: string | null;
  remarks: string | null;
  isPublished: boolean;
  publishedAt: string | null;
  publisherName: string | null;
  components: DepartmentalMarkComponent[];
}

export interface StudentGradesOverview {
  finalizedEvaluations: StudentDefenseEvaluationItem[];
  departmentalGrade: StudentDepartmentalGrade | null;
  isDepartmentalResultPublished: boolean;
  hasFinalizedEvaluations: boolean;
}

export type NotificationCategoryType =
  | 'PLACEMENT'
  | 'REPORT'
  | 'TASK'
  | 'DEFENSE'
  | 'APPEAL'
  | 'SYSTEM';

export interface StudentNotificationItem {
  id: string;
  recipientId: string;
  title: string;
  message: string;
  type: NotificationCategoryType;
  entityType: string | null;
  entityId: string | null;
  actionHref: string;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface StudentNotificationsFeed {
  items: StudentNotificationItem[];
  unreadCount: number;
  totalCount: number;
}
