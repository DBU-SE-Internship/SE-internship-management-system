import { apiClient } from '@/lib/api-client';
import type { PaginatedResponse } from '@/types/api.types';
import type {
  CompanyListFilters,
  CompanyListResult,
  CompanyStatus,
  CreateInternshipOpportunityPayload,
  InternshipOpportunity,
  InternshipOpportunityStatus,
  ManagedCompanyDetails,
  ManagedCompanySummary,
  UpdateCompanyProfilePayload,
  UpdateInternshipOpportunityPayload,
} from '../types/company-management.types';

function buildCompanyQuery(filters: CompanyListFilters): string {
  const params = new URLSearchParams({
    page: String(filters.page),
    limit: String(filters.limit),
  });
  if (filters.search?.trim()) params.set('search', filters.search.trim());
  if (filters.status) params.set('status', filters.status);
  return `?${params.toString()}`;
}

export async function fetchManagedCompanies(
  filters: CompanyListFilters
): Promise<CompanyListResult> {
  const response = await apiClient<
    ManagedCompanySummary[],
    PaginatedResponse<ManagedCompanySummary>
  >(`/department-head/companies${buildCompanyQuery(filters)}`);

  return { items: response.data, pagination: response.pagination };
}

export async function fetchManagedCompany(
  companyId: string
): Promise<ManagedCompanyDetails> {
  const response = await apiClient<ManagedCompanyDetails>(
    `/department-head/companies/${encodeURIComponent(companyId)}`
  );
  return response.data;
}

export async function updateManagedCompanyProfile(
  companyId: string,
  payload: UpdateCompanyProfilePayload
): Promise<ManagedCompanyDetails> {
  const response = await apiClient<ManagedCompanyDetails>(
    `/department-head/companies/${encodeURIComponent(companyId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function updateManagedCompanyStatus(
  companyId: string,
  status: Extract<CompanyStatus, 'ACTIVE' | 'SUSPENDED'>
): Promise<ManagedCompanyDetails> {
  const response = await apiClient<ManagedCompanyDetails>(
    `/department-head/companies/${encodeURIComponent(companyId)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }
  );
  return response.data;
}

export async function updateCompanyOpportunity(
  companyId: string,
  opportunityId: string,
  payload: UpdateInternshipOpportunityPayload
): Promise<InternshipOpportunity> {
  const response = await apiClient<InternshipOpportunity>(
    `/companies/${encodeURIComponent(companyId)}/opportunities/${encodeURIComponent(opportunityId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function createCompanyOpportunity(
  companyId: string,
  payload: CreateInternshipOpportunityPayload,
  action: 'SAVE_DRAFT' | 'PUBLISH'
): Promise<InternshipOpportunity> {
  const response = await apiClient<InternshipOpportunity>(
    `/companies/${encodeURIComponent(companyId)}/opportunities`,
    {
      method: 'POST',
      body: JSON.stringify({ ...payload, action }),
    }
  );
  return response.data;
}

export async function updateCompanyOpportunityStatus(
  companyId: string,
  opportunityId: string,
  status: InternshipOpportunityStatus
): Promise<InternshipOpportunity> {
  const response = await apiClient<InternshipOpportunity>(
    `/companies/${encodeURIComponent(companyId)}/opportunities/${encodeURIComponent(opportunityId)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }
  );
  return response.data;
}
