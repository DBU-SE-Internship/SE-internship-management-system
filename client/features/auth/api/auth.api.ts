import { apiClient } from '@/lib/api-client';
import type { ApiResponse } from '@/types/api.types';
import type {
  ActiveSessionSummary,
  ChangePasswordPayload,
  ChangePasswordResponseData,
  PortalLoginPayload,
  PortalLoginResponseData,
  UpdateProfilePayload,
  UserProfileData,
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

export async function getMyProfile(): Promise<ApiResponse<UserProfileData>> {
  return apiClient<UserProfileData>('/portal-auth/profile', {
    method: 'GET',
  });
}

export async function updateMyProfile(
  payload: UpdateProfilePayload
): Promise<ApiResponse<UserProfileData>> {
  return apiClient<UserProfileData>('/portal-auth/profile', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function getActiveSessions(): Promise<
  ApiResponse<ActiveSessionSummary[]>
> {
  return apiClient<ActiveSessionSummary[]>('/portal-auth/sessions', {
    method: 'GET',
  });
}

export async function revokeOtherSessions(): Promise<ApiResponse<null>> {
  return apiClient<null>('/portal-auth/sessions/revoke-others', {
    method: 'POST',
  });
}
