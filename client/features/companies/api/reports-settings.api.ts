import { apiClient } from '@/lib/api-client';
import type {
  CompanyRepSettingsResult,
  CompanyReportsQuery,
  CompanyReportsResult,
  UpdateCompanyRepSettingsDTO,
} from '../types/reports-settings.types';

function buildQuery(params: Record<string, string | undefined>): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      sp.set(key, value);
    }
  });
  const encoded = sp.toString();
  return encoded ? `?${encoded}` : '';
}

export async function fetchMyCompanyReports(
  query: CompanyReportsQuery = {}
): Promise<CompanyReportsResult> {
  const qs = buildQuery({
    academicYear: query.academicYear,
    placementStatus: query.placementStatus,
    supervisorId: query.supervisorId,
    search: query.search,
  });

  const res = await apiClient<CompanyReportsResult>(
    `/companies/me/reports${qs}`
  );
  if (!res.data) {
    throw new Error('Failed to load company internship reports.');
  }
  return res.data;
}

export async function fetchMyCompanyRepSettings(): Promise<CompanyRepSettingsResult> {
  const res = await apiClient<CompanyRepSettingsResult>(
    '/companies/me/settings'
  );
  if (!res.data) {
    throw new Error('Failed to load representative settings.');
  }
  return res.data;
}

export async function updateMyCompanyRepSettings(
  dto: UpdateCompanyRepSettingsDTO
): Promise<CompanyRepSettingsResult> {
  const res = await apiClient<CompanyRepSettingsResult>(
    '/companies/me/settings',
    {
      method: 'PATCH',
      body: JSON.stringify(dto),
    }
  );
  if (!res.data) {
    throw new Error('Failed to update representative settings.');
  }
  return res.data;
}
