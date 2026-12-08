export type SupervisorTaskStatus =
  | 'ASSIGNED'
  | 'SUBMITTED'
  | 'REVIEWED'
  | 'RETURNED'
  | 'CANCELLED';

export type SupervisorTaskType = 'TASK' | 'PROJECT';
export type SubmissionReviewStatus = 'PENDING_REVIEW' | 'APPROVED' | 'RETURNED';

export type TaskAssignmentScope = 'SPECIFIC_STUDENT' | 'ALL_ASSIGNED_STUDENTS';

export interface SupervisorProjectDTO {
  id: string;
  supervisorId: string;
  title: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UploadedAttachmentDTO {
  id: string;
  attachmentName: string;
  attachmentUrl: string;
  attachmentMimeType: string;
  attachmentSizeBytes: number;
}

export interface TaskSubmissionDTO {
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

export interface TaskEvaluationDTO {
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

export interface SupervisorTaskListItemDTO {
  id: string;
  placementId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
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
  submissionsCount: number;
  latestSubmissionVersion: number | null;
  latestSubmittedAt: string | null;
  hasEvaluation: boolean;
  evaluationLocked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SupervisorTaskDetailDTO extends SupervisorTaskListItemDTO {
  cancelledAt: string | null;
  cancelReason: string | null;
  canEdit: boolean;
  canHardDelete: boolean;
  canCancel: boolean;
  canReview: boolean;
  canEditScore: boolean;
  submissions: TaskSubmissionDTO[];
  activeEvaluation: TaskEvaluationDTO | null;
}

export interface CreateTasksResultDTO {
  assignmentScope: TaskAssignmentScope;
  createdCount: number;
  skippedCount: number;
  tasks: SupervisorTaskDetailDTO[];
}

export interface StudentFacingTaskDTO {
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
  submissions: TaskSubmissionDTO[];
  activeEvaluation: TaskEvaluationDTO | null;
  createdAt: string;
  updatedAt: string;
}

export interface ListTasksQuery {
  page: number;
  limit: number;
  studentId?: string;
  status?: SupervisorTaskStatus;
  search?: string;
  sortBy: 'updatedAt' | 'createdAt' | 'dueDate' | 'title' | 'status' | 'studentName';
  order: 'asc' | 'desc';
}

export interface CreateTaskInput {
  assignmentScope: TaskAssignmentScope;
  studentId?: string;
  taskType: SupervisorTaskType;
  projectName?: string | null;
  title: string;
  instructions: string;
  maxScore: number;
  dueDate?: string | null;
  attachmentName?: string | null;
  attachmentUrl?: string | null;
  attachmentMimeType?: string | null;
  attachmentSizeBytes?: number | null;
}

export interface UpdateTaskInput {
  taskType?: SupervisorTaskType;
  projectName?: string | null;
  title?: string;
  instructions?: string;
  maxScore?: number;
  dueDate?: string | null;
  attachmentName?: string | null;
  attachmentUrl?: string | null;
  attachmentMimeType?: string | null;
  attachmentSizeBytes?: number | null;
}

export interface CancelTaskInput {
  reason?: string;
}

export interface ReviewTaskInput {
  decision: 'REVIEWED' | 'RETURNED';
  feedback: string;
  awardedScore?: number;
}

export interface UpdateTaskScoreInput {
  awardedScore: number;
  feedback?: string;
}

export interface ListStudentTasksQuery {
  status?: SupervisorTaskStatus;
}

export interface SubmitStudentTaskInput {
  submissionText: string;
  attachmentName?: string | null;
  attachmentUrl?: string | null;
  attachmentMimeType?: string | null;
  attachmentSizeBytes?: number | null;
  repositoryUrl?: string | null;
  liveDemoUrl?: string | null;
}
