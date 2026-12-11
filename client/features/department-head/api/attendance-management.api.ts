import { apiClient } from '@/lib/api-client';
import type {
  ApiResponse,
  PaginatedResponse,
} from '@/types/api.types';
import type {
  AttendanceFilters,
  AttendanceRecord,
  AttendanceReportSummary,
  MonthlyAttendanceRoster,
  PaginatedAttendance,
  StudentAttendanceSummary,
} from '../types/attendance-management.types';

function buildQuery<T extends object>(filters: T): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (
      (typeof value === 'string' && value !== '') ||
      typeof value === 'number'
    ) {
      params.set(key, String(value));
    }
  }
  return `?${params.toString()}`;
}

export async function fetchDepartmentHeadAttendance(
  filters: AttendanceFilters
): Promise<PaginatedAttendance> {
  const response = await apiClient<
    AttendanceRecord[],
    PaginatedResponse<AttendanceRecord>
  >(`/department-head/attendance${buildQuery(filters)}`);
  return { items: response.data, pagination: response.pagination };
}

export async function fetchDepartmentHeadAttendanceReportSummary(
  filters: AttendanceFilters
): Promise<AttendanceReportSummary> {
  const response = await apiClient<
    AttendanceReportSummary,
    ApiResponse<AttendanceReportSummary>
  >(
    `/department-head/attendance/report-summary${buildQuery({
      student: filters.student,
      studentId: filters.studentId,
      company: filters.company,
      date: filters.date,
      from: filters.from,
      to: filters.to,
      status: filters.status,
    })}`
  );
  return response.data;
}

export async function fetchDepartmentHeadMonthlyAttendanceRoster(
  month: string,
  search = ''
): Promise<MonthlyAttendanceRoster> {
  const response = await apiClient<
    MonthlyAttendanceRoster,
    ApiResponse<MonthlyAttendanceRoster>
  >(
    `/department-head/attendance/monthly-roster${buildQuery({
      month,
      search,
    })}`
  );
  return response.data;
}

export async function fetchDepartmentHeadStudentAttendanceSummary(
  studentId: string,
  filters: Pick<AttendanceFilters, 'from' | 'to'> = {}
): Promise<StudentAttendanceSummary> {
  const response = await apiClient<
    StudentAttendanceSummary,
    ApiResponse<StudentAttendanceSummary>
  >(
    `/department-head/attendance/students/${encodeURIComponent(studentId)}/summary${buildQuery(
      filters
    )}`
  );
  return response.data;
}

export async function fetchDepartmentHeadAttendanceRecord(
  attendanceId: string
): Promise<AttendanceRecord> {
  const response = await apiClient<
    AttendanceRecord,
    ApiResponse<AttendanceRecord>
  >(
    `/department-head/attendance/${encodeURIComponent(attendanceId)}`
  );
  return response.data;
}
