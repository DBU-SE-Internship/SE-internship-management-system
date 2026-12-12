import type { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import type { PaginationMeta } from '../../shared/types/common.types';
import type { AuthenticatedUser } from '../../shared/types/express';
import { AppError } from '../../shared/utils/AppError';
import { publishCapacityNotification } from './capacity.notifications';
import {
  CRITERIA_SUMMARY_INCLUDE,
  mapApprovedSelectionCriteriaSummary,
  mapDepartmentHeadSelectionCriteriaSummary,
  recordCriteriaPreservedOnResubmitInTx,
} from './criteria.service';
import type {
  ApprovedCapacityOpportunity,
  CapacityHistoryAction,
  CapacityHistoryEntry,
  CapacityStatus,
  CompanyCapacityDetail,
  CompanyCapacityStatusAndHistory,
  CompanyCapacitySummary,
  DepartmentHeadCapacityItem,
  Semester,
} from './capacity.types';
import type {
  CreateCapacityDTO,
  ListApprovedCapacitiesQueryDTO,
  ListCapacitiesQueryDTO,
  ListReviewCapacitiesQueryDTO,
  ReviewCapacityDTO,
  UpdateCapacityDraftDTO,
} from './capacity.validation';

type TxClient = Prisma.TransactionClient;

const HISTORY_INCLUDE = {
  histories: {
    orderBy: { createdAt: 'asc' as const },
    include: {
      actor: {
        select: { id: true, name: true, role: true },
      },
    },
  },
};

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

function mapHistoryEntry(entry: {
  id: string;
  capacityId: string;
  actorId: string | null;
  action: string;
  fromStatus: string | null;
  toStatus: string;
  totalCapacitySnapshot: number;
  feedback: string | null;
  createdAt: Date;
  actor?: { id: string; name: string; role: string } | null;
}): CapacityHistoryEntry {
  return {
    id: entry.id,
    capacityId: entry.capacityId,
    actorId: entry.actorId,
    actorName: entry.actor?.name ?? null,
    actorRole: entry.actor?.role ?? null,
    action: entry.action as CapacityHistoryAction,
    fromStatus: (entry.fromStatus as CapacityStatus | null) ?? null,
    toStatus: entry.toStatus as CapacityStatus,
    totalCapacitySnapshot: entry.totalCapacitySnapshot,
    feedback: entry.feedback,
    createdAt: entry.createdAt.toISOString(),
  };
}

function mapCapacitySummary(record: {
  id: string;
  companyId: string;
  academicYear: string;
  semester: string | null;
  totalSlots: number;
  remainingSlots: number;
  status: string;
  createdById: string;
  submittedAt: Date | null;
  reviewedById: string | null;
  reviewedAt: Date | null;
  reviewFeedback: string | null;
  createdAt: Date;
  updatedAt: Date;
}): CompanyCapacitySummary {
  return {
    id: record.id,
    companyId: record.companyId,
    academicYear: record.academicYear,
    semester: (record.semester as Semester | null) ?? 'FIRST',
    totalCapacity: record.totalSlots,
    remainingSlots: record.remainingSlots,
    status: record.status as CapacityStatus,
    createdById: record.createdById,
    submittedAt: record.submittedAt?.toISOString() ?? null,
    reviewedById: record.reviewedById,
    reviewedAt: record.reviewedAt?.toISOString() ?? null,
    reviewFeedback: record.reviewFeedback,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

function mapCapacityDetail(record: {
  id: string;
  companyId: string;
  academicYear: string;
  semester: string | null;
  totalSlots: number;
  remainingSlots: number;
  status: string;
  createdById: string;
  submittedAt: Date | null;
  reviewedById: string | null;
  reviewedAt: Date | null;
  reviewFeedback: string | null;
  createdAt: Date;
  updatedAt: Date;
  histories: Array<{
    id: string;
    capacityId: string;
    actorId: string | null;
    action: string;
    fromStatus: string | null;
    toStatus: string;
    totalCapacitySnapshot: number;
    feedback: string | null;
    createdAt: Date;
    actor?: { id: string; name: string; role: string } | null;
  }>;
}): CompanyCapacityDetail {
  return {
    ...mapCapacitySummary(record),
    histories: record.histories.map(mapHistoryEntry),
  };
}

async function findOwnedCapacityOrThrow(capacityId: string, companyId: string) {
  const capacity = await prisma.companyCapacity.findUnique({
    where: { id: capacityId },
    include: HISTORY_INCLUDE,
  });

  if (!capacity) {
    throw new AppError('Capacity announcement not found.', 404, 'NOT_FOUND');
  }

  if (capacity.companyId !== companyId) {
    throw new AppError(
      "You do not have permission to access another company's capacity announcement.",
      403,
      'FORBIDDEN'
    );
  }

  return capacity;
}

async function assertNoDuplicatePeriod(
  companyId: string,
  academicYear: string,
  semester: Semester,
  excludeCapacityId?: string
): Promise<void> {
  const existing = await prisma.companyCapacity.findFirst({
    where: {
      companyId,
      academicYear,
      semester,
      ...(excludeCapacityId ? { id: { not: excludeCapacityId } } : {}),
    },
    select: { id: true },
  });

  if (existing) {
    throw new AppError(
      `A capacity announcement for ${academicYear} (${semester}) already exists for your company.`,
      409,
      'CONFLICT'
    );
  }
}

/**
 * #361: Create an internship capacity announcement (DRAFT or SUBMITTED).
 */
export async function createCapacityAnnouncement(
  user: AuthenticatedUser,
  dto: CreateCapacityDTO
): Promise<CompanyCapacityDetail> {
  const companyId = requireRepCompanyId(user);
  await assertNoDuplicatePeriod(companyId, dto.academicYear, dto.semester);

  const now = new Date();
  const isImmediateSubmit = dto.status === 'SUBMITTED';

  const created = await prisma.$transaction(async (tx: TxClient) => {
    const capacity = await tx.companyCapacity.create({
      data: {
        companyId,
        title: `${dto.academicYear} (${dto.semester}) Internship Capacity`,
        academicYear: dto.academicYear,
        semester: dto.semester,
        totalSlots: dto.totalCapacity,
        remainingSlots: dto.totalCapacity,
        status: dto.status,
        createdById: user.id,
        ...(isImmediateSubmit ? { submittedAt: now } : {}),
      },
    });

    await tx.companyCapacityHistory.create({
      data: {
        capacityId: capacity.id,
        actorId: user.id,
        action: 'CREATED',
        fromStatus: null,
        toStatus: 'DRAFT',
        totalCapacitySnapshot: dto.totalCapacity,
        feedback: 'Capacity announcement created.',
      },
    });

    if (isImmediateSubmit) {
      await tx.companyCapacityHistory.create({
        data: {
          capacityId: capacity.id,
          actorId: user.id,
          action: 'SUBMITTED',
          fromStatus: 'DRAFT',
          toStatus: 'SUBMITTED',
          totalCapacitySnapshot: dto.totalCapacity,
          feedback: 'Capacity announcement submitted to Department Head for review.',
        },
      });
    }

    return tx.companyCapacity.findUniqueOrThrow({
      where: { id: capacity.id },
      include: HISTORY_INCLUDE,
    });
  });

  if (isImmediateSubmit) {
    const companyName = await getCompanyNameById(companyId);
    await publishCapacityNotification({
      type: 'CAPACITY_SUBMITTED',
      capacityId: created.id,
      companyId,
      companyName,
      academicYear: created.academicYear,
      semester: (created.semester as Semester | null) ?? dto.semester,
      totalCapacity: created.totalSlots,
      actorId: user.id,
    });
  }

  return mapCapacityDetail(created);
}

async function getCompanyNameById(companyId: string): Promise<string> {
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { name: true },
  });
  return company?.name ?? 'Partner Company';
}

/**
 * #363: List own company's capacity announcements with pagination and filters.
 */
export async function listMyCapacityAnnouncements(
  user: AuthenticatedUser,
  query: ListCapacitiesQueryDTO
): Promise<{ items: CompanyCapacitySummary[]; pagination: PaginationMeta }> {
  const companyId = requireRepCompanyId(user);

  const where: Prisma.CompanyCapacityWhereInput = {
    companyId,
    ...(query.status ? { status: query.status } : {}),
    ...(query.academicYear ? { academicYear: query.academicYear } : {}),
    ...(query.semester ? { semester: query.semester } : {}),
  };

  const skip = (query.page - 1) * query.limit;

  const [records, totalItems] = await prisma.$transaction([
    prisma.companyCapacity.findMany({
      where,
      skip,
      take: query.limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.companyCapacity.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalItems / query.limit));

  return {
    items: records.map(mapCapacitySummary),
    pagination: {
      page: query.page,
      limit: query.limit,
      totalItems,
      totalPages,
      hasNextPage: query.page < totalPages,
      hasPrevPage: query.page > 1,
    },
  };
}

/**
 * #363: Retrieve a single owned capacity announcement by ID.
 */
export async function getMyCapacityAnnouncementById(
  user: AuthenticatedUser,
  capacityId: string
): Promise<CompanyCapacityDetail> {
  const companyId = requireRepCompanyId(user);
  const capacity = await findOwnedCapacityOrThrow(capacityId, companyId);
  return mapCapacityDetail(capacity);
}

/**
 * #362 & #367: Update a capacity announcement while in DRAFT or REVISION_REQUESTED status.
 */
export async function updateMyCapacityDraft(
  user: AuthenticatedUser,
  capacityId: string,
  dto: UpdateCapacityDraftDTO
): Promise<CompanyCapacityDetail> {
  const companyId = requireRepCompanyId(user);
  const existing = await findOwnedCapacityOrThrow(capacityId, companyId);

  if (existing.status !== 'DRAFT' && existing.status !== 'REVISION_REQUESTED') {
    throw new AppError(
      `Only DRAFT or REVISION_REQUESTED announcements can be edited (current status: ${existing.status}).`,
      403,
      'FORBIDDEN'
    );
  }

  const nextAcademicYear = dto.academicYear ?? existing.academicYear;
  const nextSemester = dto.semester ?? ((existing.semester as Semester | null) ?? 'FIRST');

  if (dto.academicYear !== undefined || dto.semester !== undefined) {
    await assertNoDuplicatePeriod(
      companyId,
      nextAcademicYear,
      nextSemester,
      capacityId
    );
  }

  const currentStatus = existing.status as CapacityStatus;
  const nextTotalCapacity = dto.totalCapacity ?? existing.totalSlots;

  if (dto.totalCapacity !== undefined) {
    const criteria = await prisma.companyCapacityCriteria.findUnique({
      where: { capacityId },
      select: { reservedSlotsCount: true, allocationPreferenceType: true },
    });
    if (
      criteria?.allocationPreferenceType === 'FEMALE_RESERVED_SLOTS' &&
      criteria.reservedSlotsCount !== null &&
      dto.totalCapacity < criteria.reservedSlotsCount
    ) {
      throw new AppError(
        `Total capacity (${dto.totalCapacity}) cannot be less than reserved allocation slots (${criteria.reservedSlotsCount}).`,
        400,
        'VALIDATION_ERROR'
      );
    }
  }

  const updated = await prisma.$transaction(async (tx: TxClient) => {
    await tx.companyCapacity.update({
      where: { id: capacityId },
      data: {
        ...(dto.academicYear !== undefined ? { academicYear: dto.academicYear } : {}),
        ...(dto.semester !== undefined ? { semester: dto.semester } : {}),
        ...(dto.totalCapacity !== undefined
          ? {
              totalSlots: dto.totalCapacity,
              remainingSlots: dto.totalCapacity,
            }
          : {}),
      },
    });

    await tx.companyCapacityHistory.create({
      data: {
        capacityId,
        actorId: user.id,
        action: 'DRAFT_UPDATED',
        fromStatus: currentStatus,
        toStatus: currentStatus,
        totalCapacitySnapshot: nextTotalCapacity,
        feedback:
          currentStatus === 'REVISION_REQUESTED'
            ? 'Capacity announcement edited while addressing requested revisions.'
            : 'Draft capacity announcement updated.',
      },
    });

    return tx.companyCapacity.findUniqueOrThrow({
      where: { id: capacityId },
      include: HISTORY_INCLUDE,
    });
  });

  return mapCapacityDetail(updated);
}

/**
 * #362: Delete an eligible DRAFT capacity announcement.
 */
export async function deleteMyCapacityDraft(
  user: AuthenticatedUser,
  capacityId: string
): Promise<{ id: string }> {
  const companyId = requireRepCompanyId(user);
  const existing = await findOwnedCapacityOrThrow(capacityId, companyId);

  if (existing.status !== 'DRAFT') {
    throw new AppError(
      `Only DRAFT announcements can be deleted (current status: ${existing.status}).`,
      403,
      'FORBIDDEN'
    );
  }

  await prisma.companyCapacity.delete({
    where: { id: capacityId },
  });

  return { id: capacityId };
}

/**
 * #364: Submit a DRAFT capacity announcement to the Department Head for review.
 */
export async function submitMyCapacityAnnouncement(
  user: AuthenticatedUser,
  capacityId: string
): Promise<CompanyCapacityDetail> {
  const companyId = requireRepCompanyId(user);
  const existing = await findOwnedCapacityOrThrow(capacityId, companyId);

  if (existing.status !== 'DRAFT') {
    throw new AppError(
      `Only DRAFT announcements can be submitted (current status: ${existing.status}).`,
      400,
      'BAD_REQUEST'
    );
  }

  if (!existing.academicYear || !existing.semester || existing.totalSlots < 1) {
    throw new AppError(
      'Academic year, semester, and a positive total capacity are required before submission.',
      400,
      'VALIDATION_ERROR'
    );
  }

  const submittedAt = new Date();

  const updated = await prisma.$transaction(async (tx: TxClient) => {
    await tx.companyCapacity.update({
      where: { id: capacityId },
      data: {
        status: 'SUBMITTED',
        submittedAt,
      },
    });

    await tx.companyCapacityHistory.create({
      data: {
        capacityId,
        actorId: user.id,
        action: 'SUBMITTED',
        fromStatus: 'DRAFT',
        toStatus: 'SUBMITTED',
        totalCapacitySnapshot: existing.totalSlots,
        feedback: 'Capacity announcement submitted to Department Head for review.',
      },
    });

    return tx.companyCapacity.findUniqueOrThrow({
      where: { id: capacityId },
      include: HISTORY_INCLUDE,
    });
  });

  const companyName = await getCompanyNameById(companyId);
  await publishCapacityNotification({
    type: 'CAPACITY_SUBMITTED',
    capacityId: updated.id,
    companyId,
    companyName,
    academicYear: updated.academicYear,
    semester: (updated.semester as Semester | null) ?? 'FIRST',
    totalCapacity: updated.totalSlots,
    actorId: user.id,
  });

  return mapCapacityDetail(updated);
}

/**
 * #367 & #368: Resubmit an announcement returned for revision (REVISION_REQUESTED -> SUBMITTED).
 * Preserves previous review feedback and submission/review history.
 */
export async function resubmitMyCapacityAnnouncement(
  user: AuthenticatedUser,
  capacityId: string,
  note?: string
): Promise<CompanyCapacityDetail> {
  const companyId = requireRepCompanyId(user);
  const existing = await findOwnedCapacityOrThrow(capacityId, companyId);

  if (existing.status !== 'REVISION_REQUESTED') {
    throw new AppError(
      `Only REVISION_REQUESTED announcements can be resubmitted (current status: ${existing.status}).`,
      400,
      'BAD_REQUEST'
    );
  }

  if (!existing.academicYear || !existing.semester || existing.totalSlots < 1) {
    throw new AppError(
      'Academic year, semester, and a positive total capacity are required before resubmission.',
      400,
      'VALIDATION_ERROR'
    );
  }

  const submittedAt = new Date();

  const updated = await prisma.$transaction(async (tx: TxClient) => {
    await tx.companyCapacity.update({
      where: { id: capacityId },
      data: {
        status: 'SUBMITTED',
        submittedAt,
      },
    });

    await tx.companyCapacityHistory.create({
      data: {
        capacityId,
        actorId: user.id,
        action: 'RESUBMITTED',
        fromStatus: 'REVISION_REQUESTED',
        toStatus: 'SUBMITTED',
        totalCapacitySnapshot: existing.totalSlots,
        feedback:
          note ??
          'Revised capacity announcement resubmitted to Department Head for review.',
      },
    });

    await recordCriteriaPreservedOnResubmitInTx(tx, capacityId, user.id);

    return tx.companyCapacity.findUniqueOrThrow({
      where: { id: capacityId },
      include: HISTORY_INCLUDE,
    });
  });

  const companyName = await getCompanyNameById(companyId);
  await publishCapacityNotification({
    type: 'CAPACITY_RESUBMITTED',
    capacityId: updated.id,
    companyId,
    companyName,
    academicYear: updated.academicYear,
    semester: (updated.semester as Semester | null) ?? 'FIRST',
    totalCapacity: updated.totalSlots,
    actorId: user.id,
  });

  return mapCapacityDetail(updated);
}

/**
 * #366: Department Head retrieves submitted/reviewable capacity announcements.
 */
export async function listCapacitiesForDepartmentHeadReview(
  query: ListReviewCapacitiesQueryDTO
): Promise<{ items: DepartmentHeadCapacityItem[]; pagination: PaginationMeta }> {
  const where: Prisma.CompanyCapacityWhereInput = {
    status: query.status ?? { in: ['SUBMITTED', 'APPROVED', 'REVISION_REQUESTED'] },
    ...(query.academicYear ? { academicYear: query.academicYear } : {}),
    ...(query.semester ? { semester: query.semester } : {}),
    ...(query.companyId ? { companyId: query.companyId } : {}),
  };

  const skip = (query.page - 1) * query.limit;

  const [records, totalItems] = await prisma.$transaction([
    prisma.companyCapacity.findMany({
      where,
      skip,
      take: query.limit,
      orderBy: [{ submittedAt: 'desc' }, { createdAt: 'desc' }],
      include: {
        company: {
          select: {
            id: true,
            name: true,
            industrySector: true,
            city: true,
            region: true,
            partnershipStatus: true,
            verificationStatus: true,
          },
        },
        createdBy: {
          select: { id: true, name: true, email: true },
        },
        ...CRITERIA_SUMMARY_INCLUDE,
      },
    }),
    prisma.companyCapacity.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalItems / query.limit));

  return {
    items: records.map((record) => ({
      ...mapCapacitySummary(record),
      company: record.company,
      createdBy: record.createdBy,
      selectionCriteria: mapDepartmentHeadSelectionCriteriaSummary(record),
    })),
    pagination: {
      page: query.page,
      limit: query.limit,
      totalItems,
      totalPages,
      hasNextPage: query.page < totalPages,
      hasPrevPage: query.page > 1,
    },
  };
}

/**
 * #366 & #368: Department Head reviews a SUBMITTED capacity announcement
 * (SUBMITTED -> APPROVED or REVISION_REQUESTED).
 */
export async function reviewCapacityAnnouncement(
  capacityId: string,
  dto: ReviewCapacityDTO,
  reviewerId: string
): Promise<CompanyCapacityDetail> {
  const existing = await prisma.companyCapacity.findUnique({
    where: { id: capacityId },
    include: {
      company: {
        select: { id: true, name: true },
      },
      selectionCriteria: {
        select: {
          allocationPreferenceType: true,
          allocationAuthorizationStatus: true,
        },
      },
    },
  });

  if (!existing) {
    throw new AppError('Capacity announcement not found.', 404, 'NOT_FOUND');
  }

  if (existing.status !== 'SUBMITTED') {
    throw new AppError(
      `Only SUBMITTED capacity announcements can be reviewed (current status: ${existing.status}).`,
      400,
      'BAD_REQUEST'
    );
  }

  if (
    dto.decision === 'APPROVED' &&
    existing.selectionCriteria?.allocationPreferenceType === 'FEMALE_RESERVED_SLOTS' &&
    existing.selectionCriteria.allocationAuthorizationStatus === 'PENDING_APPROVAL'
  ) {
    throw new AppError(
      'Pending gender-related allocation preference must be authorized or rejected before approving this capacity announcement.',
      409,
      'CONFLICT'
    );
  }

  const reviewedAt = new Date();
  const feedbackText =
    dto.decision === 'REVISION_REQUESTED'
      ? dto.reviewFeedback!
      : dto.reviewFeedback ?? 'Capacity announcement approved by Department Head.';

  const updated = await prisma.$transaction(async (tx: TxClient) => {
    await tx.companyCapacity.update({
      where: { id: capacityId },
      data: {
        status: dto.decision,
        reviewedById: reviewerId,
        reviewedAt,
        ...(dto.decision === 'APPROVED'
          ? {
              approvedById: reviewerId,
              approvedAt: reviewedAt,
            }
          : {}),
        reviewFeedback:
          dto.decision === 'REVISION_REQUESTED'
            ? dto.reviewFeedback!
            : dto.reviewFeedback ?? null,
      },
    });

    await tx.companyCapacityHistory.create({
      data: {
        capacityId,
        actorId: reviewerId,
        action: dto.decision,
        fromStatus: 'SUBMITTED',
        toStatus: dto.decision,
        totalCapacitySnapshot: existing.totalSlots,
        feedback: feedbackText,
      },
    });

    return tx.companyCapacity.findUniqueOrThrow({
      where: { id: capacityId },
      include: HISTORY_INCLUDE,
    });
  });

  await publishCapacityNotification({
    type:
      dto.decision === 'APPROVED'
        ? 'CAPACITY_APPROVED'
        : 'CAPACITY_REVISION_REQUESTED',
    capacityId: updated.id,
    companyId: existing.companyId,
    companyName: existing.company.name,
    academicYear: updated.academicYear,
    semester: (updated.semester as Semester | null) ?? 'FIRST',
    totalCapacity: updated.totalSlots,
    actorId: reviewerId,
    feedback: dto.reviewFeedback ?? null,
  });

  return mapCapacityDetail(updated);
}

/**
 * #369: Public student-safe query returning ONLY APPROVED capacity announcements
 * from verified, active, non-expired partner companies. Exported via `companies/index.ts`.
 */
export async function listApprovedCapacityAnnouncements(
  query: ListApprovedCapacitiesQueryDTO
): Promise<{ items: ApprovedCapacityOpportunity[]; pagination: PaginationMeta }> {
  const now = new Date();

  const where: Prisma.CompanyCapacityWhereInput = {
    status: 'APPROVED',
    remainingSlots: { gt: 0 },
    ...(query.academicYear ? { academicYear: query.academicYear } : {}),
    ...(query.semester ? { semester: query.semester } : {}),
    company: {
      isProfileCompleted: true,
      partnershipStatus: 'ACTIVE',
      OR: [{ mouEndDate: null }, { mouEndDate: { gt: now } }],
      ...(query.industrySector
        ? { industrySector: { contains: query.industrySector, mode: 'insensitive' } }
        : {}),
      ...(query.city ? { city: { contains: query.city, mode: 'insensitive' } } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { industrySector: { contains: query.search, mode: 'insensitive' } },
              { description: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
  };

  const skip = (query.page - 1) * query.limit;

  const [records, totalItems] = await prisma.$transaction([
    prisma.companyCapacity.findMany({
      where,
      skip,
      take: query.limit,
      orderBy: [{ reviewedAt: 'desc' }, { createdAt: 'desc' }],
      include: {
        company: {
          select: {
            id: true,
            name: true,
            industrySector: true,
            city: true,
            region: true,
            address: true,
            website: true,
            description: true,
            companySize: true,
          },
        },
        ...CRITERIA_SUMMARY_INCLUDE,
      },
    }),
    prisma.companyCapacity.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalItems / query.limit));

  return {
    items: records.map((record) => ({
      id: record.id,
      academicYear: record.academicYear,
      semester: (record.semester as Semester | null) ?? 'FIRST',
      totalCapacity: record.totalSlots,
      remainingSlots: record.remainingSlots,
      approvedAt: (record.approvedAt ?? record.reviewedAt)?.toISOString() ?? null,
      company: record.company,
      selectionCriteria: mapApprovedSelectionCriteriaSummary(record),
    })),
    pagination: {
      page: query.page,
      limit: query.limit,
      totalItems,
      totalPages,
      hasNextPage: query.page < totalPages,
      hasPrevPage: query.page > 1,
    },
  };
}

/**
 * #365: Retrieve status, review feedback, and chronological history for an announcement.
 */
export async function getMyCapacityStatusAndHistory(
  user: AuthenticatedUser,
  capacityId: string
): Promise<CompanyCapacityStatusAndHistory> {
  const companyId = requireRepCompanyId(user);
  const capacity = await findOwnedCapacityOrThrow(capacityId, companyId);

  return {
    capacityId: capacity.id,
    companyId: capacity.companyId,
    academicYear: capacity.academicYear,
    semester: (capacity.semester as Semester | null) ?? 'FIRST',
    currentStatus: capacity.status as CapacityStatus,
    totalCapacity: capacity.totalSlots,
    remainingSlots: capacity.remainingSlots,
    submittedAt: capacity.submittedAt?.toISOString() ?? null,
    reviewedById: capacity.reviewedById,
    reviewedAt: capacity.reviewedAt?.toISOString() ?? null,
    reviewFeedback: capacity.reviewFeedback,
    histories: capacity.histories.map(mapHistoryEntry),
  };
}
