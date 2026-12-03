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
}

export interface RegisterMentorDTO {
  name: string;
  email: string;
  identifier: string; // Staff ID
  phoneNumber?: string;
}

export interface RegisterCompanyDTO {
  // Company info
  companyName: string;
  industrySector: string;
  address: string;
  // Representative info
  repName: string;
  repEmail: string;
  repIdentifier: string; // Corporate ID
  repPhoneNumber?: string;
}

// ─── API Response Shapes ──────────────────────────────────────────────────────

export interface ProvisionedUserResult {
  id: string;
  name: string;
  email: string;
  identifier: string;
  role: string;
  status: string;
  portalType: string;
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

// ─── UI State ─────────────────────────────────────────────────────────────────

export type RegistrationStep = 'SELECT_TYPE' | 'FILL_FORM' | 'SUCCESS';

export interface RegistrationSuccessPayload {
  stakeholderType: StakeholderType;
  result: ProvisionedUserResult | ProvisionedCompanyResult;
}
