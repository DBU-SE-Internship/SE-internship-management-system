import type { PortalType, Role, UserStatus } from '../../shared/constants/roles';

export interface ProvisionedUserResult {
  id: string;
  name: string;
  email: string;
  identifier: string;
  role: Role;
  status: UserStatus;
  portalType: PortalType;
  temporaryPassword?: string;
  createdAt: string;
}

export interface ProvisionedCompanyResult {
  company: {
    id: string;
    name: string;
    industrySector: string;
    address: string;
  };
  representative: ProvisionedUserResult;
}
