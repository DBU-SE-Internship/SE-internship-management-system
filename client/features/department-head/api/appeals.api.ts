import { apiClient } from '@/lib/api-client';
import type { ApiResponse } from '@/types/api.types';
import type {
  DepartmentHeadAppealDTO,
  DepartmentHeadAppealListFilters,
  DepartmentHeadAppealListResult,
  DepartmentHeadAppealsOverview,
  ReviewDepartmentHeadAppealPayload,
} from '../types/appeals.types';

function buildQuery(filters: DepartmentHeadAppealListFilters): string {
  const params = new URLSearchParams({
    page: String(filters.page),
    limit: String(filters.limit),
  });
  if (filters.status) params.set('status', filters.status);
  if (filters.category) params.set('category', filters.category);
  if (filters.search) params.set('search', filters.search);
  return `?${params.toString()}`;
}

export async function fetchDepartmentHeadAppeals(
  filters: DepartmentHeadAppealListFilters
): Promise<DepartmentHeadAppealListResult> {
  const response = await apiClient<DepartmentHeadAppealListResult>(
    `/department-head/appeals${buildQuery(filters)}`
  );
  return response.data;
}

export async function fetchDepartmentHeadAppealById(
  appealId: string
): Promise<DepartmentHeadAppealDTO> {
  const response = await apiClient<DepartmentHeadAppealDTO>(
    `/department-head/appeals/${encodeURIComponent(appealId)}`
  );
  return response.data;
}

export async function fetchDepartmentHeadAppealsOverview(): Promise<DepartmentHeadAppealsOverview> {
  const response = await apiClient<
    DepartmentHeadAppealsOverview,
    ApiResponse<DepartmentHeadAppealsOverview>
  >('/department-head/appeals/overview');
  return response.data;
}

export async function reviewDepartmentHeadAppeal(
  appealId: string,
  payload: ReviewDepartmentHeadAppealPayload
): Promise<DepartmentHeadAppealDTO> {
  const response = await apiClient<DepartmentHeadAppealDTO>(
    `/department-head/appeals/${encodeURIComponent(appealId)}/review`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export function getAppealEvidenceDownloadUrl(appealId: string): string {
  const baseUrl = (
    process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
  ).replace(/\/$/, '');
  const apiBaseUrl = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;
  return `${apiBaseUrl}/department-head/appeals/${encodeURIComponent(appealId)}/evidence`;
}
