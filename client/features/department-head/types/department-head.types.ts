// Feature-specific types for the Department Head module.
// Shared domain types (Role, UserProfile, ApiResponse) are imported from @/types — not redeclared here.

export type StakeholderType = 'STUDENT' | 'MENTOR' | 'COMPANY';

// ─── Registration DTOs (mirror backend Zod schemas) ───────────────────────────

export type StudentGender = 'MALE' | 'FEMALE';
export type StudentDepartment = 'SE' | 'CS' | 'DS' | 'IS' | 'IT';
export type StudentProgram = 'REGULAR' | 'EXTENSION';
export type StudentEnrollmentStatus = 'ACTIVE' | 'INACTIVE' | 'GRADUATED' | 'SUSPENDED' | 'WITHDRAWN';

export interface RegisterStudentDTO {
  studentId: string;       // e.g. DBU1601321
  firstName: string;
  middleName?: string;
  lastName: string;
  gender?: StudentGender;
  email: string;
  phoneNumber?: string;
  department: StudentDepartment;
  program: StudentProgram;
  batch: string;           // e.g. 2015, 2016
  enrollmentStatus: StudentEnrollmentStatus;
  cgpa: number;
}

export type MentorTitle = 'Dr' | 'Prof' | 'Mr' | 'Ms' | 'Mrs';

export interface RegisterMentorDTO {
  title: MentorTitle;
  firstName: string;
  middleName?: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
}

export interface RegisterCompanyDTO {
  // Company info
  companyName: string;
  industrySector: string;
  tinNumber: string;
  city: string;
  region: string;
  specificAddress: string;
  website?: string;
  companyEmail?: string;
  mouReferenceNumber?: string;
  // Representative info
  repFirstName: string;
  repMiddleName?: string;
  repLastName: string;
  repEmail: string;
  repPhoneNumber?: string;
  repJobTitle?: string;
  repDepartment?: string;
}

// ─── API Response Shapes ──────────────────────────────────────────────────────

export interface ProvisionedUserResult {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  portalType: string;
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
    partnershipStatus?: 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'EXPIRED';
  };
  representative: ProvisionedUserResult;
  invitation?: CompanyInvitationSummary;
}

// ─── UI State ─────────────────────────────────────────────────────────────────

export type RegistrationStep = 'SELECT_TYPE' | 'FILL_FORM' | 'SUCCESS';

export interface RegistrationSuccessPayload {
  stakeholderType: StakeholderType;
  result: ProvisionedUserResult | ProvisionedCompanyResult;
}
