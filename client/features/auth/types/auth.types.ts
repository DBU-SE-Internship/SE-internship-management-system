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

export interface StudentProfileSummary {
  studentId: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  gender: string | null;
  department: string;
  program: string;
  batch: string;
  enrollmentStatus: string;
  cgpa: number | null;
}

export interface MentorProfileSummary {
  title: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  capacityEnabled: boolean;
  maximumStudents: number | null;
}

export interface CompanyRepProfileSummary {
  firstName: string;
  middleName: string | null;
  lastName: string;
  jobTitle: string | null;
  department: string | null;
  companyName: string | null;
}

export interface IndustrySupervisorProfileSummary {
  fullName: string;
  corporateEmail: string;
  technicalPosition: string;
  department: string;
  serviceStatus: string;
  companyName: string;
}

export interface UserProfileData {
  id: string;
  name: string;
  email: string;
  identifier: string;
  role: Role;
  portalType: PortalType;
  status: UserStatus;
  phoneNumber: string | null;
  accessExpiresAt: string | null;
  createdAt: string;
  studentProfile: StudentProfileSummary | null;
  mentorProfile: MentorProfileSummary | null;
  companyRepProfile: CompanyRepProfileSummary | null;
  industrySupervisorProfile: IndustrySupervisorProfileSummary | null;
}

export interface UpdateProfilePayload {
  phoneNumber: string | null;
}

export interface ActiveSessionSummary {
  id: string;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
}
