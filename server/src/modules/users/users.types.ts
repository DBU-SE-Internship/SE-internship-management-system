import type { PortalType, Role, UserStatus } from '../../shared/constants/roles';

export interface ProvisionedUserResult {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: UserStatus;
  portalType: PortalType;
  temporaryPassword?: string;
  createdAt: string;
}

export interface CompanyInvitationSummary {
  loginUrl: string;
  invitedAt: string;
  status: 'SENT';
  deliveryMethod: 'PORTAL_CREDENTIALS';
  recipientEmail: string;
  recipientName: string;
  companyName: string;
  instructions: string;
}

export interface ProvisionedCompanyResult {
  company: {
    id: string;
    name: string;
    industrySector: string;
    tinNumber: string | null;
    city: string | null;
    region: string | null;
    address: string;
    website: string | null;
    companyEmail: string | null;
    partnershipStatus: 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'EXPIRED';
  };
  representative: ProvisionedUserResult;
  invitation: CompanyInvitationSummary;
}
