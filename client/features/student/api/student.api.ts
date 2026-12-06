import { apiClient } from '@/lib/api-client';
import type { PaginatedResponse } from '@/types/api.types';
import type {
  ApplicationStatus,
  AvailableCompanyCapacityItem,
  CompanyFilterOptions,
  CompanyListResult,
  CompanySearchFilters,
  StudentApplicationItem,
  StudentEligibility,
  StudentPlacementDetails,
  SubmitApplicationPayload,
  UploadedResumeResult,
} from '../types/student.types';

export const STUDENT_API_ORIGIN = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'
).replace(/\/api$/, '');

function buildQueryString(filters: CompanySearchFilters): string {
  const params = new URLSearchParams();

  if (filters.page) params.set('page', String(filters.page));
  if (filters.limit) params.set('limit', String(filters.limit));
  if (filters.search?.trim()) params.set('search', filters.search.trim());
  if (filters.industrySector) params.set('industrySector', filters.industrySector);
  if (filters.academicYear) params.set('academicYear', filters.academicYear);
  if (filters.minSlots !== undefined && filters.minSlots > 0) {
    params.set('minSlots', String(filters.minSlots));
  }
  if (filters.sortBy) params.set('sortBy', filters.sortBy);
  if (filters.order) params.set('order', filters.order);

  const query = params.toString();
  return query ? `?${query}` : '';
}

export async function fetchAvailableCompanies(
  filters: CompanySearchFilters = {}
): Promise<CompanyListResult> {
  const queryString = buildQueryString(filters);
  const response = (await apiClient<AvailableCompanyCapacityItem[]>(
    `/student/companies${queryString}`
  )) as unknown as PaginatedResponse<AvailableCompanyCapacityItem>;

  return {
    items: response.data,
    pagination: response.pagination,
  };
}

export async function fetchCompanyFilters(): Promise<CompanyFilterOptions> {
  const response = await apiClient<CompanyFilterOptions>('/student/companies/filters');
  return response.data;
}

export async function fetchStudentEligibility(): Promise<StudentEligibility> {
  const response = await apiClient<StudentEligibility>('/student/eligibility');
  return response.data;
}

export async function fetchStudentApplications(
  status?: ApplicationStatus
): Promise<StudentApplicationItem[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  const response = await apiClient<StudentApplicationItem[]>(
    `/student/applications${query}`
  );
  return response.data;
}

async function uploadStudentAttachment(
  endpoint: '/student/resumes' | '/student/documents',
  file: File
): Promise<UploadedResumeResult> {
  const response = await apiClient<UploadedResumeResult>(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': file.type || 'application/octet-stream',
      'X-File-Name': encodeURIComponent(file.name),
    },
    body: file,
  });
  return response.data;
}

export async function uploadStudentResume(
  file: File
): Promise<UploadedResumeResult> {
  return uploadStudentAttachment('/student/resumes', file);
}

export async function uploadStudentCertificate(
  file: File
): Promise<UploadedResumeResult> {
  return uploadStudentAttachment('/student/documents', file);
}

export async function submitInternshipApplication(
  payload: SubmitApplicationPayload
): Promise<StudentApplicationItem> {
  const response = await apiClient<StudentApplicationItem>('/student/applications', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response.data;
}

export async function withdrawInternshipApplication(
  applicationId: string
): Promise<StudentApplicationItem> {
  const response = await apiClient<StudentApplicationItem>(
    `/student/applications/${encodeURIComponent(applicationId)}/withdraw`,
    {
      method: 'PATCH',
    }
  );
  return response.data;
}

export async function fetchStudentPlacement(): Promise<StudentPlacementDetails | null> {
  const response = await apiClient<StudentPlacementDetails | null>(
    '/student/placement'
  );
  return response.data;
}
