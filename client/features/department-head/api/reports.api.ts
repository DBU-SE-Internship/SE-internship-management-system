import { apiClient } from '@/lib/api-client';
import type {
  DepartmentHeadReportDataset,
  DepartmentHeadReportFilters,
  DepartmentHeadReportsOverview,
} from '../types/reports.types';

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

