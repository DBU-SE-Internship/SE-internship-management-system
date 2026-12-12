import { apiClient } from '@/lib/api-client';
import type { PaginatedResponse } from '@/types/api.types';
import type {
  PlacementApplication,
  PlacementApplicationStudentGroup,
  PlacementApplicationStudentGroupsFilters,
  PlacementApplicationStudentGroupsResult,
  PlacementApplicationSummary,
  PlacementApplicationsFilters,
  PlacementApplicationsListResult,
  PlacementRun,
  PlacementRunFilters,
  PlacementRunListResult,
  PlacementRunSummary,
} from '../types/placement-management.types';

function buildApplicationQuery(filters: PlacementApplicationsFilters): string {
  const params = new URLSearchParams({
    page: String(filters.page),
    limit: String(filters.limit),
  });
  if (filters.academicYear) params.set('academicYear', filters.academicYear);
  if (filters.status) params.set('status', filters.status);
  return `?${params.toString()}`;
}

function buildRunQuery(filters: PlacementRunFilters): string {
  const params = new URLSearchParams({
    page: String(filters.page),
    limit: String(filters.limit),
  });
  if (filters.academicYear) params.set('academicYear', filters.academicYear);
  if (filters.status) params.set('status', filters.status);
  return `?${params.toString()}`;
}

export async function fetchPlacementApplications(
  filters: PlacementApplicationsFilters
): Promise<PlacementApplicationsListResult> {
  const response = await apiClient<
    PlacementApplication[],
    PaginatedResponse<PlacementApplication>
  >(`/department-head/placements/applications${buildApplicationQuery(filters)}`);
  return { items: response.data, pagination: response.pagination };
}

export async function fetchPlacementAcademicYears(): Promise<string[]> {
  const response = await apiClient<string[]>('/department-head/placements/application-years');
  return response.data;
}

export async function fetchPlacementApplicationStudentGroups(
  filters: PlacementApplicationStudentGroupsFilters
): Promise<PlacementApplicationStudentGroupsResult> {
  const params = new URLSearchParams(buildApplicationQuery(filters).slice(1));
  params.set('participation', filters.participation);
  const response = await apiClient<
    PlacementApplicationStudentGroup[],
    PaginatedResponse<PlacementApplicationStudentGroup>
  >(
    `/department-head/placements/applications/by-student?${params.toString()}`
  );
  return { items: response.data, pagination: response.pagination };
}

export async function fetchPlacementApplicationSummary(
  academicYear: string
): Promise<PlacementApplicationSummary> {
  const params = new URLSearchParams({ academicYear });
  const response = await apiClient<PlacementApplicationSummary>(
    `/department-head/placements/applications/summary?${params.toString()}`
  );
  return response.data;
}
export async function fetchPlacementApplication(
  applicationId: string
): Promise<PlacementApplication> {
  const response = await apiClient<PlacementApplication>(
    `/department-head/placements/applications/${encodeURIComponent(applicationId)}`
  );
  return response.data;
}

export async function fetchPlacementRuns(
  filters: PlacementRunFilters
): Promise<PlacementRunListResult> {
  const response = await apiClient<
    PlacementRunSummary[],
    PaginatedResponse<PlacementRunSummary>
  >(`/department-head/placements/runs${buildRunQuery(filters)}`);
  return { items: response.data, pagination: response.pagination };
}

export async function fetchPlacementRun(runId: string): Promise<PlacementRun> {
  const response = await apiClient<PlacementRun>(
    `/department-head/placements/runs/${encodeURIComponent(runId)}`
  );
  return response.data;
}

export async function createPlacementRun(
  academicYear: string
): Promise<PlacementRun> {
  const response = await apiClient<PlacementRun>(
    '/department-head/placements/runs',
    {
      method: 'POST',
      body: JSON.stringify({ academicYear }),
    }
  );
  return response.data;
}

export async function deletePlacementRun(runId: string): Promise<{ id: string }> {
  const response = await apiClient<{ id: string }>(
    `/department-head/placements/runs/${encodeURIComponent(runId)}`,
    { method: 'DELETE' }
  );
  return response.data;
}

export async function reverseFinalizedPlacementRun(
  runId: string
): Promise<PlacementRun> {
  const response = await apiClient<PlacementRun>(
    `/department-head/placements/runs/${encodeURIComponent(runId)}/reverse-finalization`,
    { method: 'POST' }
  );
  return response.data;
}

export async function generatePlacementRun(
  runId: string
): Promise<PlacementRun> {
  const response = await apiClient<PlacementRun>(
    `/department-head/placements/runs/${encodeURIComponent(runId)}/match`,
    { method: 'POST' }
  );
  return response.data;
}

export async function reviewPlacementRun(
  runId: string,
  status: 'APPROVED' | 'REJECTED',
  note?: string
): Promise<PlacementRun> {
  const response = await apiClient<PlacementRun>(
    `/department-head/placements/runs/${encodeURIComponent(runId)}/review`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status, ...(note ? { note } : {}) }),
    }
  );
  return response.data;
}
