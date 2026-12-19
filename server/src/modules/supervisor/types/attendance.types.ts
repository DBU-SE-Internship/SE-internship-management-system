import type { PlacementStatus } from './dashboard.types';
import type { StudentEvaluationStatus } from './students.types';

export type AttendanceStatusDTO = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
export type AbsenceAlertLevelDTO = 'NORMAL' | 'WARNING' | 'FAIL';

export interface AttendanceHistoryItemDTO {
  id: string;
  placementId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  date: string;
  status: AttendanceStatusDTO;
  remark: string | null;
  isEditable: boolean;
  lockReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AttendancePeriodSummaryDTO {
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

export interface StudentAttendanceSummaryDTO {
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
  absenceFailureReached: boolean;
  absenceStatus: AbsenceAlertLevelDTO;
  remainingBeforeThreshold: number;
  weeklySummaries: AttendancePeriodSummaryDTO[];
  monthlySummaries: AttendancePeriodSummaryDTO[];
}

interface DailyAttendanceSheetRowDTO {
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  placementId: string;
  placementStatus: PlacementStatus;
  evaluationStatus: StudentEvaluationStatus;
  attendanceId: string | null;
  status: AttendanceStatusDTO | null;
  remark: string | null;
  isEditable: boolean;
  lockReason: string | null;
  absentDaysTotal: number;
  absenceThresholdReached: boolean;
  absenceFailureReached: boolean;
  absenceStatus: AbsenceAlertLevelDTO;
}

export interface DailyAttendanceSheetDTO {
  date: string;
  rows: DailyAttendanceSheetRowDTO[];
}

export interface AttendanceWarningEventPayload {
  eventType: 'ATTENDANCE_RECORDED' | 'ATTENDANCE_WARNING_5_ABSENT';
  placementId: string;
  supervisorId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  advisorId: string | null;
  date: string;
  status: AttendanceStatusDTO;
  totalAbsentDays: number;
  threshold: number;
  absenceFailureReached: boolean;
  absenceStatus: AbsenceAlertLevelDTO;
  crossedThresholdNow: boolean;
  occurredAt: string;
}

export interface RecordAttendanceResultDTO {
  date: string;
  recordedCount: number;
  records: AttendanceHistoryItemDTO[];
  triggeredWarnings: AttendanceWarningEventPayload[];
}

export interface AttendanceSummariesResponseDTO {
  threshold: number;
  flaggedCount: number;
  summaries: StudentAttendanceSummaryDTO[];
}

export interface FlaggedAttendanceStudentDTO {
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  studentEmail: string;
  placementId: string;
  placementStatus: PlacementStatus;
  companyId: string;
  companyName: string;
  supervisorId: string;
  advisorId: string | null;
  totalDaysRecorded: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  excusedDays: number;
  threshold: number;
  latestAbsenceDate: string | null;
}

export interface StudentAttendanceViewDTO {
  placementId: string;
  companyName: string;
  placementStatus: PlacementStatus;
  totalDaysRecorded: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  excusedDays: number;
  attendanceRate: number;
  threshold: number;
  absenceThresholdReached: boolean;
  records: Array<{
    id: string;
    date: string;
    status: AttendanceStatusDTO;
    remark: string | null;
  }>;
}

export interface MentorStudentProgressDTO {
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  placementId: string;
  placementStatus: PlacementStatus;
  companyName: string;
  attendanceSummary: StudentAttendanceSummaryDTO;
  tasksSummary: {
    totalActiveTasks: number;
    assignedCount: number;
    submittedCount: number;
    reviewedCount: number;
    returnedCount: number;
    cancelledCount: number;
    recentTasks: Array<{
      id: string;
      taskType: 'TASK' | 'PROJECT';
      projectName: string | null;
      title: string;
      status: 'ASSIGNED' | 'SUBMITTED' | 'REVIEWED' | 'RETURNED' | 'CANCELLED';
      maxScore: number;
      awardedScore: number | null;
      dueDate: string | null;
      updatedAt: string;
    }>;
  };
}

export interface AttendancePlacementContext {
  id: string;
  supervisorId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  studentEmail: string;
  companyId: string;
  companyName: string;
  advisorId: string | null;
  startDate: string;
  endDate: string;
  status: PlacementStatus;
  evaluationStatus: StudentEvaluationStatus;
}

export interface StoredAttendanceEntry {
  id: string;
  placementId: string;
  supervisorId: string;
  studentId: string;
  date: string;
  status: AttendanceStatusDTO;
  remark: string | null;
  createdAt: string;
  updatedAt: string;
}

interface RecordAttendanceEntryInput {
  studentId: string;
  status: AttendanceStatusDTO;
  remark?: string | null;
}

export interface RecordAttendanceNormalizedInput {
  date: string;
  entries: RecordAttendanceEntryInput[];
}

export interface UpdateAttendanceInput {
  status?: AttendanceStatusDTO;
  remark?: string | null;
}

export interface ListAttendanceQueryInput {
  page: number;
  limit: number;
  studentId?: string;
  status?: AttendanceStatusDTO;
  from?: string;
  to?: string;
  order: 'asc' | 'desc';
}

export interface MonthlySheetDayCellDTO {
  date: string | null;
  dayOfMonth: number | null;
  displayDate: string | null;
  status: AttendanceStatusDTO | null;
  remark: string | null;
  recordId: string | null;
}

export interface MonthlySheetWeekRowDTO {
  weekNumber: number;
  weekLabel: string;
  dateRangeLabel: string;
  monday: MonthlySheetDayCellDTO;
  tuesday: MonthlySheetDayCellDTO;
  wednesday: MonthlySheetDayCellDTO;
  thursday: MonthlySheetDayCellDTO;
  friday: MonthlySheetDayCellDTO;
}

export interface DbuReportingPeriodSummaryDTO {
  periodNumber: number;
  startDate: string;
  endDate: string;
  label: string;
  isPeriodComplete: boolean;
}

export interface DbuMonthlyAttendanceSheetDTO {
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
  availablePeriods: DbuReportingPeriodSummaryDTO[];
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
  absenceFailureReached: boolean;
  absenceStatus: AbsenceAlertLevelDTO;
  weeks: MonthlySheetWeekRowDTO[];
}

export interface MonthlyMatrixDayDTO {
  date: string;
  dayLabel: string;
  displayDate: string;
}

export interface MonthlyMatrixCellDTO {
  attendanceId: string;
  status: AttendanceStatusDTO;
  remark: string | null;
  isEditable: boolean;
  lockReason: string | null;
}

export interface MonthlyMatrixStudentRowDTO {
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  placementId: string;
  isEditable: boolean;
  lockReason: string | null;
  cells: Record<string, MonthlyMatrixCellDTO>;
}

export interface MonthlyAttendanceMatrixDTO {
  month: string;
  monthLabel: string;
  days: MonthlyMatrixDayDTO[];
  rows: MonthlyMatrixStudentRowDTO[];
}
