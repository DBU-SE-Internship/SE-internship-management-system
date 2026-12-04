import type { Prisma } from '@prisma/client';
import type { PortalType, Role, UserStatus } from '../../shared/constants/roles';

export type TxClient = Prisma.TransactionClient;

export type CompanyVerificationStatus =
  | 'UNVERIFIED'
  | 'PENDING_VERIFICATION'
  | 'VERIFIED'
  | 'REJECTED';

export type PartnershipStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'EXPIRED';

export interface CreateCompanyRepProfileAndAuditInput {
  companyId: string;
  userId: string;
  actorId: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  email: string;
  jobTitle?: string;
  department?: string;
  companyName?: string;
  tinNumber?: string | null;
}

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

export interface PartnershipValidationResult {
  isValid: boolean;
  companyId: string;
  companyName: string;
  partnershipStatus: PartnershipStatus;
  verificationStatus: CompanyVerificationStatus;
  isMouExpired: boolean;
  isMouNotStarted: boolean;
  reasons: string[];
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
