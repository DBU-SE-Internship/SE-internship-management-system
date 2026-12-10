import { apiClient } from '@/lib/api-client';
import type {
  AssignStudentToSupervisorDTO,
  AssignmentsListResult,
  GroupAssignStudentsDTO,
  GroupAssignmentResult,
  ListAssignmentsQuery,
  ReassignStudentSupervisorDTO,
  StudentAssignmentHistoryResult,
  SupervisorAssignmentView,
} from '../types/assignments.types';

function buildQuery(params: Record<string, string | number | undefined>): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      sp.set(key, String(value));
    }
  });
  const encoded = sp.toString();
  return encoded ? `?${encoded}` : '';
}

export async function assignStudentToSupervisor(
  dto: AssignStudentToSupervisorDTO
): Promise<SupervisorAssignmentView> {
  const res = await apiClient<SupervisorAssignmentView>(
    '/companies/me/assignments',
    {
      method: 'POST',
      body: JSON.stringify(dto),
    }
  );
  if (!res.data) {
    throw new Error('Failed to assign student to supervisor.');
  }
  return res.data;
}

export async function assignStudentsGroupToSupervisor(
  dto: GroupAssignStudentsDTO
): Promise<GroupAssignmentResult> {
  const res = await apiClient<GroupAssignmentResult>(
    '/companies/me/assignments/group',
    {
      method: 'POST',
      body: JSON.stringify(dto),
    }
  );
  if (!res.data) {
    throw new Error('Failed to complete group supervisor assignment.');
  }
  return res.data;
}

export async function fetchCompanyAssignments(
  query: ListAssignmentsQuery = {}
): Promise<AssignmentsListResult> {
  const qs = buildQuery({
    page: query.page,
    limit: query.limit,
    status: query.status,
    supervisorId: query.supervisorId,
    studentId: query.studentId,
    academicYear: query.academicYear,
    search: query.search,
  });

  const res = await apiClient<AssignmentsListResult>(
    `/companies/me/assignments${qs}`
  );
  if (!res.data) {
    throw new Error('Failed to load student-supervisor assignments.');
  }
  return res.data;
}

export async function fetchCompanyAssignmentHistory(
  query: ListAssignmentsQuery = {}
): Promise<AssignmentsListResult> {
  const qs = buildQuery({
    page: query.page,
    limit: query.limit,
    status: query.status ?? 'ALL',
    supervisorId: query.supervisorId,
    studentId: query.studentId,
    academicYear: query.academicYear,
    search: query.search,
  });

  const res = await apiClient<AssignmentsListResult>(
    `/companies/me/assignments/history${qs}`
  );
  if (!res.data) {
    throw new Error('Failed to load assignment history.');
  }
  return res.data;
}

export async function fetchAssignmentsByStudent(
  studentId: string
): Promise<StudentAssignmentHistoryResult[]> {
  const res = await apiClient<StudentAssignmentHistoryResult[]>(
    `/companies/me/assignments/by-student/${encodeURIComponent(studentId)}`
  );
  if (!res.data) {
    throw new Error('Failed to load student assignment history.');
  }
  return res.data;
}

export async function reassignStudentSupervisor(
  placementId: string,
  dto: ReassignStudentSupervisorDTO
): Promise<{
  previousAssignment: SupervisorAssignmentView;
  currentAssignment: SupervisorAssignmentView;
}> {
  const res = await apiClient<{
    previousAssignment: SupervisorAssignmentView;
    currentAssignment: SupervisorAssignmentView;
  }>(`/companies/me/assignments/${encodeURIComponent(placementId)}/reassign`, {
    method: 'PATCH',
    body: JSON.stringify(dto),
  });
  if (!res.data) {
    throw new Error('Failed to reassign student to replacement supervisor.');
  }
  return res.data;
}
