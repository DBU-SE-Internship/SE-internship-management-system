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
  [ROLES.SYSTEM_ADMIN]: '/admin',
};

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

export interface ActiveSessionSummary {
  id: string;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
}
