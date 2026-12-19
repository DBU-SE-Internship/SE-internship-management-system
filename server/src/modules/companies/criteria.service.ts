import type { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import type { AuthenticatedUser } from '../../shared/types/express';
import { AppError } from '../../shared/utils/AppError';
import type { CapacityStatus } from './capacity.types';
import type {
  AcademicEligibilityDTO,
  AllocationPreferenceDTO,
  AllocationPreferenceType,
  CapacitySelectionCriteriaDetail,
  CertificationRequirementItemDTO,
  CriteriaChangeAction,
  CriteriaChangeSection,
  CriteriaHistoryEntryDTO,
  CriteriaRequirementType,
  DepartmentHeadSelectionCriteriaSummary,
  PolicyAuthorizationStatus,
  PrerequisiteCourseItemDTO,
  PublicSelectionCriteriaSummary,
  TechnicalSkillItemDTO,
  WorkModality,
} from './criteria.types';
import {
  UNIVERSITY_GRADING_SCALE_MAX,
  type AddCertificationsDTO,
  type AddPrerequisiteCoursesDTO,
  type AddSkillsDTO,
  type AuthorizeAllocationPolicyDTO,
  type CertificationInputDTO,
  type PrerequisiteCourseInputDTO,
  type SkillInputDTO,
  type UpdateAcademicEligibilityDTO,
  type UpdateAllocationPreferenceDTO,
  type UpdateCertificationDTO,
  type UpdatePrerequisiteCourseDTO,
  type UpdateSkillDTO,
  type UpdateWorkModalityDTO,
} from './criteria.validation';

type TxClient = Prisma.TransactionClient;

const EDITABLE_STATUSES: ReadonlySet<string> = new Set([
  'DRAFT',
  'APPROVED',
  'REVISION_REQUESTED',
]);

export interface UniversityCriteriaPolicyConfig {
  allowGenderAllocationPreference: boolean;
  allowedAllocationPolicyCodes: string[] | null;
}

const DEFAULT_POLICY_CONFIG: UniversityCriteriaPolicyConfig = {
  allowGenderAllocationPreference: true,
  allowedAllocationPolicyCodes: null,
};

let policyConfigOverride: Partial<UniversityCriteriaPolicyConfig> | null = null;

/**
 * Allows configuration (and test overrides) of university-wide gender-related
 * allocation policy settings without mutating global environment state.
 */
export function configureUniversityCriteriaPolicy(
  override: Partial<UniversityCriteriaPolicyConfig> | null
): void {
  policyConfigOverride = override;
}

export function getUniversityCriteriaPolicy(): UniversityCriteriaPolicyConfig {
  const envAllowed = process.env.SEIMS_ALLOW_GENDER_ALLOCATION !== 'false';
  return {
    allowGenderAllocationPreference:
      policyConfigOverride?.allowGenderAllocationPreference ??
      (envAllowed && DEFAULT_POLICY_CONFIG.allowGenderAllocationPreference),
    allowedAllocationPolicyCodes:
      policyConfigOverride?.allowedAllocationPolicyCodes ??
      DEFAULT_POLICY_CONFIG.allowedAllocationPolicyCodes,
  };
}

export const CRITERIA_SUMMARY_INCLUDE = {
  selectionCriteria: true,
  technicalSkills: { orderBy: { createdAt: 'asc' as const } },
  certifications: { orderBy: { createdAt: 'asc' as const } },
  prerequisiteCourses: { orderBy: { createdAt: 'asc' as const } },
};

const CRITERIA_INCLUDE = {
  ...CRITERIA_SUMMARY_INCLUDE,
  criteriaHistories: {
    orderBy: { createdAt: 'asc' as const },
    include: {
      actor: {
        select: { id: true, name: true, role: true },
      },
    },
  },
};

type CapacityWithCriteriaSummaryRecord = Prisma.CompanyCapacityGetPayload<{
  include: typeof CRITERIA_SUMMARY_INCLUDE;
}>;

type CapacityWithCriteriaRecord = Prisma.CompanyCapacityGetPayload<{
  include: typeof CRITERIA_INCLUDE;
}>;

function requireRepCompanyId(user: AuthenticatedUser): string {
  if (!user.companyId) {
    throw new AppError(
      'Your account is not associated with a partner company.',
      403,
      'FORBIDDEN'
    );
  }
  return user.companyId;
}

export function mapDepartmentHeadSelectionCriteriaSummary(
  record: CapacityWithCriteriaSummaryRecord
): DepartmentHeadSelectionCriteriaSummary {
  const criteria = record.selectionCriteria;

  const academicEligibility: AcademicEligibilityDTO = {
    minimumCgpa: criteria?.minimumCgpa ?? null,
    gradingScaleMax: criteria?.gradingScaleMax ?? UNIVERSITY_GRADING_SCALE_MAX,
    academicEligibilityNote: criteria?.academicEligibilityNote ?? null,
  };

  const allocationPreference: AllocationPreferenceDTO = {
    allocationPreferenceType:
      (criteria?.allocationPreferenceType as AllocationPreferenceType | undefined) ??
      'NONE',
    reservedSlotsCount: criteria?.reservedSlotsCount ?? null,
    allocationPolicyCode: criteria?.allocationPolicyCode ?? null,
    allocationPolicyJustification: criteria?.allocationPolicyJustification ?? null,
    allocationAuthorizationStatus:
      (criteria?.allocationAuthorizationStatus as
        | PolicyAuthorizationStatus
        | undefined) ?? 'NOT_APPLICABLE',
    allocationAuthorizedById: criteria?.allocationAuthorizedById ?? null,
    allocationAuthorizedAt:
      criteria?.allocationAuthorizedAt?.toISOString() ?? null,
    allocationAuthorizationNote: criteria?.allocationAuthorizationNote ?? null,
  };

  const technicalSkills: TechnicalSkillItemDTO[] = record.technicalSkills.map(
    (skill) => ({
      id: skill.id,
      capacityId: skill.capacityId,
      skillName: skill.skillName,
      category: skill.category,
      requirementType: skill.requirementType as CriteriaRequirementType,
      createdAt: skill.createdAt.toISOString(),
      updatedAt: skill.updatedAt.toISOString(),
    })
  );

  const certifications: CertificationRequirementItemDTO[] =
    record.certifications.map((cert) => ({
      id: cert.id,
      capacityId: cert.capacityId,
      certificationName: cert.certificationName,
      issuingOrganization: cert.issuingOrganization,
      requirementType: cert.requirementType as CriteriaRequirementType,
      createdAt: cert.createdAt.toISOString(),
      updatedAt: cert.updatedAt.toISOString(),
    }));

  const prerequisiteCourses: PrerequisiteCourseItemDTO[] =
    record.prerequisiteCourses.map((course) => ({
      id: course.id,
      capacityId: course.capacityId,
      courseCode: course.courseCode,
      courseName: course.courseName,
      requirementType: course.requirementType as CriteriaRequirementType,
      createdAt: course.createdAt.toISOString(),
      updatedAt: course.updatedAt.toISOString(),
    }));

  return {
    academicEligibility,
    workModality: (criteria?.workModality as WorkModality | null) ?? null,
    allocationPreference,
    technicalSkills,
    certifications,
    prerequisiteCourses,
  };
}

export function mapApprovedSelectionCriteriaSummary(
  record: CapacityWithCriteriaSummaryRecord
): PublicSelectionCriteriaSummary {
  const criteria = record.selectionCriteria;
  const approvedReservedFemaleSlots =
    criteria?.allocationPreferenceType === 'FEMALE_RESERVED_SLOTS' &&
    criteria.allocationAuthorizationStatus === 'APPROVED'
      ? criteria.reservedSlotsCount
      : null;

  return {
    capacityId: record.id,
    minimumCgpa: criteria?.minimumCgpa ?? null,
    gradingScaleMax: criteria?.gradingScaleMax ?? UNIVERSITY_GRADING_SCALE_MAX,
    academicEligibilityNote: criteria?.academicEligibilityNote ?? null,
    workModality: (criteria?.workModality as WorkModality | null) ?? null,
    approvedReservedFemaleSlots,
    technicalSkills: record.technicalSkills.map((skill) => ({
      id: skill.id,
      skillName: skill.skillName,
      category: skill.category,
      requirementType: skill.requirementType as CriteriaRequirementType,
    })),
    certifications: record.certifications.map((cert) => ({
      id: cert.id,
      certificationName: cert.certificationName,
      issuingOrganization: cert.issuingOrganization,
      requirementType: cert.requirementType as CriteriaRequirementType,
    })),
    prerequisiteCourses: record.prerequisiteCourses.map((course) => ({
      id: course.id,
      courseCode: course.courseCode,
      courseName: course.courseName,
      requirementType: course.requirementType as CriteriaRequirementType,
    })),
  };
}

function mapCriteriaDetail(
  record: CapacityWithCriteriaRecord
): CapacitySelectionCriteriaDetail {
  const summary = mapDepartmentHeadSelectionCriteriaSummary(record);

  const histories: CriteriaHistoryEntryDTO[] = record.criteriaHistories.map(
    (entry) => ({
      id: entry.id,
      capacityId: entry.capacityId,
      actorId: entry.actorId,
      actorName: entry.actor?.name ?? null,
      actorRole: entry.actor?.role ?? null,
      section: entry.section as CriteriaChangeSection,
      action: entry.action as CriteriaChangeAction,
      capacityStatusAtChange: entry.capacityStatusAtChange as CapacityStatus,
      summary: entry.summary,
      previousValue:
        (entry.previousValue as Record<string, unknown> | null) ?? null,
      newValue: (entry.newValue as Record<string, unknown> | null) ?? null,
      createdAt: entry.createdAt.toISOString(),
    })
  );

  return {
    capacityId: record.id,
    companyId: record.companyId,
    capacityStatus: record.status as CapacityStatus,
    totalSlots: record.totalSlots,
    isEditable: EDITABLE_STATUSES.has(record.status),
    ...summary,
    histories,
  };
}

async function findOwnedCapacityOrThrow(
  capacityId: string,
  companyId: string
): Promise<CapacityWithCriteriaRecord> {
  const capacity = await prisma.companyCapacity.findUnique({
    where: { id: capacityId },
    include: CRITERIA_INCLUDE,
  });

  if (!capacity) {
    throw new AppError('Capacity announcement not found.', 404, 'NOT_FOUND');
  }

  if (capacity.companyId !== companyId) {
    throw new AppError(
      "You do not have permission to access another company's capacity announcement criteria.",
      403,
      'FORBIDDEN'
    );
  }

  return capacity;
}

/**
 * #383: Enforce announcement status-based modification restrictions.
 */
async function requireEditableOwnedCapacity(
  user: AuthenticatedUser,
  capacityId: string
): Promise<CapacityWithCriteriaRecord> {
  const companyId = requireRepCompanyId(user);
  const capacity = await findOwnedCapacityOrThrow(capacityId, companyId);

  if (!EDITABLE_STATUSES.has(capacity.status)) {
    throw new AppError(
      `Selection criteria can only be modified while the announcement is in DRAFT, APPROVED, or REVISION_REQUESTED status (current status: ${capacity.status}).`,
      403,
      'FORBIDDEN'
    );
  }

  return capacity;
}

async function loadCriteriaDetailInTx(
  tx: TxClient,
  capacityId: string
): Promise<CapacitySelectionCriteriaDetail> {
  const record = await tx.companyCapacity.findUniqueOrThrow({
    where: { id: capacityId },
    include: CRITERIA_INCLUDE,
  });
  return mapCriteriaDetail(record);
}

async function recordCriteriaHistoryInTx(
  tx: TxClient,
  params: {
    capacityId: string;
    actorId: string;
    section: CriteriaChangeSection;
    action: CriteriaChangeAction;
    capacityStatusAtChange: CapacityStatus;
    summary: string;
    previousValue?: Prisma.InputJsonValue | null;
    newValue?: Prisma.InputJsonValue | null;
  }
): Promise<void> {
  await tx.companyCapacityCriteriaHistory.create({
    data: {
      capacityId: params.capacityId,
      actorId: params.actorId,
      section: params.section,
      action: params.action,
      capacityStatusAtChange: params.capacityStatusAtChange,
      summary: params.summary,
      ...(params.previousValue !== undefined && params.previousValue !== null
        ? { previousValue: params.previousValue }
        : {}),
      ...(params.newValue !== undefined && params.newValue !== null
        ? { newValue: params.newValue }
        : {}),
    },
  });
}

function assertNoDuplicateLabels(
  incomingLabels: string[],
  existingLabels: string[],
  entityLabel: string
): void {
  const existingSet = new Set(
    existingLabels.map((label) => label.trim().toLowerCase())
  );
  const seenIncoming = new Set<string>();

  for (const raw of incomingLabels) {
    const normalized = raw.trim().toLowerCase();
    if (seenIncoming.has(normalized)) {
      throw new AppError(
        `Duplicate ${entityLabel} "${raw.trim()}" found in the submitted list.`,
        400,
        'VALIDATION_ERROR'
      );
    }
    if (existingSet.has(normalized)) {
      throw new AppError(
        `${entityLabel} "${raw.trim()}" is already defined for this capacity announcement.`,
        409,
        'CONFLICT'
      );
    }
    seenIncoming.add(normalized);
  }
}

/**
 * #382: Retrieve selection criteria for an owned capacity announcement.
 */
export async function getMyCapacitySelectionCriteria(
  user: AuthenticatedUser,
  capacityId: string
): Promise<CapacitySelectionCriteriaDetail> {
  const companyId = requireRepCompanyId(user);
  const capacity = await findOwnedCapacityOrThrow(capacityId, companyId);
  return mapCriteriaDetail(capacity);
}

/**
 * #384: Retrieve selection criteria for Department Head placement & policy review.
 */
export async function getCapacitySelectionCriteriaForDepartmentHead(
  capacityId: string
): Promise<CapacitySelectionCriteriaDetail> {
  const capacity = await prisma.companyCapacity.findUnique({
    where: { id: capacityId },
    include: CRITERIA_INCLUDE,
  });

  if (!capacity) {
    throw new AppError('Capacity announcement not found.', 404, 'NOT_FOUND');
  }

  return mapCriteriaDetail(capacity);
}

/**
 * #384: Batch-load selection criteria summaries for Department Head company/opportunity views.
 */
export async function getDepartmentHeadCriteriaSummariesByCapacityIds(
  capacityIds: string[]
): Promise<Map<string, DepartmentHeadSelectionCriteriaSummary>> {
  if (capacityIds.length === 0) {
    return new Map();
  }

  const records = await prisma.companyCapacity.findMany({
    where: { id: { in: capacityIds } },
    include: CRITERIA_SUMMARY_INCLUDE,
  });

  return new Map(
    records.map((record) => [
      record.id,
      mapDepartmentHeadSelectionCriteriaSummary(record),
    ])
  );
}

/**
 * #385: Retrieve approved public-safe selection criteria for Student opportunity browsing.
 * Omits internal policy notes/reviewers and full audit history.
 */
export async function getApprovedCapacitySelectionCriteria(
  capacityId: string
): Promise<PublicSelectionCriteriaSummary | null> {
  const now = new Date();
  const capacity = await prisma.companyCapacity.findFirst({
    where: {
      id: capacityId,
      status: 'APPROVED',
      company: {
        isProfileCompleted: true,
        partnershipStatus: 'ACTIVE',
        OR: [{ mouEndDate: null }, { mouEndDate: { gt: now } }],
      },
    },
    include: CRITERIA_SUMMARY_INCLUDE,
  });

  if (!capacity) {
    return null;
  }

  return mapApprovedSelectionCriteriaSummary(capacity);
}

/**
 * #385: Batch-load public-safe approved selection criteria summaries for Student browsing.
 */
export async function getApprovedSelectionCriteriaByCapacityIds(
  capacityIds: string[]
): Promise<Map<string, PublicSelectionCriteriaSummary>> {
  if (capacityIds.length === 0) {
    return new Map();
  }

  const now = new Date();
  const records = await prisma.companyCapacity.findMany({
    where: {
      id: { in: capacityIds },
      status: 'APPROVED',
      company: {
        isProfileCompleted: true,
        partnershipStatus: 'ACTIVE',
        OR: [{ mouEndDate: null }, { mouEndDate: { gt: now } }],
      },
    },
    include: CRITERIA_SUMMARY_INCLUDE,
  });

  return new Map(
    records.map((record) => [record.id, mapApprovedSelectionCriteriaSummary(record)])
  );
}

/**
 * #376: Set, update, or clear minimum CGPA academic eligibility criteria.
 */
export async function upsertAcademicEligibilityCriteria(
  user: AuthenticatedUser,
  capacityId: string,
  dto: UpdateAcademicEligibilityDTO
): Promise<CapacitySelectionCriteriaDetail> {
  const existing = await requireEditableOwnedCapacity(user, capacityId);
  const previousCriteria = existing.selectionCriteria;
  const normalizedCgpa =
    dto.minimumCgpa === null ? null : Number(dto.minimumCgpa.toFixed(2));
  const nextNote =
    dto.academicEligibilityNote !== undefined
      ? dto.academicEligibilityNote
      : previousCriteria?.academicEligibilityNote ?? null;

  return prisma.$transaction(async (tx: TxClient) => {
    await tx.companyCapacityCriteria.upsert({
      where: { capacityId },
      create: {
        capacityId,
        minimumCgpa: normalizedCgpa,
        gradingScaleMax: UNIVERSITY_GRADING_SCALE_MAX,
        academicEligibilityNote: nextNote,
      },
      update: {
        minimumCgpa: normalizedCgpa,
        academicEligibilityNote: nextNote,
      },
    });

    const action: CriteriaChangeAction = !previousCriteria
      ? 'CREATED'
      : 'UPDATED';
    const summary =
      normalizedCgpa === null
        ? 'Minimum CGPA requirement cleared (unspecified).'
        : `Minimum CGPA requirement set to ${normalizedCgpa.toFixed(2)} / ${UNIVERSITY_GRADING_SCALE_MAX.toFixed(2)}.`;

    await recordCriteriaHistoryInTx(tx, {
      capacityId,
      actorId: user.id,
      section: 'ACADEMIC_ELIGIBILITY',
      action,
      capacityStatusAtChange: existing.status as CapacityStatus,
      summary,
      previousValue: previousCriteria
        ? {
            minimumCgpa: previousCriteria.minimumCgpa,
            academicEligibilityNote: previousCriteria.academicEligibilityNote,
          }
        : null,
      newValue: {
        minimumCgpa: normalizedCgpa,
        academicEligibilityNote: nextNote,
      },
    });

    return loadCriteriaDetailInTx(tx, capacityId);
  });
}

function normalizeSkillsInput(dto: AddSkillsDTO): SkillInputDTO[] {
  return 'skills' in dto ? dto.skills : [dto];
}

/**
 * #377: Add one or more technical skills (MANDATORY or PREFERRED).
 */
export async function addTechnicalSkills(
  user: AuthenticatedUser,
  capacityId: string,
  dto: AddSkillsDTO
): Promise<CapacitySelectionCriteriaDetail> {
  const existing = await requireEditableOwnedCapacity(user, capacityId);
  const items = normalizeSkillsInput(dto);

  assertNoDuplicateLabels(
    items.map((item) => item.skillName),
    existing.technicalSkills.map((skill) => skill.skillName),
    'Technical skill'
  );

  return prisma.$transaction(async (tx: TxClient) => {
    await tx.companyCapacitySkill.createMany({
      data: items.map((item) => ({
        capacityId,
        skillName: item.skillName.trim(),
        category: item.category ?? null,
        requirementType: item.requirementType,
      })),
    });

    await recordCriteriaHistoryInTx(tx, {
      capacityId,
      actorId: user.id,
      section: 'TECHNICAL_SKILLS',
      action: 'CREATED',
      capacityStatusAtChange: existing.status as CapacityStatus,
      summary: `Added ${items.length} technical skill(s): ${items
        .map((s) => `${s.skillName} (${s.requirementType})`)
        .join(', ')}.`,
      newValue: items.map((s) => ({
        skillName: s.skillName,
        category: s.category ?? null,
        requirementType: s.requirementType,
      })),
    });

    return loadCriteriaDetailInTx(tx, capacityId);
  });
}

/**
 * #377: Update an existing technical skill.
 */
export async function updateTechnicalSkill(
  user: AuthenticatedUser,
  capacityId: string,
  skillId: string,
  dto: UpdateSkillDTO
): Promise<CapacitySelectionCriteriaDetail> {
  const existing = await requireEditableOwnedCapacity(user, capacityId);
  const target = existing.technicalSkills.find((item) => item.id === skillId);

  if (!target) {
    throw new AppError('Technical skill not found for this capacity.', 404, 'NOT_FOUND');
  }

  if (
    dto.skillName !== undefined &&
    dto.skillName.trim().toLowerCase() !== target.skillName.toLowerCase()
  ) {
    assertNoDuplicateLabels(
      [dto.skillName],
      existing.technicalSkills
        .filter((item) => item.id !== skillId)
        .map((item) => item.skillName),
      'Technical skill'
    );
  }

  return prisma.$transaction(async (tx: TxClient) => {
    const updated = await tx.companyCapacitySkill.update({
      where: { id: skillId },
      data: {
        ...(dto.skillName !== undefined ? { skillName: dto.skillName.trim() } : {}),
        ...(dto.category !== undefined ? { category: dto.category } : {}),
        ...(dto.requirementType !== undefined
          ? { requirementType: dto.requirementType }
          : {}),
      },
    });

    await recordCriteriaHistoryInTx(tx, {
      capacityId,
      actorId: user.id,
      section: 'TECHNICAL_SKILLS',
      action: 'UPDATED',
      capacityStatusAtChange: existing.status as CapacityStatus,
      summary: `Updated technical skill "${updated.skillName}" (${updated.requirementType}).`,
      previousValue: {
        skillName: target.skillName,
        category: target.category,
        requirementType: target.requirementType,
      },
      newValue: {
        skillName: updated.skillName,
        category: updated.category,
        requirementType: updated.requirementType,
      },
    });

    return loadCriteriaDetailInTx(tx, capacityId);
  });
}

/**
 * #377: Remove a technical skill.
 */
export async function removeTechnicalSkill(
  user: AuthenticatedUser,
  capacityId: string,
  skillId: string
): Promise<CapacitySelectionCriteriaDetail> {
  const existing = await requireEditableOwnedCapacity(user, capacityId);
  const target = existing.technicalSkills.find((item) => item.id === skillId);

  if (!target) {
    throw new AppError('Technical skill not found for this capacity.', 404, 'NOT_FOUND');
  }

  return prisma.$transaction(async (tx: TxClient) => {
    await tx.companyCapacitySkill.delete({ where: { id: skillId } });

    await recordCriteriaHistoryInTx(tx, {
      capacityId,
      actorId: user.id,
      section: 'TECHNICAL_SKILLS',
      action: 'REMOVED',
      capacityStatusAtChange: existing.status as CapacityStatus,
      summary: `Removed technical skill "${target.skillName}".`,
      previousValue: {
        skillName: target.skillName,
        category: target.category,
        requirementType: target.requirementType,
      },
    });

    return loadCriteriaDetailInTx(tx, capacityId);
  });
}

function normalizeCertificationsInput(
  dto: AddCertificationsDTO
): CertificationInputDTO[] {
  return 'certifications' in dto ? dto.certifications : [dto];
}

/**
 * #378: Add one or more certification requirements.
 */
export async function addCertificationRequirements(
  user: AuthenticatedUser,
  capacityId: string,
  dto: AddCertificationsDTO
): Promise<CapacitySelectionCriteriaDetail> {
  const existing = await requireEditableOwnedCapacity(user, capacityId);
  const items = normalizeCertificationsInput(dto);

  assertNoDuplicateLabels(
    items.map((item) => item.certificationName),
    existing.certifications.map((cert) => cert.certificationName),
    'Certification'
  );

  return prisma.$transaction(async (tx: TxClient) => {
    await tx.companyCapacityCertification.createMany({
      data: items.map((item) => ({
        capacityId,
        certificationName: item.certificationName.trim(),
        issuingOrganization: item.issuingOrganization ?? null,
        requirementType: item.requirementType,
      })),
    });

    await recordCriteriaHistoryInTx(tx, {
      capacityId,
      actorId: user.id,
      section: 'CERTIFICATIONS',
      action: 'CREATED',
      capacityStatusAtChange: existing.status as CapacityStatus,
      summary: `Added ${items.length} certification requirement(s): ${items
        .map((c) => `${c.certificationName} (${c.requirementType})`)
        .join(', ')}.`,
      newValue: items.map((c) => ({
        certificationName: c.certificationName,
        issuingOrganization: c.issuingOrganization ?? null,
        requirementType: c.requirementType,
      })),
    });

    return loadCriteriaDetailInTx(tx, capacityId);
  });
}

/**
 * #378: Update a certification requirement.
 */
export async function updateCertificationRequirement(
  user: AuthenticatedUser,
  capacityId: string,
  certificationId: string,
  dto: UpdateCertificationDTO
): Promise<CapacitySelectionCriteriaDetail> {
  const existing = await requireEditableOwnedCapacity(user, capacityId);
  const target = existing.certifications.find((item) => item.id === certificationId);

  if (!target) {
    throw new AppError(
      'Certification requirement not found for this capacity.',
      404,
      'NOT_FOUND'
    );
  }

  if (
    dto.certificationName !== undefined &&
    dto.certificationName.trim().toLowerCase() !==
      target.certificationName.toLowerCase()
  ) {
    assertNoDuplicateLabels(
      [dto.certificationName],
      existing.certifications
        .filter((item) => item.id !== certificationId)
        .map((item) => item.certificationName),
      'Certification'
    );
  }

  return prisma.$transaction(async (tx: TxClient) => {
    const updated = await tx.companyCapacityCertification.update({
      where: { id: certificationId },
      data: {
        ...(dto.certificationName !== undefined
          ? { certificationName: dto.certificationName.trim() }
          : {}),
        ...(dto.issuingOrganization !== undefined
          ? { issuingOrganization: dto.issuingOrganization }
          : {}),
        ...(dto.requirementType !== undefined
          ? { requirementType: dto.requirementType }
          : {}),
      },
    });

    await recordCriteriaHistoryInTx(tx, {
      capacityId,
      actorId: user.id,
      section: 'CERTIFICATIONS',
      action: 'UPDATED',
      capacityStatusAtChange: existing.status as CapacityStatus,
      summary: `Updated certification "${updated.certificationName}" (${updated.requirementType}).`,
      previousValue: {
        certificationName: target.certificationName,
        issuingOrganization: target.issuingOrganization,
        requirementType: target.requirementType,
      },
      newValue: {
        certificationName: updated.certificationName,
        issuingOrganization: updated.issuingOrganization,
        requirementType: updated.requirementType,
      },
    });

    return loadCriteriaDetailInTx(tx, capacityId);
  });
}

/**
 * #378: Remove a certification requirement.
 */
export async function removeCertificationRequirement(
  user: AuthenticatedUser,
  capacityId: string,
  certificationId: string
): Promise<CapacitySelectionCriteriaDetail> {
  const existing = await requireEditableOwnedCapacity(user, capacityId);
  const target = existing.certifications.find((item) => item.id === certificationId);

  if (!target) {
    throw new AppError(
      'Certification requirement not found for this capacity.',
      404,
      'NOT_FOUND'
    );
  }

  return prisma.$transaction(async (tx: TxClient) => {
    await tx.companyCapacityCertification.delete({
      where: { id: certificationId },
    });

    await recordCriteriaHistoryInTx(tx, {
      capacityId,
      actorId: user.id,
      section: 'CERTIFICATIONS',
      action: 'REMOVED',
      capacityStatusAtChange: existing.status as CapacityStatus,
      summary: `Removed certification "${target.certificationName}".`,
      previousValue: {
        certificationName: target.certificationName,
        issuingOrganization: target.issuingOrganization,
        requirementType: target.requirementType,
      },
    });

    return loadCriteriaDetailInTx(tx, capacityId);
  });
}

function normalizeCoursesInput(
  dto: AddPrerequisiteCoursesDTO
): PrerequisiteCourseInputDTO[] {
  return 'courses' in dto ? dto.courses : [dto];
}

/**
 * #379: Add one or more prerequisite courses.
 */
export async function addPrerequisiteCourses(
  user: AuthenticatedUser,
  capacityId: string,
  dto: AddPrerequisiteCoursesDTO
): Promise<CapacitySelectionCriteriaDetail> {
  const existing = await requireEditableOwnedCapacity(user, capacityId);
  const items = normalizeCoursesInput(dto);

  assertNoDuplicateLabels(
    items.map((item) => item.courseName),
    existing.prerequisiteCourses.map((course) => course.courseName),
    'Prerequisite course'
  );

  return prisma.$transaction(async (tx: TxClient) => {
    await tx.companyCapacityPrerequisiteCourse.createMany({
      data: items.map((item) => ({
        capacityId,
        courseCode: item.courseCode ?? null,
        courseName: item.courseName.trim(),
        requirementType: item.requirementType,
      })),
    });

    await recordCriteriaHistoryInTx(tx, {
      capacityId,
      actorId: user.id,
      section: 'PREREQUISITE_COURSES',
      action: 'CREATED',
      capacityStatusAtChange: existing.status as CapacityStatus,
      summary: `Added ${items.length} prerequisite course(s): ${items
        .map((c) => `${c.courseName} (${c.requirementType})`)
        .join(', ')}.`,
      newValue: items.map((c) => ({
        courseCode: c.courseCode ?? null,
        courseName: c.courseName,
        requirementType: c.requirementType,
      })),
    });

    return loadCriteriaDetailInTx(tx, capacityId);
  });
}

/**
 * #379: Update a prerequisite course.
 */
export async function updatePrerequisiteCourse(
  user: AuthenticatedUser,
  capacityId: string,
  courseId: string,
  dto: UpdatePrerequisiteCourseDTO
): Promise<CapacitySelectionCriteriaDetail> {
  const existing = await requireEditableOwnedCapacity(user, capacityId);
  const target = existing.prerequisiteCourses.find((item) => item.id === courseId);

  if (!target) {
    throw new AppError(
      'Prerequisite course not found for this capacity.',
      404,
      'NOT_FOUND'
    );
  }

  if (
    dto.courseName !== undefined &&
    dto.courseName.trim().toLowerCase() !== target.courseName.toLowerCase()
  ) {
    assertNoDuplicateLabels(
      [dto.courseName],
      existing.prerequisiteCourses
        .filter((item) => item.id !== courseId)
        .map((item) => item.courseName),
      'Prerequisite course'
    );
  }

  return prisma.$transaction(async (tx: TxClient) => {
    const updated = await tx.companyCapacityPrerequisiteCourse.update({
      where: { id: courseId },
      data: {
        ...(dto.courseCode !== undefined ? { courseCode: dto.courseCode } : {}),
        ...(dto.courseName !== undefined
          ? { courseName: dto.courseName.trim() }
          : {}),
        ...(dto.requirementType !== undefined
          ? { requirementType: dto.requirementType }
          : {}),
      },
    });

    await recordCriteriaHistoryInTx(tx, {
      capacityId,
      actorId: user.id,
      section: 'PREREQUISITE_COURSES',
      action: 'UPDATED',
      capacityStatusAtChange: existing.status as CapacityStatus,
      summary: `Updated prerequisite course "${updated.courseName}" (${updated.requirementType}).`,
      previousValue: {
        courseCode: target.courseCode,
        courseName: target.courseName,
        requirementType: target.requirementType,
      },
      newValue: {
        courseCode: updated.courseCode,
        courseName: updated.courseName,
        requirementType: updated.requirementType,
      },
    });

    return loadCriteriaDetailInTx(tx, capacityId);
  });
}

/**
 * #379: Remove a prerequisite course.
 */
export async function removePrerequisiteCourse(
  user: AuthenticatedUser,
  capacityId: string,
  courseId: string
): Promise<CapacitySelectionCriteriaDetail> {
  const existing = await requireEditableOwnedCapacity(user, capacityId);
  const target = existing.prerequisiteCourses.find((item) => item.id === courseId);

  if (!target) {
    throw new AppError(
      'Prerequisite course not found for this capacity.',
      404,
      'NOT_FOUND'
    );
  }

  return prisma.$transaction(async (tx: TxClient) => {
    await tx.companyCapacityPrerequisiteCourse.delete({ where: { id: courseId } });

    await recordCriteriaHistoryInTx(tx, {
      capacityId,
      actorId: user.id,
      section: 'PREREQUISITE_COURSES',
      action: 'REMOVED',
      capacityStatusAtChange: existing.status as CapacityStatus,
      summary: `Removed prerequisite course "${target.courseName}".`,
      previousValue: {
        courseCode: target.courseCode,
        courseName: target.courseName,
        requirementType: target.requirementType,
      },
    });

    return loadCriteriaDetailInTx(tx, capacityId);
  });
}

/**
 * #380: Configure work modality (ON_SITE, HYBRID, REMOTE).
 */
export async function updateWorkModalityCriteria(
  user: AuthenticatedUser,
  capacityId: string,
  dto: UpdateWorkModalityDTO
): Promise<CapacitySelectionCriteriaDetail> {
  const existing = await requireEditableOwnedCapacity(user, capacityId);
  const previousModality = existing.selectionCriteria?.workModality ?? null;

  return prisma.$transaction(async (tx: TxClient) => {
    await tx.companyCapacityCriteria.upsert({
      where: { capacityId },
      create: {
        capacityId,
        workModality: dto.workModality,
      },
      update: {
        workModality: dto.workModality,
      },
    });

    await recordCriteriaHistoryInTx(tx, {
      capacityId,
      actorId: user.id,
      section: 'WORK_MODALITY',
      action: previousModality ? 'UPDATED' : 'CREATED',
      capacityStatusAtChange: existing.status as CapacityStatus,
      summary: `Work modality set to ${dto.workModality}.`,
      previousValue: previousModality ? { workModality: previousModality } : null,
      newValue: { workModality: dto.workModality },
    });

    return loadCriteriaDetailInTx(tx, capacityId);
  });
}

/**
 * #381: Configure university-policy-compliant allocation preferences.
 * Any gender-related reserved-slot request is checked against university policy
 * and placed in PENDING_APPROVAL until authorized by the Department Head.
 */
export async function updateAllocationPreferenceCriteria(
  user: AuthenticatedUser,
  capacityId: string,
  dto: UpdateAllocationPreferenceDTO
): Promise<CapacitySelectionCriteriaDetail> {
  const existing = await requireEditableOwnedCapacity(user, capacityId);
  const policy = getUniversityCriteriaPolicy();
  const previousCriteria = existing.selectionCriteria;

  if (dto.allocationPreferenceType === 'FEMALE_RESERVED_SLOTS') {
    if (!policy.allowGenderAllocationPreference) {
      throw new AppError(
        'Gender-related allocation preferences are not permitted under current university policy.',
        403,
        'FORBIDDEN'
      );
    }

    if (
      policy.allowedAllocationPolicyCodes &&
      dto.allocationPolicyCode &&
      !policy.allowedAllocationPolicyCodes.includes(dto.allocationPolicyCode)
    ) {
      throw new AppError(
        `Policy code "${dto.allocationPolicyCode}" is not recognized under university allocation rules.`,
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      dto.reservedSlotsCount !== undefined &&
      dto.reservedSlotsCount !== null &&
      dto.reservedSlotsCount > existing.totalSlots
    ) {
      throw new AppError(
        `Reserved slots (${dto.reservedSlotsCount}) cannot exceed the announcement total capacity (${existing.totalSlots}).`,
        400,
        'VALIDATION_ERROR'
      );
    }
  }

  const isClearing = dto.allocationPreferenceType === 'NONE';

  return prisma.$transaction(async (tx: TxClient) => {
    await tx.companyCapacityCriteria.upsert({
      where: { capacityId },
      create: {
        capacityId,
        allocationPreferenceType: dto.allocationPreferenceType,
        reservedSlotsCount: isClearing ? null : dto.reservedSlotsCount ?? null,
        allocationPolicyCode: isClearing ? null : dto.allocationPolicyCode ?? null,
        allocationPolicyJustification: isClearing
          ? null
          : dto.allocationPolicyJustification ?? null,
        allocationAuthorizationStatus: isClearing
          ? 'NOT_APPLICABLE'
          : 'PENDING_APPROVAL',
      },
      update: {
        allocationPreferenceType: dto.allocationPreferenceType,
        reservedSlotsCount: isClearing ? null : dto.reservedSlotsCount ?? null,
        allocationPolicyCode: isClearing ? null : dto.allocationPolicyCode ?? null,
        allocationPolicyJustification: isClearing
          ? null
          : dto.allocationPolicyJustification ?? null,
        allocationAuthorizationStatus: isClearing
          ? 'NOT_APPLICABLE'
          : 'PENDING_APPROVAL',
        allocationAuthorizedById: null,
        allocationAuthorizedAt: null,
        allocationAuthorizationNote: null,
      },
    });

    await recordCriteriaHistoryInTx(tx, {
      capacityId,
      actorId: user.id,
      section: 'ALLOCATION_PREFERENCE',
      action: isClearing
        ? 'REMOVED'
        : previousCriteria?.allocationPreferenceType === 'FEMALE_RESERVED_SLOTS'
          ? 'UPDATED'
          : 'CREATED',
      capacityStatusAtChange: existing.status as CapacityStatus,
      summary: isClearing
        ? 'Gender-related allocation preference cleared.'
        : `Requested ${dto.reservedSlotsCount} female reserved slot(s) under policy ${dto.allocationPolicyCode} (awaiting university authorization).`,
      previousValue: previousCriteria
        ? {
            allocationPreferenceType: previousCriteria.allocationPreferenceType,
            reservedSlotsCount: previousCriteria.reservedSlotsCount,
            allocationPolicyCode: previousCriteria.allocationPolicyCode,
            allocationAuthorizationStatus:
              previousCriteria.allocationAuthorizationStatus,
          }
        : null,
      newValue: {
        allocationPreferenceType: dto.allocationPreferenceType,
        reservedSlotsCount: isClearing ? null : dto.reservedSlotsCount ?? null,
        allocationPolicyCode: isClearing ? null : dto.allocationPolicyCode ?? null,
        allocationAuthorizationStatus: isClearing
          ? 'NOT_APPLICABLE'
          : 'PENDING_APPROVAL',
      },
    });

    return loadCriteriaDetailInTx(tx, capacityId);
  });
}

/**
 * #381: Department Head authorizes or rejects a gender-related reserved-slot configuration.
 */
export async function authorizeAllocationPreferencePolicy(
  capacityId: string,
  dto: AuthorizeAllocationPolicyDTO,
  reviewerId: string
): Promise<CapacitySelectionCriteriaDetail> {
  const existing = await prisma.companyCapacity.findUnique({
    where: { id: capacityId },
    include: CRITERIA_INCLUDE,
  });

  if (!existing) {
    throw new AppError('Capacity announcement not found.', 404, 'NOT_FOUND');
  }

  const criteria = existing.selectionCriteria;
  if (!criteria || criteria.allocationPreferenceType !== 'FEMALE_RESERVED_SLOTS') {
    throw new AppError(
      'This announcement does not have a pending gender-related allocation preference request.',
      400,
      'BAD_REQUEST'
    );
  }

  const now = new Date();
  const nextStatus: PolicyAuthorizationStatus = dto.decision;

  return prisma.$transaction(async (tx: TxClient) => {
    await tx.companyCapacityCriteria.update({
      where: { capacityId },
      data: {
        allocationAuthorizationStatus: nextStatus,
        allocationAuthorizedById: reviewerId,
        allocationAuthorizedAt: now,
        allocationAuthorizationNote: dto.note ?? null,
      },
    });

    await recordCriteriaHistoryInTx(tx, {
      capacityId,
      actorId: reviewerId,
      section: 'ALLOCATION_PREFERENCE',
      action: dto.decision === 'APPROVED' ? 'POLICY_APPROVED' : 'POLICY_REJECTED',
      capacityStatusAtChange: existing.status as CapacityStatus,
      summary:
        dto.decision === 'APPROVED'
          ? `University authorized ${criteria.reservedSlotsCount} female reserved slot(s) under policy ${criteria.allocationPolicyCode}.`
          : `University rejected allocation preference request: ${dto.note}`,
      previousValue: {
        allocationAuthorizationStatus: criteria.allocationAuthorizationStatus,
      },
      newValue: {
        allocationAuthorizationStatus: nextStatus,
        allocationAuthorizationNote: dto.note ?? null,
      },
    });

    return loadCriteriaDetailInTx(tx, capacityId);
  });
}

/**
 * #383: Preserve a full snapshot in criteria history whenever a revised
 * announcement is resubmitted (REVISION_REQUESTED -> SUBMITTED).
 */
export async function recordCriteriaPreservedOnResubmitInTx(
  tx: TxClient,
  capacityId: string,
  actorId: string
): Promise<void> {
  const capacity = await tx.companyCapacity.findUnique({
    where: { id: capacityId },
    include: {
      selectionCriteria: true,
      technicalSkills: { orderBy: { createdAt: 'asc' } },
      certifications: { orderBy: { createdAt: 'asc' } },
      prerequisiteCourses: { orderBy: { createdAt: 'asc' } },
    },
  });

  if (!capacity) {
    return;
  }

  const hasAnyCriteria =
    Boolean(capacity.selectionCriteria) ||
    capacity.technicalSkills.length > 0 ||
    capacity.certifications.length > 0 ||
    capacity.prerequisiteCourses.length > 0;

  if (!hasAnyCriteria) {
    return;
  }

  await recordCriteriaHistoryInTx(tx, {
    capacityId,
    actorId,
    section: 'ACADEMIC_ELIGIBILITY',
    action: 'PRESERVED_ON_RESUBMIT',
    capacityStatusAtChange: 'SUBMITTED',
    summary:
      'Selection criteria snapshot preserved and locked upon announcement resubmission.',
    newValue: {
      minimumCgpa: capacity.selectionCriteria?.minimumCgpa ?? null,
      workModality: capacity.selectionCriteria?.workModality ?? null,
      allocationPreferenceType:
        capacity.selectionCriteria?.allocationPreferenceType ?? 'NONE',
      reservedSlotsCount: capacity.selectionCriteria?.reservedSlotsCount ?? null,
      allocationAuthorizationStatus:
        capacity.selectionCriteria?.allocationAuthorizationStatus ?? 'NOT_APPLICABLE',
      technicalSkills: capacity.technicalSkills.map((s) => ({
        skillName: s.skillName,
        requirementType: s.requirementType,
      })),
      certifications: capacity.certifications.map((c) => ({
        certificationName: c.certificationName,
        requirementType: c.requirementType,
      })),
      prerequisiteCourses: capacity.prerequisiteCourses.map((c) => ({
        courseCode: c.courseCode,
        courseName: c.courseName,
        requirementType: c.requirementType,
      })),
    },
  });
}
