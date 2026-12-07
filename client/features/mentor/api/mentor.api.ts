import { apiClient } from '@/lib/api-client';
import type {
  CreateInfoRequestPayload,
  CreateProgressFeedbackPayload,
  MentorDashboardSummary,
  MentorProgressFeedback,
  NextSupervisionVisit,
  ProgressFilterStatus,
  ProgressInfoRequest,
  StudentProgressDetail,
  StudentProgressOverviewItem,
} from '../types/mentor.types';

/**
 * Fetches the authenticated mentor's dashboard summary (#66, #67, #68).
 */
export async function fetchMentorDashboardSummary(): Promise<MentorDashboardSummary> {
  const response = await apiClient<MentorDashboardSummary>('/mentor/dashboard');
  return response.data;
}

/**
 * Fetches all upcoming non-cancelled supervision visits for the mentor.
 */
export async function fetchUpcomingSupervisionVisits(): Promise<NextSupervisionVisit[]> {
  const response = await apiClient<NextSupervisionVisit[]>('/mentor/visits/upcoming');
  return response.data;
}

/**
 * Fetches progress overview for all assigned students (#75, #78).
 */
export async function fetchStudentProgressOverview(params?: {
  status?: ProgressFilterStatus;
  search?: string;
}): Promise<StudentProgressOverviewItem[]> {
  const query = new URLSearchParams();
  if (params?.status && params.status !== 'ALL') {
    query.set('status', params.status);
  }
  if (params?.search?.trim()) {
    query.set('search', params.search.trim());
  }
  const qs = query.toString();
  const endpoint = qs ? `/mentor/progress?${qs}` : '/mentor/progress';
  const response = await apiClient<StudentProgressOverviewItem[]>(endpoint);
  return response.data;
}

/**
 * Fetches detailed progress records for one assigned student (#75, #76, #77).
 */
export async function fetchStudentProgressDetail(
  studentId: string
): Promise<StudentProgressDetail> {
  const response = await apiClient<StudentProgressDetail>(`/mentor/progress/${studentId}`);
  return response.data;
}

/**
 * Submits mentor progress feedback (#79).
 */
export async function submitProgressFeedback(
  studentId: string,
  payload: CreateProgressFeedbackPayload
): Promise<MentorProgressFeedback> {
  const response = await apiClient<MentorProgressFeedback>(
    `/mentor/progress/${studentId}/feedback`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

/**
 * Requests additional progress information from student or supervisor (#80).
 */
export async function requestAdditionalProgressInfo(
  studentId: string,
  payload: CreateInfoRequestPayload
): Promise<ProgressInfoRequest> {
  const response = await apiClient<ProgressInfoRequest>(
    `/mentor/progress/${studentId}/info-request`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}
