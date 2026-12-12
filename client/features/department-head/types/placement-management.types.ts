import type { PaginationMeta } from '@/types/api.types';

export type PlacementRunStatus =
  | 'PENDING'
  | 'RUNNING'
  | 'COMPLETED'
  | 'FAILED'
  | 'FINALIZED';

export type PlacementRunReviewStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface PlacementRunSummary {
  id: string;
  academicYear: string;
  status: PlacementRunStatus;
  createdBy: { id: string; name: string };
  reviewStatus: PlacementRunReviewStatus;
  reviewedBy: { id: string; name: string } | null;
  reviewedAt: string | null;
  reviewNote: string | null;
  finalizedBy: { id: string; name: string } | null;
  createdAt: string;
  completedAt: string | null;
  finalizedAt: string | null;
  updatedAt: string;
  studentSummary: {
    totalStudentsProcessed: number;
    allocatedStudents: number;
    manualReviewStudents: number;
    unallocatedStudents: number;
  } | null;
}

export interface PlacementRun extends PlacementRunSummary {
  provisionalResults: unknown;
  finalizedResults: unknown;
}

export interface PlacementRunFilters {
  page: number;
  limit: number;
  academicYear?: string;
  status?: PlacementRunStatus;
}

export interface PlacementRunListResult {
  items: PlacementRunSummary[];
  pagination: PaginationMeta;
}

export interface PlacementApplication {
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
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN';
  reviewedById: string | null;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PlacementApplicationsFilters {
  page: number;
  limit: number;
  academicYear?: string;
  status?: PlacementApplication['status'];
}

export type PlacementApplicationParticipation = 'APPLIED' | 'NOT_APPLIED';

export interface PlacementApplicationStudentGroupsFilters
  extends PlacementApplicationsFilters {
  academicYear: string;
  participation: PlacementApplicationParticipation;
}

export interface PlacementApplicationsListResult {
  items: PlacementApplication[];
  pagination: PaginationMeta;
}

export interface PlacementApplicationStudentGroup {
  student: PlacementApplication['student'];
  applications: PlacementApplication[];
}

export interface PlacementApplicationStudentGroupsResult {
  items: PlacementApplicationStudentGroup[];
  pagination: PaginationMeta;
}

export interface PlacementApplicationSummary {
  academicYear: string;
  eligibleBatches: string[];
  totalActiveStudents: number;
  studentsWithApplications: number;
  studentsWithoutApplications: number;
}

export interface PlacementMatchingResult {
  schemaVersion: 1;
  academicYear: string;
  generatedAt: string;
  scoring: {
    formula: string;
    gpaScaleMaximum: number;
    weights: { gpa: number; skills: number; location: number };
    locationPolicy: string;
    missingSkillsPolicy: string;
    excludedCriteria: string[];
  };
  summary: {
    applicationCount: number;
    eligibleApplicationCount: number;
    ineligibleApplicationCount: number;
    manualReviewApplicationCount: number;
    allocatedStudentCount: number;
    unallocatedEligibleStudentCount: number;
    totalStudentsProcessed?: number;
    studentsWithApplications?: number;
    studentsWithoutApplications?: number;
    manualReviewStudentCount?: number;
    unallocatedStudentCount?: number;
  };
  applications: PlacementMatchingApplication[];
  opportunities: PlacementMatchingOpportunity[];
}

export interface PlacementMatchingApplication {
  candidateId?: string;
  applicationId: string | null;
  student: {
    userId: string;
    studentId: string | null;
    fullName: string;
    email: string;
    gender: 'MALE' | 'FEMALE' | null;
    enrollmentStatus: string | null;
    cgpa: number | null;
    department: string | null;
    program: string | null;
    batch: string | null;
  };
  opportunity: {
    capacityId: string;
    title: string;
    companyId: string;
    companyName: string;
    academicYear: string;
    location: string;
    requiredSkills: string[];
    minimumGpa: number | null;
    maleCapacity: number | null;
    femaleCapacity: number | null;
  } | null;
  preferenceRank: number;
  preferredPosition: string | null;
  applicationStatus:
    | 'PENDING'
    | 'APPROVED'
    | 'REJECTED'
    | 'WITHDRAWN'
    | 'NOT_SUBMITTED';
  eligibility: {
    status: 'ELIGIBLE' | 'INELIGIBLE' | 'MANUAL_REVIEW';
    reasons: string[];
  };
  score: {
    gpaScore: number | null;
    skillMatchScore: number | null;
    locationMatchScore: number | null;
    finalScore: number | null;
    unavailableCriteria: string[];
  };
  allocation: {
    status: 'ALLOCATED' | 'NOT_ALLOCATED' | 'MANUAL_REVIEW' | 'INELIGIBLE';
    selected: boolean;
    reasons: string[];
  };
}

export interface PlacementMatchingOpportunity {
  capacityId: string;
  title: string;
  companyId: string;
  companyName: string;
  totalSlots: number;
  remainingSlots: number;
  genderCapacityConfigured: boolean;
  genderUsageKnown: boolean;
  maleCapacity: number | null;
  femaleCapacity: number | null;
  maleUsedBeforeRun: number;
  femaleUsedBeforeRun: number;
  remainingMaleSlots: number | null;
  remainingFemaleSlots: number | null;
  requiredSkills: string[];
  minimumGpa: number | null;
  allocatedTotal: number;
  allocatedMale: number;
  allocatedFemale: number;
  manualReviewReasons: string[];
}

export interface PlacementRunListResponse {
  success: boolean;
  data: PlacementRunSummary[];
  pagination: PlacementRunListResult['pagination'];
}
