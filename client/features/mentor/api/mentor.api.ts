import { apiClient } from '@/lib/api-client';
import type { MentorDashboardSummary, NextSupervisionVisit } from '../types/mentor.types';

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
