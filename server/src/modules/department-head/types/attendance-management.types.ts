import type { PaginationMeta } from '../../../shared/types/common.types';

export type DepartmentHeadAttendanceStatus =
  | 'PRESENT'
  | 'ABSENT'
  | 'LATE'
  | 'EXCUSED';

export interface DepartmentHeadAttendanceFilters {
  page: number;
  limit: number;
  student?: string;
  studentId?: string;
  company?: string;
  date?: string;
  from?: string;
  to?: string;
  status?: DepartmentHeadAttendanceStatus;
  order: 'asc' | 'desc';
}

export interface DepartmentHeadAttendanceRecordDTO {
  id: string;
  placementId: string;
  date: string;
  status: DepartmentHeadAttendanceStatus;
  remark: string | null;
  createdAt: string;
  updatedAt: string;
  student: {
    userId: string;
    studentId: string;
    fullName: string;
  };
  company: {
    id: string;
    name: string;
  };
  supervisor: {
    id: string;
    name: string;
  };
  placement: {
    academicYear: string;
    status: string;
  };
}

export interface DepartmentHeadAttendanceListResultDTO {
  items: DepartmentHeadAttendanceRecordDTO[];
  pagination: PaginationMeta;
}

export interface DepartmentHeadAttendanceTotalsDTO {
  totalRecords: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  excusedDays: number;
  effectiveAttendedDays: number;
  attendanceRate: number;
}

export interface DepartmentHeadAttendanceSummaryRecord {
  date: Date;
  status: DepartmentHeadAttendanceStatus;
}

export interface DepartmentHeadAttendancePeriodSummaryDTO
  extends DepartmentHeadAttendanceTotalsDTO {
  periodKey: string;
  periodLabel: string;
}

export interface DepartmentHeadStudentAttendanceSummaryDTO
  extends DepartmentHeadAttendanceTotalsDTO {
  student: {
    userId: string;
    studentId: string;
    fullName: string;
    department: string | null;
    program: string | null;
  };
  weeklySummaries: DepartmentHeadAttendancePeriodSummaryDTO[];
  monthlySummaries: DepartmentHeadAttendancePeriodSummaryDTO[];
  records: DepartmentHeadAttendanceRecordDTO[];
}

export interface DepartmentHeadMonthlyAttendanceCalendarRecordDTO {
  id: string;
  date: string;
  status: DepartmentHeadAttendanceStatus;
  remark: string | null;
}

export interface DepartmentHeadMonthlyAttendanceStudentDTO {
  placementId: string;
  student: {
    userId: string;
    studentId: string;
    fullName: string;
    department: string | null;
    program: string | null;
  };
  company: {
    id: string;
    name: string;
  };
  supervisor: {
    id: string;
    name: string;
  } | null;
  records: DepartmentHeadMonthlyAttendanceCalendarRecordDTO[];
}

export interface DepartmentHeadMonthlyAttendanceRosterDTO {
  month: string;
  monthLabel: string;
  students: DepartmentHeadMonthlyAttendanceStudentDTO[];
}

export interface DepartmentHeadAttendanceReportSummaryDTO
  extends DepartmentHeadAttendanceTotalsDTO {
  studentsWithRecords: number;
  byStatus: Record<DepartmentHeadAttendanceStatus, number>;
  period: {
    from: string | null;
    to: string | null;
  };
}
