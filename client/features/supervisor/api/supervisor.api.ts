import { apiClient } from '@/lib/api-client';
import type { SupervisorDashboardSummary } from '../types/supervisor.types';

/**
 * Fetches the authenticated supervisor's aggregated dashboard summary (#89-#93).
 */
export async function fetchSupervisorDashboardSummary(): Promise<SupervisorDashboardSummary> {
  const response = await apiClient<SupervisorDashboardSummary>('/supervisor/dashboard');
  return response.data;
}
