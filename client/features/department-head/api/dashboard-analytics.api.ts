import { apiClient } from '@/lib/api-client';
import type { DepartmentHeadDashboardAnalyticsResponse } from '../types/dashboard-analytics.types';

export async function fetchDepartmentHeadDashboardAnalytics(
  batch?: string
): Promise<DepartmentHeadDashboardAnalyticsResponse> {
  const query = batch
    ? `?${new URLSearchParams({ batch }).toString()}`
    : '';
  const response = await apiClient<DepartmentHeadDashboardAnalyticsResponse>(
    `/department-head/dashboard/analytics${query}`
  );
  return response.data;
}
