import type { PaginationMeta } from '@/types/api.types';
import type { UserStatus } from '@/types/auth.types';

export type MentorAssignmentStatus = 'ASSIGNED' | 'NOT_ASSIGNED';
export type StudentAssignmentFilter =
  | 'ALL'
  | MentorAssignmentStatus;

export interface DepartmentHeadStudentPlacement {
  placementId: string;
  capacityId: string | null;
  companyId: string;
  companyName: string;
  internshipTitle: string | null;
  academicYear: string;
  status: 'ASSIGNED' | 'ACTIVE' | 'COMPLETED' | 'UNALLOCATED';
  startDate: string;
  endDate: string;
}

export interface DepartmentHeadStudent {
  id: string;
  studentId: string;
  fullName: string;
  gender: 'MALE' | 'FEMALE' | null;
  cgpa: number | null;
  academicYear: string;
  studentStatus: 'ACTIVE' | 'INACTIVE' | 'GRADUATED' | 'SUSPENDED' | 'WITHDRAWN';
  accountStatus: UserStatus;
  mentorAssignmentStatus: MentorAssignmentStatus;
  assignedMentor: {
    id: string;
    name: string;
  } | null;
  placement: DepartmentHeadStudentPlacement | null;
}

export interface StudentPlacementCapacityOption {
  capacityId: string;
  companyId: string;
  companyName: string;
  title: string;
  academicYear: string;
  totalCapacity: number;
  currentlyAssignedStudents: number;
  remainingCapacity: number;
}

export interface DepartmentHeadStudentProfile extends DepartmentHeadStudent {
  profileId: string;
  email: string;
  phoneNumber: string | null;
  department: string;
  program: string;
}

export interface StudentListFilters {
  page: number;
  limit: number;
  search?: string;
  academicYear?: string;
  mentorAssignmentStatus: StudentAssignmentFilter;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: PaginationMeta;
}

export interface AvailableMentor {
  mentorId: string;
  staffId: string;
  fullName: string;
  availabilityStatus: 'NO_LIMIT' | 'AVAILABLE' | 'AT_CAPACITY' | 'OVER_CAPACITY';
  currentlyAssignedStudents: number;
  workloadCapacity: number | null;
  remainingCapacity: number | null;
}

export interface StudentMentorAssignment {
  id: string;
  student: {
    userId: string;
    studentId: string;
    fullName: string;
  };
  mentor: {
    id: string;
    staffId: string;
    fullName: string;
  };
  assignedBy: {
    id: string;
    name: string;
  };
  status: 'ACTIVE' | 'ENDED';
  assignedAt: string;
  currentlyAssignedStudents: number;
}

export interface StudentManagementOverview {
  totalStudents: number;
  assignedStudents: number;
  unassignedStudents: number;
  availableMentors: number;
}
