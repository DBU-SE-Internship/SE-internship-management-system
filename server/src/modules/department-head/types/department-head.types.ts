import type {
  AcademicTitle,
  EnrollmentStatus,
  Gender,
  PlacementStatus as PrismaPlacementStatus,
  StudentMentorAssignmentStatus,
} from '@prisma/client';
import type { PaginationMeta } from '../../../shared/types/common.types';
import type { UserStatus } from '../../../shared/constants/roles';
import type { DepartmentHeadSelectionCriteriaSummary } from '../../companies';

export type CompanyStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'EXPIRED';
export type CapacityStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'APPROVED'
  | 'REVISION_REQUESTED'
  | 'CLOSED';
export type InternshipType = 'ACADEMIC' | 'PAID';
export type PlacementStatus = PrismaPlacementStatus;
export type CapacityCreationAction = 'SAVE_DRAFT' | 'PUBLISH';

export type MentorAssignmentStatus = 'ASSIGNED' | 'NOT_ASSIGNED';

export interface StudentListQueryDTO {
  page: number;
  limit: number;
  search?: string;
  academicYear?: string;
  mentorAssignmentStatus: 'ALL' | MentorAssignmentStatus;
}

export interface DepartmentHeadStudentListItemDTO {
  id: string;
  studentId: string;
  fullName: string;
  gender: Gender | null;
  cgpa: number | null;
  academicYear: string;
  studentStatus: EnrollmentStatus;
  accountStatus: UserStatus;
  mentorAssignmentStatus: MentorAssignmentStatus;
  assignedMentor: {
    id: string;
    name: string;
  } | null;
  placement: DepartmentHeadStudentPlacementDTO | null;
}

export interface DepartmentHeadStudentPlacementDTO {
  placementId: string;
  capacityId: string | null;
  companyId: string;
  companyName: string;
  internshipTitle: string | null;
  academicYear: string;
  status: PrismaPlacementStatus;
  startDate: string;
  endDate: string;
}

export interface StudentPlacementCapacityOptionDTO {
  capacityId: string;
  companyId: string;
  companyName: string;
  title: string;
  academicYear: string;
  totalCapacity: number;
  currentlyAssignedStudents: number;
  remainingCapacity: number;
}

export interface StudentPlacementMutationDTO {
  placementId: string;
  status: PrismaPlacementStatus | 'UNALLOCATED';
}

export interface DepartmentHeadStudentProfileDTO
  extends DepartmentHeadStudentListItemDTO {
  profileId: string;
  email: string;
  phoneNumber: string | null;
  department: string;
  program: string;
}

export interface DepartmentHeadStudentListResultDTO {
  items: DepartmentHeadStudentListItemDTO[];
  pagination: PaginationMeta;
}

export interface AvailableMentorQueryDTO {
  page: number;
  limit: number;
  search?: string;
}

export interface AvailableMentorDTO {
  mentorId: string;
  staffId: string;
  fullName: string;
  availabilityStatus: MentorAvailabilityStatus;
  currentlyAssignedStudents: number;
  workloadCapacity: number | null;
  remainingCapacity: number | null;
}

export interface AvailableMentorResultDTO {
  items: AvailableMentorDTO[];
  pagination: PaginationMeta;
}

export interface CreateStudentMentorAssignmentDTO {
  mentorId: string;
}

export interface StudentMentorAssignmentDTO {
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
  status: StudentMentorAssignmentStatus;
  assignedAt: string;
  currentlyAssignedStudents: number;
}

export interface MentorListQueryDTO {
  page: number;
  limit: number;
  search?: string;
  status?: UserStatus;
}

export interface MentorListItemDTO {
  id: string;
  profileId: string;
  staffId: string;
  name: string;
  title: AcademicTitle;
  firstName: string;
  middleName: string | null;
  lastName: string;
  email: string;
  phoneNumber: string | null;
  status: UserStatus;
  createdAt: string;
}

export interface MentorDetailsDTO extends MentorListItemDTO {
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
    title: AcademicTitle;
    firstName: string;
    middleName: string | null;
    lastName: string;
    createdAt: string;
    updatedAt: string;
  };
}

export interface MentorListResultDTO {
  items: MentorListItemDTO[];
  pagination: PaginationMeta;
}

export interface MentorAssignedStudentsQueryDTO {
  page: number;
  limit: number;
  search?: string;
  academicYear?: string;
  status?: StudentMentorAssignmentStatus;
  currentOnly?: boolean;
}

