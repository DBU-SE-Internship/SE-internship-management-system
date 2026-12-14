import type {
  AbsenceAlertLevelDTO,
  MonthlySheetWeekRowDTO,
} from './attendance.types';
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
  scoredMonthsCount: number;
  submittedMonthsCount: number;
}

export type DbuRubricCategoryKey =
  | 'GENERAL_PERFORMANCE'
  | 'PERSONAL_SKILLS'
  | 'PROFESSIONAL_SKILLS';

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

export interface DbuCriterionScoresDTO {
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

export interface MonthlyAttendanceSnapshotDTO {
  periodNumber: 1 | 2 | 3 | 4;
  periodStartDate: string;
  periodEndDate: string;
  isPeriodComplete: boolean;
  totalPresentInMonth: number;
  totalAbsentInMonth: number;
  totalLateInMonth: number;
  totalExcusedInMonth: number;
  cumulativeAbsentDays: number;
  absenceStatus: AbsenceAlertLevelDTO;
  weeks: MonthlySheetWeekRowDTO[];
}

export interface MonthlyDigitalSignatureDTO {
  signedByName: string;
  signedByIdentifier: string;
  signedAt: string;
}

export interface MonthlyEvaluationRecordDTO {
  monthNumber: 1 | 2 | 3 | 4;
  monthLabel: string;
  status: 'NOT_STARTED' | 'DRAFT' | 'SUBMITTED';
  scores: DbuCriterionScoresDTO;
  generalSubtotal: number;
  personalSubtotal: number;
  professionalSubtotal: number;
  totalPercentage: number;
  remark: string | null;
  updatedAt: string | null;
  submittedAt: string | null;
  submittedToHead: boolean;
  digitalSignature: MonthlyDigitalSignatureDTO | null;
  pdfFileName: string | null;
  pdfUrl: string | null;
  attendanceSnapshot: MonthlyAttendanceSnapshotDTO | null;
}

export interface DepartmentHeadMonthlyReportDTO {
  placementId: string;
  student: {
    id: string;
    name: string;
    identifier: string;
    department: string;
    academicYear: string;
  };
  companyName: string;
  supervisorId: string;
  supervisorName: string;
  monthNumber: 1 | 2 | 3 | 4;
  monthLabel: string;
  submittedAt: string;
  digitalSignature: MonthlyDigitalSignatureDTO | null;
  pdfFileName: string | null;
  pdfUrl: string | null;
  evaluation: MonthlyEvaluationRecordDTO;
  attendanceSheet: MonthlyAttendanceSnapshotDTO;
}

export interface ListDepartmentHeadMonthlyReportsQueryInput {
  page: number;
  limit: number;
  search?: string;
  monthNumber?: 1 | 2 | 3 | 4;
  studentId?: string;
}

export interface DbuOverallSummaryDTO {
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

export interface SupervisorEvaluationDetailDTO {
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
  monthlyEvaluations: MonthlyEvaluationRecordDTO[];
  monthlyAttendanceSheets: MonthlyAttendanceSnapshotDTO[];
  overallDbuSummary: DbuOverallSummaryDTO;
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

export interface MonthlyEvaluationActionInput {
  monthLabel?: string;
  remark?: string | null;
  signatureName?: string;
  scores: DbuCriterionScoresDTO;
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
