import type { PortalType, Role, UserStatus } from '@/types/auth.types';

export interface PortalLoginPayload {
  email: string;
  password: string;
}

export interface AuthUserSummary {
  id: string;
  name: string;
  email: string;
  identifier: string;
  role: Role;
  portalType: PortalType;
  status: UserStatus;
  companyId: string | null;
}

export interface PortalLoginResponseData {
  user: AuthUserSummary;
  redirectTo: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ChangePasswordResponseData {
  redirectTo: string;
}
