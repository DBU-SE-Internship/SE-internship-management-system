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

export interface CompanyAuditLogSummary {
  id: string;
  action: string;
  changedFields: string[];
  note: string | null;
  actorId: string | null;
  createdAt: string;
}

export interface CompanyProfileDetail {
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
  description: string | null;
  companySize: string | null;
  isProfileCompleted: boolean;
  profileCompletedAt: string | null;
  partnershipStatus: PartnershipStatus;
  verificationStatus: CompanyVerificationStatus;
  verifiedAt: string | null;
  verificationNote: string | null;
  mouReferenceNumber: string | null;
  mouStartDate: string | null;
  mouEndDate: string | null;
  mouFileUrl: string | null;
  createdAt: string;
  updatedAt: string;
  representative?: {
    id: string;
    name: string;
    email: string;
    phoneNumber: string | null;
    status: UserStatus;
    firstName: string | null;
    middleName: string | null;
    lastName: string | null;
    jobTitle: string | null;
    department: string | null;
    invitedAt: string | null;
    activatedAt: string | null;
  };
}

export interface CompanyVerificationStatusDetail {
  companyId: string;
  companyName: string;
  isProfileCompleted: boolean;
  profileCompletedAt: string | null;
  verificationStatus: CompanyVerificationStatus;
  verifiedAt: string | null;
  verificationNote: string | null;
  partnershipStatus: PartnershipStatus;
  mouReferenceNumber: string | null;
  mouStartDate: string | null;
  mouEndDate: string | null;
  isMouExpired: boolean;
  isMouNotStarted: boolean;
  canAccessInternshipFeatures: boolean;
  blockingReasons: string[];
  recentAuditLogs: CompanyAuditLogSummary[];
}

export interface CompleteCompanyProfileDTO {
  name: string;
  tinNumber: string;
  industrySector: string;
  city: string;
  region: string;
  address: string;
  website: string;
  contactEmail: string;
  contactPhone: string;
  description?: string;
  companySize?: string;
  repPhoneNumber?: string;
  repJobTitle?: string;
  repDepartment?: string;
}

export interface UpdateCompanyProfileDTO {
  name?: string;
  tinNumber?: string;
  industrySector?: string;
  city?: string;
  region?: string;
  address?: string;
  website?: string;
  contactEmail?: string;
  contactPhone?: string;
  description?: string;
  companySize?: string;
  repPhoneNumber?: string;
  repJobTitle?: string;
  repDepartment?: string;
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
