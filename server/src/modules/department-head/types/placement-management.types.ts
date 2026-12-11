import type { Prisma } from '@prisma/client';
import type { PaginationMeta } from '../../../shared/types/common.types';

export type PlacementApplicationStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'WITHDRAWN';

export type PlacementRunExecutionStatus =
  | 'PENDING'
  | 'RUNNING'
  | 'COMPLETED'
  | 'FAILED'
  | 'FINALIZED';

export type PlacementRunReviewStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface PlacementManagementListQuery {
  page: number;
  limit: number;
  search?: string;
  academicYear?: string;
  status?: string;
}

export interface PlacementStudentListItem {
  userId: string;
  studentId: string;
  fullName: string;
  email: string;
  accountStatus: string;
  gender: 'MALE' | 'FEMALE' | null;
  department: string;
  program: string;
  batch: string;
  enrollmentStatus: string;
  cgpa: number | null;
}

export interface PlacementOpportunityListItem {
  capacityId: string;
  company: {
    id: string;
    name: string;
    industrySector: string;
    address: string;
    city: string | null;
    region: string | null;
    partnershipStatus: string;
  };
  title: string;
  description: string;
  specialization: string;
  internshipType: string;
  availablePositions: string[];
  academicYear: string;
  totalSlots: number;
  remainingSlots: number;
  maleCapacity: number | null;
  femaleCapacity: number | null;
  minimumGpa: number | null;
  requiredSkills: string[];
  applicationDeadline: string;
  duration: string;
  location: string;
  status: string;
}

export interface PlacementPersonSummary {
  id: string;
  fullName: string;
  identifier: string;
  email: string;
}

export interface PlacementRecordDTO {
  id: string;
  student: PlacementPersonSummary & {
    studentId: string | null;
    gender: 'MALE' | 'FEMALE' | null;
    department: string | null;
    program: string | null;
    batch: string | null;
    cgpa: number | null;
  };
  company: {
    id: string;
    name: string;
    industrySector: string;
    address: string;
    contactEmail: string | null;
    contactPhone: string | null;
  };
  mentor: PlacementPersonSummary | null;
  supervisor: PlacementPersonSummary | null;
  applicationId: string | null;
  academicYear: string;
  startDate: string;
  endDate: string;
  status: string;
  assignmentLetterUrl: string | null;
  assignedBy: {
    id: string;
    name: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface PlacementApplicationDTO {
  id: string;
  student: {
    userId: string;
    studentId: string | null;
    fullName: string;
    email: string;
    gender: 'MALE' | 'FEMALE' | null;
    cgpa: number | null;
    department: string;
    program: string;
    batch: string;
  };
  opportunity: {
    capacityId: string;
    title: string;
    companyId: string;
    companyName: string;
    academicYear: string;
    totalSlots: number;
    remainingSlots: number;
    minimumGpa: number | null;
    requiredSkills: string[];
    location: string;
  };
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
  status: PlacementApplicationStatus;
  reviewedById: string | null;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PlacementApplicationStudentGroupDTO {
  student: PlacementApplicationDTO['student'];
  applications: PlacementApplicationDTO[];
}

export interface PlacementApplicationSummaryDTO {
  academicYear: string;
  eligibleBatches: string[];
  totalActiveStudents: number;
  studentsWithApplications: number;
  studentsWithoutApplications: number;
}

export interface PlacementRunStudentSummaryDTO {
  totalStudentsProcessed: number;
  allocatedStudents: number;
  manualReviewStudents: number;
  unallocatedStudents: number;
}

export interface PlacementRunDTO {
  id: string;
  academicYear: string;
  status: PlacementRunExecutionStatus;
  createdBy: {
    id: string;
    name: string;
  };
  provisionalResults: Prisma.JsonValue | null;
  reviewStatus: PlacementRunReviewStatus;
  reviewedBy: {
    id: string;
    name: string;
  } | null;
  reviewedAt: string | null;
  reviewNote: string | null;
  finalizedResults: Prisma.JsonValue | null;
  finalizedBy: {
    id: string;
    name: string;
  } | null;
  createdAt: string;
  completedAt: string | null;
  finalizedAt: string | null;
  updatedAt: string;
}

export type PlacementRunSummaryDTO = Omit<
  PlacementRunDTO,
  'provisionalResults' | 'finalizedResults'
> & {
  studentSummary: PlacementRunStudentSummaryDTO | null;
};

export interface PaginatedResult<T> {
  items: T[];
  pagination: PaginationMeta;
}
