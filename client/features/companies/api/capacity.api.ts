import { apiClient } from '@/lib/api-client';
import type { PaginatedResponse } from '@/types/api.types';
import type {
  CompanyCapacityDetail,
  CompanyCapacityListResult,
  CompanyCapacitySummary,
  CreateCapacityDTO,
  ListCapacitiesParams,
  UpdateCapacityDraftDTO,
} from '../types/capacity.types';

export async function listMyCapacities(
  params: ListCapacitiesParams = {}
): Promise<CompanyCapacityListResult> {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));
  if (params.status) searchParams.set('status', params.status);
  if (params.academicYear?.trim()) {
    searchParams.set('academicYear', params.academicYear.trim());
  }
  if (params.semester) searchParams.set('semester', params.semester);

  const query = searchParams.toString();
  const endpoint = query ? `/companies/me/capacities?${query}` : '/companies/me/capacities';
  const response = await apiClient<
    CompanyCapacitySummary[],
    PaginatedResponse<CompanyCapacitySummary>
  >(endpoint);

  return {
    items: response.data,
    pagination: response.pagination,
  };
}

export async function getMyCapacityById(
  capacityId: string
): Promise<CompanyCapacityDetail> {
  const response = await apiClient<CompanyCapacityDetail>(
    `/companies/me/capacities/${encodeURIComponent(capacityId)}`
  );
  return response.data;
}

export async function createCapacity(
  dto: CreateCapacityDTO
): Promise<CompanyCapacityDetail> {
  const response = await apiClient<CompanyCapacityDetail>('/companies/me/capacities', {
    method: 'POST',
    body: JSON.stringify(dto),
  });
  return response.data;
}

export async function updateMyCapacityDraft(
  capacityId: string,
  dto: UpdateCapacityDraftDTO
): Promise<CompanyCapacityDetail> {
  const response = await apiClient<CompanyCapacityDetail>(
    `/companies/me/capacities/${encodeURIComponent(capacityId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(dto),
    }
  );
  return response.data;
}

export async function deleteMyCapacityDraft(
  capacityId: string
): Promise<{ id: string }> {
  const response = await apiClient<{ id: string }>(
    `/companies/me/capacities/${encodeURIComponent(capacityId)}`,
    { method: 'DELETE' }
  );
  return response.data;
}

export async function submitMyCapacity(
  capacityId: string
): Promise<CompanyCapacityDetail> {
  const response = await apiClient<CompanyCapacityDetail>(
    `/companies/me/capacities/${encodeURIComponent(capacityId)}/submit`,
    { method: 'POST' }
  );
  return response.data;
}

export async function resubmitMyCapacity(
  capacityId: string,
  note?: string
): Promise<CompanyCapacityDetail> {
  const response = await apiClient<CompanyCapacityDetail>(
    `/companies/me/capacities/${encodeURIComponent(capacityId)}/resubmit`,
    {
      method: 'POST',
      body: JSON.stringify(note?.trim() ? { note: note.trim() } : {}),
    }
  );
  return response.data;
}
