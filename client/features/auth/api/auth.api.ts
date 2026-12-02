import { apiClient } from '@/lib/api-client';
import type { ApiResponse } from '@/types/api.types';
import type { PortalType } from '@/types/auth.types';
import type {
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
