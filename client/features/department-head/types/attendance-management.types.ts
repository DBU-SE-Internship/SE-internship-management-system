import type { PaginationMeta } from '@/types/api.types';

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';

export interface AttendanceFilters {
  page: number;
  limit: number;
  student?: string;
  studentId?: string;
  company?: string;
  date?: string;
  from?: string;
  to?: string;
  status?: AttendanceStatus;
  order?: 'asc' | 'desc';
}

export interface AttendanceRecord {
  id: string;
  placementId: string;
  date: string;
  status: AttendanceStatus;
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

export interface PaginatedAttendance {
  items: AttendanceRecord[];
  pagination: PaginationMeta;
}

export interface AttendanceTotals {
  totalRecords: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  excusedDays: number;
  effectiveAttendedDays: number;
  attendanceRate: number;
}

export interface AttendancePeriodSummary extends AttendanceTotals {
  periodKey: string;
  periodLabel: string;
}

export interface StudentAttendanceSummary extends AttendanceTotals {
  student: {
    userId: string;
    studentId: string;
    fullName: string;
    department: string | null;
    program: string | null;
  };
  weeklySummaries: AttendancePeriodSummary[];
  monthlySummaries: AttendancePeriodSummary[];
  records: AttendanceRecord[];
}

export interface MonthlyAttendanceCalendarRecord {
  id: string;
  date: string;
  status: AttendanceStatus;
  remark: string | null;
}

export interface MonthlyAttendanceStudent {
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
  records: MonthlyAttendanceCalendarRecord[];
}

export interface MonthlyAttendanceRoster {
  month: string;
  monthLabel: string;
  students: MonthlyAttendanceStudent[];
}

export interface AttendanceReportSummary extends AttendanceTotals {
  studentsWithRecords: number;
  byStatus: Record<AttendanceStatus, number>;
  period: {
    from: string | null;
    to: string | null;
  };
}
