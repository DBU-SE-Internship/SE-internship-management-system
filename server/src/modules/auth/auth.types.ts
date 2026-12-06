import { ROLES, type PortalType, type Role, type UserStatus } from '../../shared/constants/roles';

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

export interface PortalLoginResult extends PortalLoginResponseData {
  cookies: string[];
}

export interface ChangePasswordResult {
  redirectTo: string;
  cookies: string[];
}

export const ROLE_DASHBOARD_PATHS: Record<Role, string> = {
  [ROLES.DEPARTMENT_HEAD]: '/department-head',
  [ROLES.STUDENT]: '/student',
  [ROLES.MENTOR]: '/mentor',
  [ROLES.COMPANY_REP]: '/company-rep',
  [ROLES.SUPERVISOR]: '/supervisor',
  [ROLES.DEFENSE_COMMITTEE]: '/defense-committee',
};
