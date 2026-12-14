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

export async function requestPasswordReset(
  email: string
): Promise<ApiResponse<null>> {
  return apiClient<null>('/portal-auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function resetPassword(payload: {
  token: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<ApiResponse<null>> {
  return apiClient<null>('/portal-auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
