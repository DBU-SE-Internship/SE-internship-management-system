import type {
  EvaluationSummaryRecord,
  SupervisorTaskRecord,
} from './supervisor.records';

export interface EvaluationTaskBreakdownItemDTO {
  id: string;
  taskType: 'TASK' | 'PROJECT';
  projectName: string | null;
  title: string;
  status: SupervisorTaskRecord['status'];
  maxScore: number;
  awardedScore: number;
  effectiveScore: number;
  isUnsubmittedOrUnreviewed: boolean;
  dueDate: string | null;
}

export interface WeightedTaskComponentDTO {
  weight: number;
  rawMaxScore: number;
  rawAwardedScore: number;
  weightedScore: number;
  tasksCount: number;
  reviewedCount: number;
  scoringSource?: 'DIRECT_EVALUATION' | 'PROJECT_TASKS';
  directScore?: number | null;
  tasks: EvaluationTaskBreakdownItemDTO[];
}

export interface WeightedAttendanceComponentDTO {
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

export interface ExcludedCancelledTaskDTO {
  id: string;
  taskType: 'TASK' | 'PROJECT';
  projectName: string | null;
  title: string;
  maxScore: number;
  cancelReason: string | null;
}

export interface SupervisorEvaluationListItemDTO {
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  placementId: string;
  placementStatus: string;
  finalProjectWeight: number;
  dailyContributionsWeight: number;
  attendanceWeight: number;
  finalProjectScore: number;
  dailyContributionsScore: number;
  attendanceScore: number;
  totalPercentage: number;
  rawTasksMaxScore: number;
  rawTasksAwardedScore: number;
  status: 'DRAFT' | 'SUBMITTED';
  submittedAt: string | null;
}

export interface SupervisorEvaluationDetailDTO {
  placementId: string;
  student: {
    id: string;
    name: string;
    identifier: string;
    department: string;
    academicYear: string;
  };
  status: 'DRAFT' | 'SUBMITTED';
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
    finalProject: WeightedTaskComponentDTO;
    dailyContributions: WeightedTaskComponentDTO;
    attendance: WeightedAttendanceComponentDTO;
  };
  cancelledTasks: ExcludedCancelledTaskDTO[];
  rawTasksMaxScore: number;
  rawTasksAwardedScore: number;
  totalPercentage: number;
}

export interface StudentEvaluationViewDTO {
  submitted: boolean;
  evaluation: {
    placementId: string;
    status: 'SUBMITTED';
    finalProjectScore: number;
    dailyContributionsScore: number;
    attendanceScore: number;
    totalPercentage: number;
    comment: string | null;
    submittedAt: string;
  } | null;
}

export interface EvaluationDraftInput {
  comment?: string | null;
  finalProjectWeight?: number;
  dailyContributionsWeight?: number;
  attendanceWeight?: number;
  finalProjectScore?: number | null;
  dailyContributionsScore?: number | null;
  attendanceScore?: number | null;
}

export interface SubmitEvaluationInput {
  comment?: string | null;
  finalProjectWeight?: number;
  dailyContributionsWeight?: number;
  attendanceWeight?: number;
  finalProjectScore?: number | null;
  dailyContributionsScore?: number | null;
  attendanceScore?: number | null;
}

export interface ComputedWeightedEvaluation {
  finalProject: WeightedTaskComponentDTO;
  dailyContributions: WeightedTaskComponentDTO;
  attendance: WeightedAttendanceComponentDTO;
  cancelledTasks: ExcludedCancelledTaskDTO[];
  rawTasksMaxScore: number;
  rawTasksAwardedScore: number;
  totalPercentage: number;
}

export interface EvaluationRecordDetails extends EvaluationSummaryRecord {
  comment: string | null;
  finalProjectWeight: number;
  dailyContributionsWeight: number;
  attendanceWeight: number;
  finalProjectScore: number | null;
  dailyContributionsScore: number | null;
  attendanceScore: number | null;
}
