export type MatchingGender = 'MALE' | 'FEMALE' | null;
export type MatchingApplicationStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'WITHDRAWN'
  | 'NOT_SUBMITTED';

export interface PlacementMatchingStudentInput {
  userId: string;
  userUpdatedAt: string;
  studentId: string | null;
  fullName: string;
  email: string;
  role: string;
  portalType: string;
  accountStatus: string;
  profileAvailable: boolean;
  profileUpdatedAt: string | null;
  gender: MatchingGender;
  enrollmentStatus: string | null;
  cgpa: number | null;
  department: string | null;
  program: string | null;
  batch: string | null;
}

export interface PlacementMatchingOpportunityInput {
  capacityId: string;
  title: string;
  companyId: string;
  companyName: string;
  companyStatus: string;
  academicYear: string;
  status: string;
  totalSlots: number;
  remainingSlots: number;
  maleCapacity: number | null;
  femaleCapacity: number | null;
  minimumGpa: number | null;
  requiredSkills: string[];
  applicationDeadline: string;
  location: string;
  capacityUpdatedAt: string;
  companyUpdatedAt: string;
  genderUsage: {
    known: boolean;
    maleUsed: number;
    femaleUsed: number;
    reasons: string[];
  };
}

export interface PlacementMatchingApplicationInput {
  candidateId: string;
  applicationId: string | null;
  student: PlacementMatchingStudentInput;
  capacityId: string;
  preferenceRank: number;
  preferredPosition: string | null;
  preferredLocation: string;
  skills: string[];
  status: MatchingApplicationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PlacementMatchingInput {
  academicYear: string;
  generatedAt: string;
  applications: PlacementMatchingApplicationInput[];
  opportunities: PlacementMatchingOpportunityInput[];
  existingPlacementStudentIds: ReadonlySet<string>;
}

export interface PlacementMatchingConfiguration {
  gpaScaleMaximum: number;
  weights: {
    gpa: number;
    skills: number;
    location: number;
  };
  locationPolicy: 'NORMALIZED_EXACT_MATCH';
  missingSkillsPolicy: 'ZERO_SCORE';
}

export const DEFAULT_PLACEMENT_MATCHING_CONFIGURATION: PlacementMatchingConfiguration =
  {
    gpaScaleMaximum: 4,
    weights: {
      gpa: 0.5,
      skills: 0.25,
      location: 0.25,
    },
    locationPolicy: 'NORMALIZED_EXACT_MATCH',
    missingSkillsPolicy: 'ZERO_SCORE',
  };

export type PlacementEligibilityStatus =
  | 'ELIGIBLE'
  | 'INELIGIBLE'
  | 'MANUAL_REVIEW';

export type PlacementAllocationStatus =
  | 'ALLOCATED'
  | 'NOT_ALLOCATED'
  | 'MANUAL_REVIEW'
  | 'INELIGIBLE';

export interface PlacementMatchingScore {
  gpaScore: number | null;
  skillMatchScore: number | null;
  locationMatchScore: number | null;
  finalScore: number | null;
  unavailableCriteria: string[];
}

export interface PlacementMatchingApplicationResult {
  candidateId: string;
  applicationId: string | null;
  student: PlacementMatchingStudentInput;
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
    capacityUpdatedAt: string;
    companyUpdatedAt: string;
  } | null;
  preferenceRank: number;
  preferredPosition: string | null;
  preferredLocation: string;
  skills: string[];
  applicationStatus: MatchingApplicationStatus;
  sourceSnapshot: {
    applicationUpdatedAt: string | null;
    studentUserUpdatedAt: string;
    studentProfileUpdatedAt: string | null;
    capacityUpdatedAt: string;
    companyUpdatedAt: string;
  };
  eligibility: {
    status: PlacementEligibilityStatus;
    reasons: string[];
  };
  score: PlacementMatchingScore;
  allocation: {
    status: PlacementAllocationStatus;
    selected: boolean;
    reasons: string[];
  };
}

export interface PlacementMatchingOpportunityResult {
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

export interface PlacementMatchingRunResult {
  schemaVersion: 1;
  academicYear: string;
  generatedAt: string;
  scoring: {
    formula: 'GPA * 0.50 + SkillMatch * 0.25 + LocationMatch * 0.25';
    gpaScaleMaximum: number;
    weights: PlacementMatchingConfiguration['weights'];
    locationPolicy: PlacementMatchingConfiguration['locationPolicy'];
    missingSkillsPolicy: PlacementMatchingConfiguration['missingSkillsPolicy'];
    excludedCriteria: ['STAFF_RELATED'];
  };
  allocationObjective: [
    'MAXIMIZE_ALLOCATED_STUDENTS',
    'MINIMIZE_TOTAL_PREFERENCE_RANK',
    'MAXIMIZE_TOTAL_MATCH_SCORE',
    'DETERMINISTIC_SORTED_ID_TIE_BREAK',
  ];
  summary: {
    applicationCount: number;
    eligibleApplicationCount: number;
    ineligibleApplicationCount: number;
    manualReviewApplicationCount: number;
    allocatedStudentCount: number;
    unallocatedEligibleStudentCount: number;
    totalStudentsProcessed: number;
    studentsWithApplications: number;
    studentsWithoutApplications: number;
    manualReviewStudentCount: number;
    unallocatedStudentCount: number;
  };
  opportunities: PlacementMatchingOpportunityResult[];
  applications: PlacementMatchingApplicationResult[];
}
