import { apiClient } from '@/lib/api-client';
import type { ApiResponse } from '@/types/api.types';
import type { PortalType } from '@/types/auth.types';
import type {
  ChangePasswordPayload,
  ChangePasswordResponseData,
  PortalLoginPayload,
  PortalLoginResponseData,
} from '../types/auth.types';

export async function loginWithPortal(
  portalType: PortalType,
  payload: PortalLoginPayload
): Promise<ApiResponse<PortalLoginResponseData>> {
  const endpoint =
    portalType === 'INSIDER'
      ? '/portal-auth/insider/login'
      : '/portal-auth/partner/login';

  return apiClient<PortalLoginResponseData>(endpoint, {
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
