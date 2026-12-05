import { apiClient } from '@/lib/api-client';
import type { PaginatedResponse } from '@/types/api.types';
import type {
  AssignedStudentListItem,
  AssignedStudentsQuery,
  StudentDetails,
  SupervisorDashboardSummary,
} from '../types/supervisor.types';

/**
 * Fetches the authenticated supervisor's aggregated dashboard summary (#89-#93).
 */
export async function fetchSupervisorDashboardSummary(): Promise<SupervisorDashboardSummary> {
  const response = await apiClient<SupervisorDashboardSummary>('/supervisor/dashboard');
  return response.data;
}

/**
 * Fetches paginated assigned students for the authenticated supervisor (FR-2.1).
 */
export async function fetchAssignedStudents(
  query: AssignedStudentsQuery = {}
): Promise<PaginatedResponse<AssignedStudentListItem>> {
  const params = new URLSearchParams();
  if (query.page) params.set('page', String(query.page));
  if (query.limit) params.set('limit', String(query.limit));
  if (query.search?.trim()) params.set('search', query.search.trim());
  if (query.status) params.set('status', query.status);
  if (query.sortBy) params.set('sortBy', query.sortBy);
  if (query.order) params.set('order', query.order);

  const qs = params.toString();
  const endpoint = qs ? `/supervisor/students?${qs}` : '/supervisor/students';
  const response = await apiClient<AssignedStudentListItem[]>(endpoint);
  return response as unknown as PaginatedResponse<AssignedStudentListItem>;
}

/**
 * Fetches permitted profile, placement, Academic Advisor contact, and activity
 * summaries for a specific assigned student (FR-2.2 - FR-2.5).
 */
export async function fetchAssignedStudentDetails(
  studentId: string
): Promise<StudentDetails> {
  const response = await apiClient<StudentDetails>(
    `/supervisor/students/${encodeURIComponent(studentId)}`
  );
  return response.data;
}
