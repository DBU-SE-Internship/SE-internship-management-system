import type { CapacityStatus } from './capacity.types';

export type CriteriaRequirementType = 'MANDATORY' | 'PREFERRED';

export type WorkModality = 'ON_SITE' | 'HYBRID' | 'REMOTE';

export type AllocationPreferenceType = 'NONE' | 'FEMALE_RESERVED_SLOTS';

export type PolicyAuthorizationStatus =
  | 'NOT_APPLICABLE'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'REJECTED';

export type CriteriaChangeSection =
  | 'ACADEMIC_ELIGIBILITY'
  | 'TECHNICAL_SKILLS'
  | 'CERTIFICATIONS'
  | 'PREREQUISITE_COURSES'
  | 'WORK_MODALITY'
  | 'ALLOCATION_PREFERENCE';

export type CriteriaChangeAction =
  | 'CREATED'
  | 'UPDATED'
  | 'REMOVED'
  | 'POLICY_APPROVED'
  | 'POLICY_REJECTED'
  | 'PRESERVED_ON_RESUBMIT';

export interface AcademicEligibilityDTO {
  minimumCgpa: number | null;
  gradingScaleMax: number;
  academicEligibilityNote: string | null;
}

export interface TechnicalSkillItemDTO {
  id: string;
  capacityId: string;
  skillName: string;
  category: string | null;
  requirementType: CriteriaRequirementType;
  createdAt: string;
  updatedAt: string;
}

export interface CertificationRequirementItemDTO {
  id: string;
  capacityId: string;
  certificationName: string;
  issuingOrganization: string | null;
  requirementType: CriteriaRequirementType;
  createdAt: string;
  updatedAt: string;
}

export interface PrerequisiteCourseItemDTO {
  id: string;
  capacityId: string;
  courseCode: string | null;
  courseName: string;
  requirementType: CriteriaRequirementType;
  createdAt: string;
  updatedAt: string;
}

export interface AllocationPreferenceDTO {
  allocationPreferenceType: AllocationPreferenceType;
  reservedSlotsCount: number | null;
  allocationPolicyCode: string | null;
  allocationPolicyJustification: string | null;
  allocationAuthorizationStatus: PolicyAuthorizationStatus;
  allocationAuthorizedById: string | null;
  allocationAuthorizedAt: string | null;
  allocationAuthorizationNote: string | null;
}

export interface CriteriaHistoryEntryDTO {
  id: string;
  capacityId: string;
  actorId: string | null;
  actorName: string | null;
  actorRole: string | null;
  section: CriteriaChangeSection;
  action: CriteriaChangeAction;
  capacityStatusAtChange: CapacityStatus;
  summary: string;
  previousValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
  createdAt: string;
}

export interface CapacitySelectionCriteriaDetail {
  capacityId: string;
  companyId: string;
  capacityStatus: CapacityStatus;
  totalSlots: number;
  isEditable: boolean;
  academicEligibility: AcademicEligibilityDTO;
  workModality: WorkModality | null;
  allocationPreference: AllocationPreferenceDTO;
  technicalSkills: TechnicalSkillItemDTO[];
  certifications: CertificationRequirementItemDTO[];
  prerequisiteCourses: PrerequisiteCourseItemDTO[];
  histories: CriteriaHistoryEntryDTO[];
}

export interface UpdateAcademicEligibilityPayload {
  minimumCgpa: number | null;
  academicEligibilityNote?: string | null;
}

export interface AddTechnicalSkillPayload {
  skillName: string;
  category?: string | null;
  requirementType: CriteriaRequirementType;
}

export interface UpdateTechnicalSkillPayload {
  skillName?: string;
  category?: string | null;
  requirementType?: CriteriaRequirementType;
}

export interface AddCertificationPayload {
  certificationName: string;
  issuingOrganization?: string | null;
  requirementType: CriteriaRequirementType;
}

export interface UpdateCertificationPayload {
  certificationName?: string;
  issuingOrganization?: string | null;
  requirementType?: CriteriaRequirementType;
}

export interface AddPrerequisiteCoursePayload {
  courseCode?: string | null;
  courseName: string;
  requirementType: CriteriaRequirementType;
}

export interface UpdatePrerequisiteCoursePayload {
  courseCode?: string | null;
  courseName?: string;
  requirementType?: CriteriaRequirementType;
}

export interface UpdateWorkModalityPayload {
  workModality: WorkModality;
}

export interface UpdateAllocationPreferencePayload {
  allocationPreferenceType: AllocationPreferenceType;
  reservedSlotsCount?: number | null;
  allocationPolicyCode?: string | null;
  allocationPolicyJustification?: string | null;
}
