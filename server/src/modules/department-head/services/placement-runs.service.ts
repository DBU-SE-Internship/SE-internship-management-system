import { Prisma } from '@prisma/client';
import { prisma } from '../../../config/prisma';
import { PORTAL_TYPES, ROLES, USER_STATUSES } from '../../../shared/constants/roles';
import { AppError } from '../../../shared/utils/AppError';
import type {
  PaginatedResult,
  PlacementRunDTO,
  ProvisionalPlacementResult,
} from '../types/placement-management.types';
import {
  canFinalizePlacementRun,
  canReviewPlacementRun,
  canUpdatePlacementRunStatus,
} from './placement-run-lifecycle';
import {
  savePlacementRunResultsSchema,
  type CreatePlacementRunDTO,
  type PlacementRunListQueryDTO,
  type ReviewPlacementRunDTO,
  type SavePlacementRunResultsDTO,
  type UpdatePlacementRunStatusDTO,
} from '../validations/placement-management.validation';

type TxClient = Prisma.TransactionClient;

const placementRunInclude = {
  createdBy: { select: { id: true, name: true } },
  reviewedBy: { select: { id: true, name: true } },
  finalizedBy: { select: { id: true, name: true } },
} satisfies Prisma.PlacementRunInclude;

type PlacementRunRecord = Prisma.PlacementRunGetPayload<{
  include: typeof placementRunInclude;
}>;

function mapPlacementRun(run: PlacementRunRecord): PlacementRunDTO {
  return {
    id: run.id,
    academicYear: run.academicYear,
    status: run.status,
    createdBy: run.createdBy,
    provisionalResults: run.provisionalResults,
    reviewStatus: run.reviewStatus,
    reviewedBy: run.reviewedBy,
    reviewedAt: run.reviewedAt?.toISOString() ?? null,
    reviewNote: run.reviewNote,
    finalizedResults: run.finalizedResults,
    finalizedBy: run.finalizedBy,
    createdAt: run.createdAt.toISOString(),
    completedAt: run.completedAt?.toISOString() ?? null,
    finalizedAt: run.finalizedAt?.toISOString() ?? null,
    updatedAt: run.updatedAt.toISOString(),
  };
}

