import type { PublicSelectionCriteriaSummary } from '../../companies';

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

export type PlacementStatus = 'ASSIGNED' | 'ACTIVE' | 'COMPLETED' | 'TERMINATED';

export interface StudentProfileRecord {
  id: string;
  userId: string;
  studentId: string;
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
  resumeUrl: string | null;
  isEligible: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CompanyRecord {
  id: string;
  name: string;
  industrySector: string;
  address: string;
  website: string | null;
  contactEmail: string;
  contactPhone: string;
  partnershipStatus: PartnershipStatus;
  mouStartDate: string | null;
  mouEndDate: string | null;
}

export interface CompanyCapacityRecord {
  id: string;
  companyId: string;
  academicYear: string;
  totalSlots: number;
  remainingSlots: number;
  criteria: string;
  availablePositions: string[];
  benefits: string[];
  duration: string;
  applicationDeadline: string;
  isPaid: boolean;
  status: CapacityStatus;
  approvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UploadedResumeRecord {
  id: string;
  studentId: string;
  fileUrl: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  content: Buffer;
  uploadedAt: string;
}

export interface UploadedResumeDTO {
  fileUrl: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface PlacementApplicationRecord {
  id: string;
  studentId: string;
  capacityId: string;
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
  reviewedById: string | null;
  reviewedAt: string | null;
  reviewNote: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PlacementRecord {
  id: string;
  studentId: string;
  companyId: string;
  mentorId: string | null;
  supervisorId: string | null;
  academicYear: string;
  startDate: string;
  endDate: string;
  status: PlacementStatus;
  assignmentLetterUrl?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AssignedSupervisorRecord {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string | null;
}

export interface AssignedMentorRecord {
  id: string;
  fullName: string;
  staffId: string;
  email: string;
  phoneNumber: string | null;
}

export interface PlacementCompanySummaryDTO {
  id: string;
  name: string;
  industrySector: string;
  address: string;
  contactEmail: string | null;
  contactPhone: string | null;
  website: string | null;
}

export interface AssignedSupervisorDTO {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  technicalPosition?: string | null;
  department?: string | null;
}

export interface AssignedMentorDTO {
  id: string;
  fullName: string;
  staffId: string;
  email: string;
  phoneNumber: string | null;
}

export interface StudentPlacementDTO {
  id: string;
  studentId: string;
  academicYear: string;
  startDate: string;
  endDate: string;
  status: PlacementStatus;
  assignmentLetterUrl: string;
  company: PlacementCompanySummaryDTO;
  supervisor: AssignedSupervisorDTO | null;
  mentor: AssignedMentorDTO | null;
  createdAt: string;
  updatedAt: string;
}

export interface AvailableCompanyCapacityDTO {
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
  selectionCriteria?: PublicSelectionCriteriaSummary;
}

export interface CompanyFilterOptionsDTO {
  sectors: string[];
  academicYears: string[];
}

export interface StudentEligibilityDTO {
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

export interface StudentApplicationDTO {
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

export type ReportType = 'WEEKLY' | 'FINAL';

export type ReportStatus = 'SUBMITTED' | 'REVISION_REQUESTED' | 'APPROVED';

export interface UploadedReportFileDTO {
  fileId: string;
  fileUrl: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface ReportVersionDTO {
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

export interface ReportCommentDTO {
  id: string;
  reportId: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  comment: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudentReportDTO {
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
  versions: ReportVersionDTO[];
  comments: ReportCommentDTO[];
}

export type FeedbackSourceType =
  | 'REPORT_COMMENT'
  | 'TASK_FEEDBACK'
  | 'TASK_EVALUATION'
  | 'SUPERVISION_VISIT'
  | 'FINAL_EVALUATION'
  | 'FINAL_REPORT'
  | 'DIRECT_MESSAGE';

export interface StudentFeedbackItemDTO {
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

export interface StudentFeedbackSummaryDTO {
  studentId: string;
  placementId: string | null;
  companyName: string | null;
  mentorName: string | null;
  mentorEmail: string | null;
  supervisorName: string | null;
  supervisorEmail: string | null;
  items: StudentFeedbackItemDTO[];
}

export interface StudentReportContextDTO {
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

export type StudentTaskType = 'WORKPLACE' | 'ACADEMIC_REVIEW';

export type StudentTaskStatus =
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'SUBMITTED'
  | 'COMPLETED';

export interface StudentAssignedTaskDTO {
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

export type StudentDefenseScheduleStatus =
  | 'SCHEDULED'
  | 'IN_PROGRESS'
  | 'EVALUATED'
  | 'ABSENT'
  | 'RESCHEDULED';

export type DefensePanelRoleType = 'CHAIR' | 'MEMBER' | 'SECRETARY';

export interface StudentDefensePanelMemberDTO {
  userId: string;
  fullName: string;
  email: string;
  panelRole: DefensePanelRoleType;
}

export interface StudentDefenseScheduleDTO {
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
  panelMembers: StudentDefensePanelMemberDTO[];
  evaluationSummary: {
    submittedCount: number;
    finalizedCount: number;
    averageScore: number | null;
  };
  createdAt: string;
  updatedAt: string;
}

export interface StudentAcademicMilestoneItemDTO {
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

export interface StudentAcademicMilestonesDTO {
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
  milestones: StudentAcademicMilestoneItemDTO[];
}

export type PlacementRunStatusType =
  | 'PENDING'
  | 'RUNNING'
  | 'COMPLETED'
  | 'FAILED'
  | 'FINALIZED';

export type PlacementRunReviewStatusType = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface StudentPlacementRunSummaryDTO {
  id: string;
  academicYear: string;
  status: PlacementRunStatusType;
  reviewStatus: PlacementRunReviewStatusType;
  completedAt: string | null;
  finalizedAt: string | null;
  updatedAt: string;
}

export interface StudentAssignedMentorDetailsDTO {
  mentor: AssignedMentorDTO | null;
  assignedAt: string | null;
  source: 'MENTOR_ASSIGNMENT' | 'PLACEMENT' | null;
}

export interface StudentAssignedSupervisorDetailsDTO {
  supervisor: AssignedSupervisorDTO | null;
  company: PlacementCompanySummaryDTO | null;
  placementId: string | null;
  placementStatus: PlacementStatus | null;
}

export interface StudentDashboardSummaryDTO {
  eligibility: StudentEligibilityDTO;
  placement: StudentPlacementDTO | null;
  assignedMentor: StudentAssignedMentorDetailsDTO;
  latestPlacementRun: StudentPlacementRunSummaryDTO | null;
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
  defenseSchedules: StudentDefenseScheduleDTO[];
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

export interface UploadedAppealEvidenceDTO {
  fileId: string;
  fileUrl: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface StudentAppealDTO {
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

export interface StudentDefenseEvaluationCriterionScoreDTO {
  criterionId: string;
  criterionName: string;
  description: string;
  score: number;
  maxScore: number;
}

export interface StudentDefenseEvaluationDTO {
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
  criterionScores: StudentDefenseEvaluationCriterionScoreDTO[];
}

export type DepartmentalMarkComponentKey = 'SUPERVISOR' | 'MENTOR' | 'DEFENSE';

export interface DepartmentalMarkComponentDTO {
  key: DepartmentalMarkComponentKey;
  label: string;
  score: number | null;
  maxScore: number | null;
}

export interface StudentDepartmentalGradeDTO {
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
  components: DepartmentalMarkComponentDTO[];
}

export interface StudentGradesOverviewDTO {
  finalizedEvaluations: StudentDefenseEvaluationDTO[];
  departmentalGrade: StudentDepartmentalGradeDTO | null;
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

export interface StudentNotificationDTO {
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

export interface StudentNotificationsFeedDTO {
  items: StudentNotificationDTO[];
  unreadCount: number;
  totalCount: number;
}
