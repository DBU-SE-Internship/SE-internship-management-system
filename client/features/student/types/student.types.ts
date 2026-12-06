import type { PaginationMeta } from '@/types/api.types';
import type { PaginationParams } from '@/types/common.types';

export type DepartmentCode = 'SE' | 'CS' | 'DS' | 'IS' | 'IT';
export type ProgramType = 'REGULAR' | 'EXTENSION';
export type GenderType = 'MALE' | 'FEMALE';
export type EnrollmentStatus =
  | 'ACTIVE'
  | 'INACTIVE'
  | 'GRADUATED'
  | 'SUSPENDED'
  | 'WITHDRAWN';
export type PartnershipStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'EXPIRED';
export type CapacityStatus = 'PUBLISHED' | 'APPROVED' | 'CLOSED';
export type ApplicationStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN';

export interface AvailableCompanyCapacityItem {
  capacityId: string;
  companyId: string;
  companyName: string;
  industrySector: string;
  address: string;
  website: string | null;
  contactEmail: string;
  partnershipStatus: PartnershipStatus;
  academicYear: string;
  totalSlots: number;
  remainingSlots: number;
  criteria: string;
  availablePositions: string[];
  benefits: string[];
  duration: string;
  applicationDeadline: string;
  isPaid: boolean;
  status: CapacityStatus;
  approvedAt: string | null;
  createdAt: string;
  hasApplied: boolean;
  applicationStatus: ApplicationStatus | null;
}

export interface CompanyFilterOptions {
  sectors: string[];
  academicYears: string[];
}

export interface CompanySearchFilters extends PaginationParams {
  industrySector?: string;
  academicYear?: string;
  minSlots?: number;
  sortBy?: 'companyName' | 'remainingSlots' | 'academicYear' | 'createdAt';
}

export interface StudentEligibility {
  userId: string;
  studentId: string;
  fullName: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  gender: GenderType | null;
  email: string;
  phoneNumber: string | null;
  department: DepartmentCode;
  program: ProgramType;
  batch: string;
  enrollmentStatus: EnrollmentStatus;
  academicYear: string;
  cgpa: number | null;
  skills: string[];
  isEligible: boolean;
  accountStatus: string;
  hasActivePlacement: boolean;
  canApply: boolean;
  reasons: string[];
}

export interface UploadedResumeResult {
  fileUrl: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface SubmitApplicationPayload {
  capacityId: string;
  priority: number;
  preferredPosition?: string;
  preferredLocation: string;
  skills: string[];
  resumeUrl?: string;
  resumeFileName?: string;
  previousExperience?: string;
  certificateUrl?: string;
  certificateFileName?: string;
  coverNote?: string;
}

export interface StudentApplicationItem {
  id: string;
  studentId: string;
  capacityId: string;
  companyId: string;
  companyName: string;
  industrySector: string;
  address: string;
  academicYear: string;
  priority: number;
  preferredPosition: string | null;
  preferredLocation: string;
  skills: string[];
  cgpaSnapshot: number | null;
  resumeUrl: string | null;
  resumeFileName: string | null;
  previousExperience: string | null;
  certificateUrl: string | null;
  certificateFileName: string | null;
  coverNote: string | null;
  status: ApplicationStatus;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CompanyListResult {
  items: AvailableCompanyCapacityItem[];
  pagination: PaginationMeta;
}

export type PlacementStatus = 'ASSIGNED' | 'ACTIVE' | 'COMPLETED' | 'TERMINATED';

export interface PlacementCompanySummary {
  id: string;
  name: string;
  industrySector: string;
  address: string;
  contactEmail: string | null;
  contactPhone: string | null;
  website: string | null;
}

export interface AssignedSupervisor {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string | null;
}

export interface AssignedMentor {
  id: string;
  fullName: string;
  staffId: string;
  email: string;
  phoneNumber: string | null;
}

export interface StudentPlacementDetails {
  id: string;
  studentId: string;
  academicYear: string;
  startDate: string;
  endDate: string;
  status: PlacementStatus;
  assignmentLetterUrl: string;
  company: PlacementCompanySummary;
  supervisor: AssignedSupervisor | null;
  mentor: AssignedMentor | null;
  createdAt: string;
  updatedAt: string;
}
