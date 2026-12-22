import { apiClient } from '@/lib/api-client';
import type { UserStatus } from '@/types/auth.types';
import type {
  CompanySupervisorDetail,
  CompanySupervisorsListResult,
  ProvisionedSupervisorResult,
  SupervisorServiceStatus,
} from '../types/supervisors.types';

interface RegisterSupervisorPayload {
  fullName: string;
  corporateEmail: string;
  technicalPosition: string;
  department: string;
  phoneNumber?: string;
}

interface UpdateSupervisorPayload {
  fullName?: string;
  corporateEmail?: string;
  technicalPosition?: string;
  department?: string;
  phoneNumber?: string | null;
}

interface ListSupervisorsParams {
  page?: number;
  limit?: number;
  serviceStatus?: SupervisorServiceStatus;
  accountStatus?: UserStatus;
  search?: string;
}

export async function registerCompanySupervisor(
  payload: RegisterSupervisorPayload
): Promise<ProvisionedSupervisorResult> {
  const response = await apiClient<ProvisionedSupervisorResult>(
    '/companies/me/supervisors',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function listCompanySupervisors(
  params: ListSupervisorsParams = {}
): Promise<CompanySupervisorsListResult> {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.serviceStatus) qs.set('serviceStatus', params.serviceStatus);
  if (params.accountStatus) qs.set('accountStatus', params.accountStatus);
  if (params.search) qs.set('search', params.search);

  const query = qs.toString();
  const response = await apiClient<CompanySupervisorsListResult>(
    `/companies/me/supervisors${query ? `?${query}` : ''}`
  );
  return response.data;
}

export async function getCompanySupervisorById(
  supervisorId: string
): Promise<CompanySupervisorDetail> {
  const response = await apiClient<CompanySupervisorDetail>(
    `/companies/me/supervisors/${encodeURIComponent(supervisorId)}`
  );
  return response.data;
}

export async function updateCompanySupervisor(
  supervisorId: string,
  payload: UpdateSupervisorPayload
): Promise<CompanySupervisorDetail> {
  const response = await apiClient<CompanySupervisorDetail>(
    `/companies/me/supervisors/${encodeURIComponent(supervisorId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function deactivateCompanySupervisor(
  supervisorId: string
): Promise<CompanySupervisorDetail> {
  const response = await apiClient<CompanySupervisorDetail>(
    `/companies/me/supervisors/${encodeURIComponent(supervisorId)}/deactivate`,
    { method: 'PATCH' }
  );
  return response.data;
}

export async function reactivateCompanySupervisor(
  supervisorId: string
): Promise<CompanySupervisorDetail> {
  const response = await apiClient<CompanySupervisorDetail>(
    `/companies/me/supervisors/${encodeURIComponent(supervisorId)}/reactivate`,
    { method: 'PATCH' }
  );
  return response.data;
}

export async function resetCompanySupervisorPassword(
  supervisorId: string
): Promise<CompanySupervisorDetail> {
  const response = await apiClient<CompanySupervisorDetail>(
    `/companies/me/supervisors/${encodeURIComponent(supervisorId)}/reset-password`,
    { method: 'POST' }
  );
  return response.data;
}
