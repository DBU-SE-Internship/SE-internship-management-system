import type { PaginationMeta } from '@/types/api.types';

export type MentorAccountStatus =
  | 'ACTIVE'
  | 'INACTIVE'
  | 'PENDING_PASSWORD_CHANGE';

export type MentorAssignmentStatus =
  | 'ASSIGNED'
  | 'ACTIVE'
  | 'COMPLETED'
  | 'TERMINATED';

export type MentorAcademicTitle = 'Dr' | 'Prof' | 'Mr' | 'Ms' | 'Mrs';

export interface MentorListFilters {
  page: number;
  limit: number;
  search?: string;
  status?: MentorAccountStatus;
}

export interface MentorListItem {
  id: string;
  profileId: string;
  staffId: string;
  name: string;
  title: MentorAcademicTitle;
  firstName: string;
  middleName: string | null;
  lastName: string;
  email: string;
  phoneNumber: string | null;
  status: MentorAccountStatus;
  createdAt: string;
}

export interface MentorDetails extends MentorListItem {
  account: {
    role: 'MENTOR';
    portalType: 'INSIDER';
    createdAt: string;
    updatedAt: string;
    provisionedBy: {
      id: string;
      name: string;
      email: string;
    } | null;
  };
  profile: {
    id: string;
    title: MentorAcademicTitle;
    firstName: string;
    middleName: string | null;
    lastName: string;
    createdAt: string;
    updatedAt: string;
  };
}

export interface MentorWorkloadFilters {
  page: number;
  limit: number;
  search?: string;
  accountStatus?: MentorAccountStatus;
}

export type MentorAvailabilityStatus =
  | 'NO_LIMIT'
  | 'AVAILABLE'
  | 'AT_CAPACITY'
  | 'OVER_CAPACITY';

export interface MentorAvailability {
  capacityEnabled: boolean;
  maximumStudents: number | null;
  status: MentorAvailabilityStatus;
  canAcceptAdditionalStudents: boolean;
}

export interface MentorWorkload {
  mentorId: string;
  staffId: string;
  name: string;
  title: MentorAcademicTitle;
  status: MentorAccountStatus;
  currentlyAssignedStudents: number;
  availability: MentorAvailability;
}

export interface MentorCapacityUpdateRequest {
  capacityEnabled: boolean;
  maximumStudents?: number;
}

export interface MentorCapacityUpdateResult {
  mentorId: string;
  currentlyAssignedStudents: number;
  availability: MentorAvailability;
}

export interface MentorAssignedStudentsFilters {
  page: number;
  limit: number;
  search?: string;
  academicYear?: string;
  status?: MentorAssignmentStatus;
  currentOnly?: boolean;
}

export interface MentorAssignedStudent {
  placementId: string;
  student: {
    id: string;
    name: string;
    studentId: string;
    department: string;
    program: string;
    batch: string;
    cgpa: number | null;
  };
  assignment: {
    academicYear: string;
    status: MentorAssignmentStatus;
    startDate: string;
    endDate: string;
    assignmentLetterUrl: string | null;
    createdAt: string;
    updatedAt: string;
    assignedBy: {
      id: string;
      name: string;
    };
  };
  company: {
    id: string;
    name: string;
  };
}

export interface MentorManagementOverview {
  totalMentors: number;
  totalAssignedStudents: number;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: PaginationMeta;
}