function paginationMeta(page: number, limit: number, totalItems: number) {
  const totalPages = Math.max(1, Math.ceil(totalItems / limit));
  return {
    page,
    limit,
    totalItems,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

function toJsonResults(results: ProvisionalPlacementResult[]): Prisma.InputJsonArray {
  return results.map((result) => ({
    studentUserId: result.studentUserId,
    capacityId: result.capacityId,
    ...(result.applicationId ? { applicationId: result.applicationId } : {}),
    startDate: result.startDate,
    endDate: result.endDate,
    ...(result.mentorId ? { mentorId: result.mentorId } : {}),
    ...(result.supervisorId ? { supervisorId: result.supervisorId } : {}),
  }));
}

async function validateResultReferences(
  transaction: TxClient,
  academicYear: string,
  results: ProvisionalPlacementResult[]
): Promise<void> {
  const studentIds = [...new Set(results.map((result) => result.studentUserId))];
  const capacityIds = [...new Set(results.map((result) => result.capacityId))];
  const mentorIds = [
    ...new Set(results.flatMap((result) => (result.mentorId ? [result.mentorId] : []))),
  ];
  const supervisorIds = [
    ...new Set(
      results.flatMap((result) =>
        result.supervisorId ? [result.supervisorId] : []
      )
    ),
  ];
  const applicationIds = [
    ...new Set(
      results.flatMap((result) => (result.applicationId ? [result.applicationId] : []))
    ),
  ];

  const [students, capacities, mentors, supervisors, applications] = await Promise.all([
    transaction.user.findMany({
      where: {
        id: { in: studentIds },
        role: ROLES.STUDENT,
        portalType: PORTAL_TYPES.INSIDER,
      },
      select: {
        id: true,
        status: true,
        studentProfile: { select: { enrollmentStatus: true } },
      },
    }),
    transaction.companyCapacity.findMany({
      where: { id: { in: capacityIds }, academicYear },
      select: {
        id: true,
        companyId: true,
        status: true,
        remainingSlots: true,
        applicationDeadline: true,
        company: { select: { partnershipStatus: true } },
      },
    }),
    mentorIds.length > 0
      ? transaction.user.findMany({
          where: {
            id: { in: mentorIds },
            role: ROLES.MENTOR,
            portalType: PORTAL_TYPES.INSIDER,
            status: USER_STATUSES.ACTIVE,
          },
          select: { id: true },
        })
      : Promise.resolve([]),
    supervisorIds.length > 0
      ? transaction.user.findMany({
          where: {
            id: { in: supervisorIds },
            role: ROLES.SUPERVISOR,
            portalType: PORTAL_TYPES.OUTSIDER,
            status: USER_STATUSES.ACTIVE,
          },
          select: { id: true, companyId: true },
        })
      : Promise.resolve([]),
    applicationIds.length > 0
      ? transaction.internshipApplication.findMany({
          where: { id: { in: applicationIds } },
          select: {
            id: true,
            studentId: true,
            capacityId: true,
            status: true,
          },
        })
      : Promise.resolve([]),
  ]);

  const studentById = new Map(students.map((student) => [student.id, student]));
  for (const studentId of studentIds) {
    const student = studentById.get(studentId);
    if (!student) {
      throw new AppError('A placement result references an unknown student.', 404, 'NOT_FOUND');
    }
    if (
      student.status !== USER_STATUSES.ACTIVE ||
      student.studentProfile?.enrollmentStatus !== 'ACTIVE'
    ) {
      throw new AppError(
        'Placement results can only include active students with active enrollment.',
        409,
        'CONFLICT'
      );
    }
  }

  const capacityById = new Map(capacities.map((capacity) => [capacity.id, capacity]));
  for (const capacityId of capacityIds) {
    const capacity = capacityById.get(capacityId);
    if (!capacity) {
      throw new AppError(
        "A placement result references an opportunity outside this run's academic year.",
        409,
        'CONFLICT'
      );
    }
    if (
      capacity.status !== 'APPROVED' ||
      capacity.company.partnershipStatus !== 'ACTIVE' ||
      capacity.applicationDeadline.getTime() < Date.now()
    ) {
      throw new AppError(
        'Placement results can only use approved, active opportunities with an open deadline.',
        409,
        'CONFLICT'
      );
    }
  }

  const mentorIdSet = new Set(mentors.map((mentor) => mentor.id));
  if (mentorIds.some((mentorId) => !mentorIdSet.has(mentorId))) {
    throw new AppError(
      'Placement results can only assign active academic mentors.',
      409,
      'CONFLICT'
    );
  }

  const supervisorById = new Map(
    supervisors.map((supervisor) => [supervisor.id, supervisor])
  );
  for (const result of results) {
    if (!result.supervisorId) continue;
    const supervisor = supervisorById.get(result.supervisorId);
    const capacity = capacityById.get(result.capacityId);
    if (!supervisor || supervisor.companyId !== capacity?.companyId) {
      throw new AppError(
        'A placement supervisor must be active and belong to the opportunity company.',
        409,
        'CONFLICT'
      );
    }
  }

  const applicationById = new Map(
    applications.map((application) => [application.id, application])
  );
  for (const result of results) {
    if (!result.applicationId) continue;
    const application = applicationById.get(result.applicationId);
    if (
      !application ||
      application.studentId !== result.studentUserId ||
      application.capacityId !== result.capacityId
    ) {
      throw new AppError(
        'A placement result’s application does not match its student and opportunity.',
        409,
        'CONFLICT'
      );
    }
    if (application.status === 'REJECTED' || application.status === 'WITHDRAWN') {
      throw new AppError(
        'Rejected or withdrawn applications cannot be finalized.',
        409,
        'CONFLICT'
      );
    }
  }
}

async function getRunOrThrow(
  transaction: TxClient,
  runId: string
): Promise<Prisma.PlacementRunGetPayload<{}>> {
  const run = await transaction.placementRun.findUnique({ where: { id: runId } });
  if (!run) {
    throw new AppError('Placement run not found.', 404, 'NOT_FOUND');
  }
  return run;
}

export async function listPlacementRuns(
  query: PlacementRunListQueryDTO
): Promise<PaginatedResult<PlacementRunDTO>> {
  const where: Prisma.PlacementRunWhereInput = {
    ...(query.academicYear ? { academicYear: query.academicYear } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.reviewStatus ? { reviewStatus: query.reviewStatus } : {}),
  };
  const [records, totalItems] = await prisma.$transaction([
    prisma.placementRun.findMany({
      where,
      include: placementRunInclude,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.placementRun.count({ where }),
  ]);
  return {
    items: records.map(mapPlacementRun),
    pagination: paginationMeta(query.page, query.limit, totalItems),
  };
}

export async function getPlacementRun(runId: string): Promise<PlacementRunDTO> {
  const run = await prisma.placementRun.findUnique({
    where: { id: runId },
    include: placementRunInclude,
  });
  if (!run) {
    throw new AppError('Placement run not found.', 404, 'NOT_FOUND');
  }
  return mapPlacementRun(run);
}

export async function createPlacementRun(
  dto: CreatePlacementRunDTO,
  createdById: string
): Promise<PlacementRunDTO> {
  const run = await prisma.placementRun.create({
    data: {
      academicYear: dto.academicYear,
      createdById,
    },
    include: placementRunInclude,
  });
  return mapPlacementRun(run);
}

export async function updatePlacementRunStatus(
  runId: string,
  dto: UpdatePlacementRunStatusDTO
): Promise<PlacementRunDTO> {
  const current = await prisma.placementRun.findUnique({ where: { id: runId } });
  if (!current) {
    throw new AppError('Placement run not found.', 404, 'NOT_FOUND');
  }

  if (!canUpdatePlacementRunStatus(current.status, dto.status)) {
    throw new AppError(
      `A placement run in ${current.status} status cannot transition to ${dto.status}.`,
      409,
      'CONFLICT'
    );
  }

  const updated = await prisma.placementRun.updateMany({
    where: { id: runId, status: current.status },
    data: { status: dto.status },
  });
  if (updated.count !== 1) {
    throw new AppError(
      'The placement run changed before its status could be updated.',
      409,
      'CONFLICT'
    );
  }
  return getPlacementRun(runId);
}

export async function savePlacementRunResults(
  runId: string,
  dto: SavePlacementRunResultsDTO
): Promise<PlacementRunDTO> {
  const results: ProvisionalPlacementResult[] = dto.results;
  return prisma.$transaction(async (transaction) => {
    const run = await getRunOrThrow(transaction, runId);
    if (run.status !== 'PENDING' && run.status !== 'RUNNING') {
      throw new AppError(
        `Provisional results cannot be saved for a run in ${run.status} status.`,
        409,
        'CONFLICT'
      );
    }
    if (run.reviewStatus !== 'PENDING') {
      throw new AppError(
        'A reviewed placement run cannot have its results changed.',
        409,
        'CONFLICT'
      );
    }

    await validateResultReferences(transaction, run.academicYear, results);
    const updated = await transaction.placementRun.updateMany({
      where: { id: runId, status: run.status, reviewStatus: 'PENDING' },
      data: {
        provisionalResults: toJsonResults(results),
        status: 'COMPLETED',
        completedAt: new Date(),
      },
    });
    if (updated.count !== 1) {
      throw new AppError(
        'The placement run changed before provisional results could be saved.',
        409,
        'CONFLICT'
      );
    }

    const saved = await transaction.placementRun.findUnique({
      where: { id: runId },
      include: placementRunInclude,
    });
    if (!saved) {
      throw new AppError('Placement run not found.', 404, 'NOT_FOUND');
    }
    return mapPlacementRun(saved);
  });
}

export async function reviewPlacementRun(
  runId: string,
  dto: ReviewPlacementRunDTO,
  reviewedById: string
): Promise<PlacementRunDTO> {
  const current = await prisma.placementRun.findUnique({ where: { id: runId } });
  if (!current) {
    throw new AppError('Placement run not found.', 404, 'NOT_FOUND');
  }
  if (!canReviewPlacementRun(current.status, current.reviewStatus)) {
    throw new AppError(
      'Only completed, unreviewed placement runs can be reviewed.',
      409,
      'CONFLICT'
    );
  }

  const updated = await prisma.placementRun.updateMany({
    where: {
      id: runId,
      status: 'COMPLETED',
      reviewStatus: 'PENDING',
    },
    data: {
      reviewStatus: dto.status,
      reviewedById,
      reviewedAt: new Date(),
      reviewNote: dto.note ?? null,
    },
  });
  if (updated.count !== 1) {
    throw new AppError(
      'The placement run changed before the review could be saved.',
      409,
      'CONFLICT'
    );
  }
  return getPlacementRun(runId);
}

function parseProvisionalResults(
  value: Prisma.JsonValue | null
): ProvisionalPlacementResult[] {
  if (value === null) {
    throw new AppError(
      'The placement run has no provisional results to finalize.',
      409,
      'CONFLICT'
    );
  }

  const parsed = savePlacementRunResultsSchema.safeParse({ results: value });
  if (!parsed.success) {
    throw new AppError(
      'The stored provisional placement results are invalid.',
      500,
      'INTERNAL_SERVER_ERROR'
    );
  }
  return parsed.data.results;
}

function groupByCapacity(
  results: ProvisionalPlacementResult[]
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const result of results) {
    counts.set(result.capacityId, (counts.get(result.capacityId) ?? 0) + 1);
  }
  return counts;
}

function isConcurrencyConflict(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    (error.code === 'P2002' || error.code === 'P2034')
  );
}

export async function finalizePlacementRun(
  runId: string,
  finalizedById: string
): Promise<PlacementRunDTO> {
  try {
    return await prisma.$transaction(
      async (transaction) => {
        const run = await getRunOrThrow(transaction, runId);
        if (
          !canFinalizePlacementRun(
            run.status,
            run.reviewStatus,
            run.finalizedAt
          )
        ) {
          throw new AppError(
            'Only an approved, completed, unfinalized run can be finalized.',
            409,
            'CONFLICT'
          );
        }

        const results = parseProvisionalResults(run.provisionalResults);
        await validateResultReferences(transaction, run.academicYear, results);

        const existingPlacements = await transaction.placement.findMany({
          where: {
            academicYear: run.academicYear,
            studentId: { in: results.map((result) => result.studentUserId) },
            status: { not: 'TERMINATED' },
          },
          select: { studentId: true },
        });
        if (existingPlacements.length > 0) {
          throw new AppError(
            'One or more students already have a non-terminated placement for this academic year.',
            409,
            'CONFLICT'
          );
        }

        const assignmentsByCapacity = groupByCapacity(results);
        const placementIds: string[] = [];
        for (const [capacityId, slotCount] of assignmentsByCapacity) {
          const capacityUpdate = await transaction.companyCapacity.updateMany({
            where: {
              id: capacityId,
              academicYear: run.academicYear,
              status: 'APPROVED',
              remainingSlots: { gte: slotCount },
            },
            data: { remainingSlots: { decrement: slotCount } },
          });
          if (capacityUpdate.count !== 1) {
            throw new AppError(
              'An opportunity no longer has enough remaining slots for this run.',
              409,
              'CONFLICT'
            );
          }
        }

        for (const result of results) {
          const capacity = await transaction.companyCapacity.findUnique({
            where: { id: result.capacityId },
            select: { companyId: true },
          });
          if (!capacity) {
            throw new AppError('Internship opportunity not found.', 404, 'NOT_FOUND');
          }
          const placement = await transaction.placement.create({
            data: {
              studentId: result.studentUserId,
              companyId: capacity.companyId,
              mentorId: result.mentorId,
              supervisorId: result.supervisorId,
              applicationId: result.applicationId,
              academicYear: run.academicYear,
              startDate: new Date(result.startDate),
              endDate: new Date(result.endDate),
              status: 'ASSIGNED',
              assignedById: finalizedById,
            },
            select: { id: true },
          });
          placementIds.push(placement.id);
        }

        const finalizedAt = new Date();
        const updated = await transaction.placementRun.updateMany({
          where: {
            id: runId,
            status: 'COMPLETED',
            reviewStatus: 'APPROVED',
            finalizedAt: null,
          },
          data: {
            status: 'FINALIZED',
            finalizedById,
            finalizedAt,
            finalizedResults: { placementIds },
          },
        });
        if (updated.count !== 1) {
          throw new AppError(
            'The placement run changed before it could be finalized.',
            409,
            'CONFLICT'
          );
        }

        const finalizedRun = await transaction.placementRun.findUnique({
          where: { id: runId },
          include: placementRunInclude,
        });
        if (!finalizedRun) {
          throw new AppError('Placement run not found.', 404, 'NOT_FOUND');
        }
        return mapPlacementRun(finalizedRun);
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
  } catch (error) {
    if (isConcurrencyConflict(error)) {
      throw new AppError(
        'The placement run conflicts with a concurrent update. Reload and retry.',
        409,
        'CONFLICT'
      );
    }
    throw error;
  }
}
