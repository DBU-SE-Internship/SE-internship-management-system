import { apiClient, apiFetchBlob } from '@/lib/api-client';
import type { PaginatedResponse, PaginationMeta } from '@/types/api.types';
import type {
  CompanyPlacementDetail,
  CompanyPlacementFilterOptions,
  CompanyPlacementNotificationItem,
  CompanyPlacementStatus,
  CompanyPlacementSummary,
  SupervisorAssignmentFilter,
} from '../types/placements.types';

interface ListPlacementsParams {
  page?: number;
  limit?: number;
  academicYear?: string;
  status?: CompanyPlacementStatus;
  supervisorAssignment?: SupervisorAssignmentFilter;
  search?: string;
}

interface ListNotificationsParams {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
}

interface NotificationsFeedPayload {
  items: CompanyPlacementNotificationItem[];
  unreadCount: number;
  pagination: PaginationMeta;
}

export async function listMyCompanyPlacements(
  params: ListPlacementsParams = {}
): Promise<PaginatedResponse<CompanyPlacementSummary>> {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.academicYear) qs.set('academicYear', params.academicYear);
  if (params.status) qs.set('status', params.status);
  if (params.supervisorAssignment) {
    qs.set('supervisorAssignment', params.supervisorAssignment);
  }
  if (params.search) qs.set('search', params.search);

  const query = qs.toString();
  return apiClient<
    CompanyPlacementSummary[],
    PaginatedResponse<CompanyPlacementSummary>
  >(`/companies/me/placements${query ? `?${query}` : ''}`);
}

export async function getMyCompanyPlacementFilterOptions(): Promise<CompanyPlacementFilterOptions> {
  const response = await apiClient<CompanyPlacementFilterOptions>(
    '/companies/me/placements/filter-options'
  );
  return response.data;
}

export async function getMyCompanyPlacementById(
  placementId: string
): Promise<CompanyPlacementDetail> {
  const response = await apiClient<CompanyPlacementDetail>(
    `/companies/me/placements/${encodeURIComponent(placementId)}`
  );
  return response.data;
}

export async function fetchCompanyPlacementLetterBlob(
  placementId: string,
  disposition: 'attachment' | 'inline' = 'attachment'
): Promise<{ blob: Blob; fileName: string }> {
  const { blob, fileName } = await apiFetchBlob(
    `/companies/me/placements/${encodeURIComponent(placementId)}/letter/download?disposition=${disposition}`
  );
  return {
    blob,
    fileName: fileName ?? `SEIMS-Placement-Letter-${placementId}.pdf`,
  };
}

export async function listMyCompanyNotifications(
  params: ListNotificationsParams = {}
): Promise<NotificationsFeedPayload> {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.unreadOnly) qs.set('unreadOnly', 'true');

  const query = qs.toString();
  const response = await apiClient<NotificationsFeedPayload>(
    `/companies/me/notifications${query ? `?${query}` : ''}`
  );
  return response.data;
}

export async function markCompanyNotificationRead(
  notificationId: string
): Promise<CompanyPlacementNotificationItem> {
  const response = await apiClient<CompanyPlacementNotificationItem>(
    `/companies/me/notifications/${encodeURIComponent(notificationId)}/read`,
    { method: 'PATCH' }
  );
  return response.data;
}

export async function markAllCompanyNotificationsRead(): Promise<{
  updatedCount: number;
}> {
  const response = await apiClient<{ updatedCount: number }>(
    '/companies/me/notifications/read-all',
    { method: 'PATCH' }
  );
  return response.data;
}
