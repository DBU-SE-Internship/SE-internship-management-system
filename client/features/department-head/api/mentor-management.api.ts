import { apiClient } from '@/lib/api-client';
import type { ApiResponse, PaginatedResponse } from '@/types/api.types';
import type { UserStatus } from '@/types/auth.types';
import type {
  MentorAssignedStudent,
  MentorAssignedStudentsFilters,
  MentorCapacityUpdateRequest,
  MentorCapacityUpdateResult,
  MentorDetails,
  MentorListFilters,
  MentorListItem,
  MentorManagementOverview,
  MentorWorkload,
  MentorWorkloadFilters,
  PaginatedResult,
} from '../types/mentor-management.types';

function buildQuery(
  filters: Record<string, string | number | undefined>
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== '') {
      params.set(key, String(value));
    }
  }
  return `?${params.toString()}`;
}

export async function fetchMentors(
  filters: MentorListFilters
): Promise<PaginatedResult<MentorListItem>> {
  const response = await apiClient<
    MentorListItem[],
    PaginatedResponse<MentorListItem>
  >(
    `/department-head/mentors${buildQuery({
      page: filters.page,
      limit: filters.limit,
      search: filters.search,
      status: filters.status,
    })}`
  );
  return { items: response.data, pagination: response.pagination };
}

export async function fetchMentor(
  mentorId: string
): Promise<MentorDetails> {
  const response = await apiClient<MentorDetails>(
    `/department-head/mentors/${encodeURIComponent(mentorId)}`
  );
  return response.data;
}

export async function updateMentorAccountStatus(
  mentorId: string,
  status: Extract<UserStatus, 'ACTIVE' | 'INACTIVE'>
): Promise<void> {
  await apiClient(
    `/department-head/mentors/${encodeURIComponent(mentorId)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }
  );
}

export async function fetchMentorWorkloads(
  filters: MentorWorkloadFilters
): Promise<PaginatedResult<MentorWorkload>> {
  const response = await apiClient<
    MentorWorkload[],
    PaginatedResponse<MentorWorkload>
  >(
    `/department-head/mentors/workload${buildQuery({
      page: filters.page,
      limit: filters.limit,
      search: filters.search,
      accountStatus: filters.accountStatus,
    })}`
  );
  return { items: response.data, pagination: response.pagination };
}

export async function updateMentorCapacity(
  mentorId: string,
  input: MentorCapacityUpdateRequest
): Promise<MentorCapacityUpdateResult> {
  const response = await apiClient<MentorCapacityUpdateResult>(
    `/department-head/mentors/${encodeURIComponent(mentorId)}/capacity`,
    {
      method: 'PATCH',
      body: JSON.stringify(input),
    }
  );
  return response.data;
}

export async function fetchMentorAssignedStudents(
  mentorId: string,
  filters: MentorAssignedStudentsFilters
): Promise<PaginatedResult<MentorAssignedStudent>> {
  const response = await apiClient<
    MentorAssignedStudent[],
    PaginatedResponse<MentorAssignedStudent>
  >(
    `/department-head/mentors/${encodeURIComponent(mentorId)}/assigned-students${buildQuery({
      page: filters.page,
      limit: filters.limit,
      search: filters.search,
      academicYear: filters.academicYear,
      status: filters.status,
      currentOnly: filters.currentOnly ? 'true' : undefined,
    })}`
  );
  return { items: response.data, pagination: response.pagination };
}

export async function fetchMentorManagementOverview(): Promise<MentorManagementOverview> {
  const response = await apiClient<
    MentorManagementOverview,
    ApiResponse<MentorManagementOverview>
  >('/department-head/mentors/overview');
  return response.data;
}
