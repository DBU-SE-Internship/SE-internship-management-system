import type { PortalType, Role, UserStatus } from '@/types/auth.types';

export type CompanyVerificationStatus =
  | 'UNVERIFIED'
  | 'PENDING_VERIFICATION'
  | 'VERIFIED'
  | 'REJECTED';

export type PartnershipStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'EXPIRED';

export interface CompanySummary {
  id: string;
  name: string;
  industrySector: string;
  tinNumber: string | null;
  city: string | null;
  region: string | null;
  address: string;
  website: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  partnershipStatus: PartnershipStatus;
  verificationStatus: CompanyVerificationStatus;
  isProfileCompleted: boolean;
  mouReferenceNumber: string | null;
  mouStartDate: string | null;
  mouEndDate: string | null;
  createdAt: string;
  _count?: {
    members: number;
  };
}

export interface RegisterExistingCompanyRepDTO {
  repFirstName: string;
  repMiddleName?: string;
  repLastName: string;
  repEmail: string;
  repPhoneNumber?: string;
  repJobTitle?: string;
  repDepartment?: string;
}

export interface CompanyInvitationPayload {
  loginUrl: string;
  invitedAt: string;
  status: 'SENT';
  deliveryMethod: 'PORTAL_CREDENTIALS';
  recipientEmail: string;
  recipientName: string;
  companyName: string;
  instructions: string;
}

export interface CompanyOnboardingStatus {
  userStatus: UserStatus;
  activatedAt: string | null;
  invitedAt: string | null;
  companyId: string;
  companyName: string;
  isProfileCompleted: boolean;
  profileCompletedAt: string | null;
  partnershipStatus: PartnershipStatus;
  verificationStatus: CompanyVerificationStatus;
  canAccessInternshipFeatures: boolean;
  blockingReasons: string[];
  nextRequiredStep:
    | 'ACTIVATE_ACCOUNT'
    | 'COMPLETE_PROFILE'
    | 'AWAIT_VERIFICATION'
    | 'READY';
}

export interface ProvisionedCompanyRepResult {
  company: {
    id: string;
    name: string;
    partnershipStatus: PartnershipStatus;
    verificationStatus: CompanyVerificationStatus;
  };
  representative: {
    id: string;
    name: string;
    email: string;
    role: Role;
    portalType: PortalType;
    status: UserStatus;
    jobTitle: string | null;
    department: string | null;
    invitedAt: string;
    temporaryPassword: string;
    createdAt: string;
  };
  invitation: CompanyInvitationPayload;
}
