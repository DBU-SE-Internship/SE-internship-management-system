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
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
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
  };
  applications: PlacementMatchingApplication[];
  opportunities: PlacementMatchingOpportunity[];
}

export interface PlacementMatchingApplication {
  applicationId: string;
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
  applicationStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN';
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
