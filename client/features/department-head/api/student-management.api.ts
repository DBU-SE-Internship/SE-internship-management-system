import { apiClient } from '@/lib/api-client';
import type {
  ApiResponse,
  PaginatedResponse,
} from '@/types/api.types';
import type {
  AvailableMentor,
  DepartmentHeadStudent,
  DepartmentHeadStudentProfile,
  PaginatedResult,
  StudentPlacementCapacityOption,
  StudentListFilters,
  StudentManagementOverview,
  StudentMentorAssignment,
} from '../types/student-management.types';
import type { UserStatus } from '@/types/auth.types';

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

export async function fetchDepartmentHeadStudents(
  filters: StudentListFilters
): Promise<PaginatedResult<DepartmentHeadStudent>> {
  const response = await apiClient<
    DepartmentHeadStudent[],
    PaginatedResponse<DepartmentHeadStudent>
  >(
    `/department-head/students${buildQuery({
      page: filters.page,
      limit: filters.limit,
      search: filters.search,
      academicYear: filters.academicYear,
      mentorAssignmentStatus: filters.mentorAssignmentStatus,
    })}`
  );
  return { items: response.data, pagination: response.pagination };
}

export async function fetchDepartmentHeadStudent(
  studentId: string
): Promise<DepartmentHeadStudentProfile> {
  const response = await apiClient<
    DepartmentHeadStudentProfile,
    ApiResponse<DepartmentHeadStudentProfile>
  >(`/department-head/students/${encodeURIComponent(studentId)}`);
  return response.data;
}

export async function updateStudentAccountStatus(
  studentId: string,
  status: Extract<UserStatus, 'ACTIVE' | 'INACTIVE'>
): Promise<void> {
  await apiClient(
    `/department-head/students/${encodeURIComponent(studentId)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }
  );
}

export async function fetchStudentPlacementOptions(
  studentId: string
): Promise<StudentPlacementCapacityOption[]> {
  const response = await apiClient<StudentPlacementCapacityOption[]>(
    `/department-head/students/${encodeURIComponent(studentId)}/placement-options`
  );
  return response.data;
}

export async function assignStudentPlacement(
  studentId: string,
  capacityId: string
): Promise<void> {
  await apiClient(
    `/department-head/students/${encodeURIComponent(studentId)}/placement`,
    {
      method: 'POST',
      body: JSON.stringify({ capacityId }),
    }
  );
}

export async function unassignStudentPlacement(
  studentId: string
): Promise<void> {
  await apiClient(
    `/department-head/students/${encodeURIComponent(studentId)}/placement`,
    { method: 'DELETE' }
  );
}

export async function fetchAvailableMentors(filters: {
  page: number;
  limit: number;
  search?: string;
}): Promise<PaginatedResult<AvailableMentor>> {
  const response = await apiClient<
    AvailableMentor[],
    PaginatedResponse<AvailableMentor>
  >(
    `/department-head/mentors/available${buildQuery({
      page: filters.page,
      limit: filters.limit,
      search: filters.search,
    })}`
  );
  return { items: response.data, pagination: response.pagination };
}

export async function assignMentorToStudent(
  studentId: string,
  mentorId: string
): Promise<StudentMentorAssignment> {
  const response = await apiClient<
    StudentMentorAssignment,
    ApiResponse<StudentMentorAssignment>
  >(
    `/department-head/students/${encodeURIComponent(studentId)}/mentor-assignment`,
    {
      method: 'POST',
      body: JSON.stringify({ mentorId }),
    }
  );
  return response.data;
}

export async function reassignMentorForStudent(
  studentId: string,
  mentorId: string
): Promise<StudentMentorAssignment> {
  const response = await apiClient<
    StudentMentorAssignment,
    ApiResponse<StudentMentorAssignment>
  >(
    `/department-head/students/${encodeURIComponent(studentId)}/mentor-assignment/reassign`,
    {
      method: 'POST',
      body: JSON.stringify({ mentorId }),
    }
  );
  return response.data;
}

export async function fetchStudentManagementOverview(): Promise<StudentManagementOverview> {
  const [allStudents, assignedStudents, unassignedStudents, availableMentors] =
    await Promise.all([
      fetchDepartmentHeadStudents({
        page: 1,
        limit: 1,
        mentorAssignmentStatus: 'ALL',
      }),
      fetchDepartmentHeadStudents({
        page: 1,
        limit: 1,
        mentorAssignmentStatus: 'ASSIGNED',
      }),
      fetchDepartmentHeadStudents({
        page: 1,
        limit: 1,
        mentorAssignmentStatus: 'NOT_ASSIGNED',
      }),
      fetchAvailableMentors({ page: 1, limit: 1 }),
    ]);

  return {
    totalStudents: allStudents.pagination.totalItems,
    assignedStudents: assignedStudents.pagination.totalItems,
    unassignedStudents: unassignedStudents.pagination.totalItems,
    availableMentors: availableMentors.pagination.totalItems,
  };
}
