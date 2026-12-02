import { apiClient } from '@/lib/api-client';
import type { MentorDashboardSummary } from '../types/mentor.types';

/**
 * Fetches the authenticated mentor's dashboard summary (#66, #67, #68).
 */
export async function fetchMentorDashboardSummary(): Promise<MentorDashboardSummary> {
  const response = await apiClient<MentorDashboardSummary>('/mentor/dashboard');
  return response.data;
}
