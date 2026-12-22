import { apiClient } from '@/lib/api-client';
import type { ApiResponse, PaginatedResponse } from '@/types/api.types';
import type { PortalType, Role, UserStatus } from '@/types/auth.types';
import type {
  AdminSessionListItem,
  AdminUserListItem,
  AuditLogItem,
  CreateDepartmentHeadPayload,
  CreateDepartmentHeadResult,
  CycleRolloverExecuteResult,
  CycleRolloverPreviewData,
  ExecuteRolloverPayload,
  PlatformAnalyticsData,
  SystemHealthData,
} from '../types/system-admin.types';

function buildQuery(
  params: Record<string, string | number | undefined>
): string {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      sp.set(key, String(value));
    }
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export async function getSystemHealth(): Promise<ApiResponse<SystemHealthData>> {
  return apiClient<SystemHealthData>('/admin/health', { method: 'GET' });
}

export async function getPlatformAnalytics(): Promise<
  ApiResponse<PlatformAnalyticsData>
> {
  return apiClient<PlatformAnalyticsData>('/admin/analytics', {
    method: 'GET',
  });
}

export async function listAuditLogs(params: {
  page?: number;
  limit?: number;
  action?: string;
  outcome?: 'SUCCESS' | 'FAILURE';
  search?: string;
}): Promise<PaginatedResponse<AuditLogItem>> {
  return apiClient<AuditLogItem[]>(
    `/admin/audit-logs${buildQuery(params)}`,
    { method: 'GET' }
  ) as Promise<PaginatedResponse<AuditLogItem>>;
}

export async function listAdminUsers(params: {
  page?: number;
  limit?: number;
  role?: Role;
  portalType?: PortalType;
  status?: UserStatus;
  search?: string;
}): Promise<PaginatedResponse<AdminUserListItem>> {
  return apiClient<AdminUserListItem[]>(
    `/admin/users${buildQuery(params)}`,
    { method: 'GET' }
  ) as Promise<PaginatedResponse<AdminUserListItem>>;
}

export async function createDepartmentHead(
  payload: CreateDepartmentHeadPayload
): Promise<ApiResponse<CreateDepartmentHeadResult>> {
  return apiClient<CreateDepartmentHeadResult>('/admin/department-heads', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateAdminUserStatus(
  userId: string,
  status: 'ACTIVE' | 'INACTIVE'
): Promise<ApiResponse<AdminUserListItem>> {
  return apiClient<AdminUserListItem>(`/admin/users/${userId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function listAdminSessions(params: {
  page?: number;
  limit?: number;
  search?: string;
}): Promise<PaginatedResponse<AdminSessionListItem>> {
  return apiClient<AdminSessionListItem[]>(
    `/admin/sessions${buildQuery(params)}`,
    { method: 'GET' }
  ) as Promise<PaginatedResponse<AdminSessionListItem>>;
}

export async function revokeAdminSession(
  sessionId: string
): Promise<ApiResponse<null>> {
  return apiClient<null>(`/admin/sessions/${sessionId}/revoke`, {
    method: 'POST',
  });
}

export async function getCycleRolloverPreview(params: {
  closingBatch: string;
  academicYear: string;
}): Promise<ApiResponse<CycleRolloverPreviewData>> {
  return apiClient<CycleRolloverPreviewData>(
    `/admin/cycle-rollover/preview${buildQuery(params)}`,
    { method: 'GET' }
  );
}

export async function executeCycleRollover(
  payload: ExecuteRolloverPayload
): Promise<ApiResponse<CycleRolloverExecuteResult>> {
  return apiClient<CycleRolloverExecuteResult>('/admin/cycle-rollover/execute', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