export interface MentorAssignedStudentDTO {
  assignmentId: string;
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
    status: StudentMentorAssignmentStatus;
    assignedAt: string;
    endedAt: string | null;
    assignedBy: {
      id: string;
      name: string;
    };
  };
}

export interface MentorAssignedStudentsResultDTO {
  items: MentorAssignedStudentDTO[];
  pagination: PaginationMeta;
}

export interface MentorWorkloadQueryDTO {
  page: number;
  limit: number;
  search?: string;
  accountStatus?: UserStatus;
}

export interface MentorManagementOverviewDTO {
  totalMentors: number;
  totalAssignedStudents: number;
}

export type MentorAvailabilityStatus =
  | 'NO_LIMIT'
  | 'AVAILABLE'
  | 'AT_CAPACITY'
  | 'OVER_CAPACITY';

export interface MentorAvailabilityDTO {
  capacityEnabled: boolean;
  maximumStudents: number | null;
  status: MentorAvailabilityStatus;
  canAcceptAdditionalStudents: boolean;
}

export interface UpdateMentorCapacityDTO {
  capacityEnabled: boolean;
  maximumStudents?: number;
}

export interface MentorCapacityUpdateResultDTO {
  mentorId: string;
  currentlyAssignedStudents: number;
  availability: MentorAvailabilityDTO;
}

export interface MentorWorkloadDTO {
  mentorId: string;
  staffId: string;
  name: string;
  title: AcademicTitle;
  status: UserStatus;
  currentlyAssignedStudents: number;
  availability: MentorAvailabilityDTO;
}

export interface MentorWorkloadResultDTO {
  items: MentorWorkloadDTO[];
  pagination: PaginationMeta;
}

export interface CompanyListQueryDTO {
  page: number;
  limit: number;
  search?: string;
  status?: CompanyStatus;
}

export interface UpdateCompanyStatusDTO {
  status: 'ACTIVE' | 'SUSPENDED';
}

export interface UpdateCompanyProfileDTO {
  name: string;
  industrySector: string;
  tinNumber: string | null;
  address: string;
  city: string | null;
  region: string | null;
  website: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
}

export interface CreateCompanyCapacityDTO {
  title: string;
  description: string;
  specialization?: string;
  internshipType: InternshipType;
  availablePositions: string[];
  academicYear: string;
  capacity: number;
  maleCapacity?: number;
  femaleCapacity?: number;
  minimumGpa?: number | null;
  requiredSkills: string[];
  applicationDeadline: string;
  duration: string;
  location: string;
  action: CapacityCreationAction;
}

export interface CompanyCapacityListQueryDTO {
  page: number;
  limit: number;
  academicYear?: string;
  status?: CapacityStatus;
  search?: string;
}

export interface UpdateCapacityStatusDTO {
  status: CapacityStatus;
}

export interface UpdateCompanyCapacityDTO {
  title: string;
  description: string;
  specialization?: string;
  internshipType?: InternshipType;
  availablePositions?: string[];
  academicYear: string;
  capacity: number;
  maleCapacity?: number | null;
  femaleCapacity?: number | null;
  minimumGpa?: number | null;
  requiredSkills?: string[];
  applicationDeadline: string;
  duration: string;
  location: string;
}

export interface CompanyListItemDTO {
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
  contactPerson: string | null;
  partnershipStatus: CompanyStatus;
  opportunityCount: number;
  createdAt: string;
}

export interface CompanyListResultDTO {
  items: CompanyListItemDTO[];
  pagination: PaginationMeta;
}

export interface CompanyCapacityDTO {
  id: string;
  companyId: string;
  title: string;
  description: string;
  specialization: string;
  internshipType: InternshipType;
  availablePositions: string[];
  academicYear: string;
  capacity: number;
  remainingSlots: number;
  maleCapacity: number | null;
  femaleCapacity: number | null;
  minimumGpa: number | null;
  requiredSkills: string[];
  criteria: string;
  applicationDeadline: string;
  duration: string;
  location: string;
  status: CapacityStatus;
  selectionCriteria?: DepartmentHeadSelectionCriteriaSummary;
  createdAt: string;
  updatedAt: string;
}

export interface CompanyDetailsDTO extends CompanyListItemDTO {
  representativeEmail: string | null;
  opportunities: CompanyCapacityDTO[];
}

export interface CompanyCapacityListResultDTO {
  items: CompanyCapacityDTO[];
  pagination: PaginationMeta;
}
