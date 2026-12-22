import { apiClient } from '@/lib/api-client';
import type { PaginatedResponse } from '@/types/api.types';
import type {
  CompanyInvitationPayload,
  CompanyOnboardingStatus,
  CompanyProfileDetail,
  CompanySummary,
  CompanyVerificationStatusDetail,
  CompleteCompanyProfileDTO,
  ProvisionedCompanyRepResult,
  RegisterExistingCompanyRepDTO,
  UpdateCompanyProfileDTO,
} from '../types/companies.types';

export interface ListCompaniesParams {
  page?: number;
  limit?: number;
  search?: string;
  partnershipStatus?: string;
  verificationStatus?: string;
}

export async function listCompanies(
  params: ListCompaniesParams = {}
): Promise<PaginatedResponse<CompanySummary>> {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));
  if (params.search) searchParams.set('search', params.search);
  if (params.partnershipStatus) {
    searchParams.set('partnershipStatus', params.partnershipStatus);
  }
  if (params.verificationStatus) {
    searchParams.set('verificationStatus', params.verificationStatus);
  }

  const query = searchParams.toString();
  const endpoint = query ? `/companies?${query}` : '/companies';
  return apiClient<CompanySummary[]>(endpoint) as Promise<
    PaginatedResponse<CompanySummary>
  >;
}

export async function registerRepresentativeForCompany(
  companyId: string,
  dto: RegisterExistingCompanyRepDTO
): Promise<ProvisionedCompanyRepResult> {
  const response = await apiClient<ProvisionedCompanyRepResult>(
    `/companies/${companyId}/representatives`,
    {
      method: 'POST',
      body: JSON.stringify(dto),
    }
  );
  return response.data;
}

export async function resendCompanyRepInvitation(
  companyId: string,
  userId: string
): Promise<{ invitation: CompanyInvitationPayload; temporaryPassword: string }> {
  const response = await apiClient<{
    invitation: CompanyInvitationPayload;
    temporaryPassword: string;
  }>(`/companies/${companyId}/representatives/${userId}/resend-invitation`, {
    method: 'POST',
  });
  return response.data;
}

export async function getMyCompanyOnboardingStatus(): Promise<CompanyOnboardingStatus> {
  const response = await apiClient<CompanyOnboardingStatus>(
    '/companies/me/onboarding-status'
  );
  return response.data;
}

export async function getMyCompanyProfile(): Promise<CompanyProfileDetail> {
  const response = await apiClient<CompanyProfileDetail>('/companies/me');
  return response.data;
}

export async function completeMyCompanyProfile(
  dto: CompleteCompanyProfileDTO
): Promise<CompanyProfileDetail> {
  const response = await apiClient<CompanyProfileDetail>(
    '/companies/me/complete-profile',
    {
      method: 'POST',
      body: JSON.stringify(dto),
    }
  );
  return response.data;
}

export async function updateMyCompanyProfile(
  dto: UpdateCompanyProfileDTO
): Promise<CompanyProfileDetail> {
  const response = await apiClient<CompanyProfileDetail>('/companies/me', {
    method: 'PATCH',
    body: JSON.stringify(dto),
  });
  return response.data;
}

export async function getMyCompanyVerificationStatus(): Promise<CompanyVerificationStatusDetail> {
  const response = await apiClient<CompanyVerificationStatusDetail>(
    '/companies/me/verification-status'
  );
  return response.data;
}
