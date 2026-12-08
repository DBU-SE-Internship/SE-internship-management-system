import { apiClient } from '@/lib/api-client';
import type { ApiResponse } from '@/types/api.types';
import type {
  ChangePasswordPayload,
  ChangePasswordResponseData,
  PortalLoginPayload,
  PortalLoginResponseData,
} from '../types/auth.types';

export async function login(
  payload: PortalLoginPayload
): Promise<ApiResponse<PortalLoginResponseData>> {
  return apiClient<PortalLoginResponseData>('/portal-auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function changePassword(
  payload: ChangePasswordPayload
): Promise<ApiResponse<ChangePasswordResponseData>> {
  return apiClient<ChangePasswordResponseData>('/portal-auth/change-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
