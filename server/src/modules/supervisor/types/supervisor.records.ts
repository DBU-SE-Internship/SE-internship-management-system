import type { PlacementStatus } from './dashboard.types';
import type {
  StudentEvaluationStatus,
  StudentFinalReportStatus,
  StudentSex,
} from './students.types';

export type SupervisorTaskStatus =
  | 'ASSIGNED'
  | 'SUBMITTED'
  | 'REVIEWED'
  | 'RETURNED'
  | 'CANCELLED';

export type SupervisorTaskType = 'TASK' | 'PROJECT';
export type SubmissionReviewStatus = 'PENDING_REVIEW' | 'APPROVED' | 'RETURNED';

export interface SupervisorPlacementRecord {
  id: string;
  supervisorId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  studentEmail: string;
  studentPhoneNumber: string | null;
  studentSex: StudentSex | null;
  studentUniversity: string;
  studentDepartment: string;
  academicYear: string;
  batch: string;
  companyId: string;
  companyName: string;
  companySector: string;
  companyAddress: string;
  advisorId: string | null;
  advisorName: string | null;
  advisorIdentifier: string | null;
  advisorEmail: string | null;
  advisorPhoneNumber: string | null;
  supervisorIdentifier?: string | null;
  supervisorEmail?: string | null;
  supervisorPhoneNumber?: string | null;
  startDate: string;
  endDate: string;
  status: PlacementStatus;
}

export interface SupervisorProjectRecord {
  id: string;
  supervisorId: string;
  title: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SupervisorTaskRecord {
  id: string;
  placementId: string;
  supervisorId: string;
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
  createdAt: string;
  updatedAt: string;
  cancelledAt: string | null;
  cancelReason: string | null;
}

export interface TaskSubmissionRecord {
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

export interface StoredAttachmentRecord {
  id: string;
  attachmentName: string;
  attachmentMimeType: string;
  attachmentSizeBytes: number;
  uploadedById: string;
  content: Buffer;
  uploadedAt: string;
}

export interface TaskEvaluationRecord {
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

export interface AttendanceRecord {
  id: string;
  placementId: string;
  supervisorId: string;
  date: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
  remark: string | null;
}

export interface EvaluationSummaryRecord {
  placementId: string;
  status: StudentEvaluationStatus;
  percentage: number | null;
  submittedAt: string | null;
}

export interface FinalReportSummaryRecord {
  placementId: string;
  status: StudentFinalReportStatus;
  submittedAt: string | null;
}

export function recordBelongsToSupervisor(
  recordSupervisorId: string | null | undefined,
  supervisorId: string
): boolean {
  return Boolean(recordSupervisorId && recordSupervisorId === supervisorId);
}
