import { apiClient, apiFetchBlob } from '@/lib/api-client';
import type { PaginatedResponse } from '@/types/api.types';
import type {
  DepartmentHeadReportDataset,
  DepartmentHeadReportFilters,
  DepartmentHeadReportsOverview,
} from '../types/reports.types';
import type {
  DepartmentHeadReportSubmission,
  DepartmentHeadReportSubmissionsPage,
  ReportSubmissionSource,
} from '../types/report-submissions.types';

function buildQuery(filters: object): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (typeof value === 'string' && value.trim()) {
      params.set(key, value);
    } else if (typeof value === 'number') {
      params.set(key, String(value));
    }
  }
  return params.toString();
}

export async function fetchDepartmentHeadReportsOverview(
  academicYear?: string
): Promise<DepartmentHeadReportsOverview> {
  const query = buildQuery(academicYear ? { academicYear } : {});
  const response = await apiClient<DepartmentHeadReportsOverview>(
    `/department-head/reports/overview${query ? `?${query}` : ''}`
  );
  return response.data;
}

export async function fetchDepartmentHeadReport(
  filters: DepartmentHeadReportFilters
): Promise<DepartmentHeadReportDataset> {
  const response = await apiClient<DepartmentHeadReportDataset>(
    `/department-head/reports?${buildQuery(filters)}`
  );
  return response.data;
}

export async function fetchDepartmentHeadReportSubmissions(
  source: ReportSubmissionSource,
  filters: {
    search: string;
    academicYear?: string;
    mentorId?: string;
  },
  page: number,
  limit: number
): Promise<DepartmentHeadReportSubmissionsPage> {
  const query = buildQuery({ source, ...filters, page, limit });
  const response = await apiClient<
    DepartmentHeadReportSubmission[],
    PaginatedResponse<DepartmentHeadReportSubmission>
  >(`/department-head/reports/submissions?${query}`);
  return { data: response.data, pagination: response.pagination };
}

export async function fetchDepartmentHeadReportAttachment(
  source: ReportSubmissionSource,
  reportId: string
): Promise<{ blob: Blob; fileName: string | null }> {
  const segment = source === 'SUPERVISOR' ? 'supervisor' : 'mentor';
  return apiFetchBlob(
    `/department-head/reports/submissions/${segment}/${encodeURIComponent(reportId)}/file`
  );
}

export async function fetchDepartmentHeadReportArchive(
  source: ReportSubmissionSource,
  academicYear: string,
  mentorId?: string,
  search?: string
): Promise<{ blob: Blob; fileName: string | null }> {
  const segment = source === 'SUPERVISOR' ? 'supervisor' : 'mentor';
  const query = buildQuery({ academicYear, mentorId, search });
  return apiFetchBlob(
    `/department-head/reports/submissions/${segment}/archive?${query}`
  );
}

