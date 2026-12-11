import { Prisma } from '@prisma/client';
import { prisma } from '../../../config/prisma';
import { AppError } from '../../../shared/utils/AppError';
import { GLOBAL_APPLICATION_CYCLE_SETTING_ID } from '../../../shared/utils/internship-application-cycle';
import { publishNotification } from '../../../shared/utils/notifications';
import type {
  PaginatedResult,
  PlacementRunDTO,
  PlacementRunSummaryDTO,
  PlacementRunStudentSummaryDTO,
} from '../types/placement-management.types';
import type {
  CreatePlacementRunDTO,
  PlacementRunListQueryDTO,
  ReviewPlacementRunDTO,
  UpdatePlacementRunStatusDTO,
} from '../validations/placement-management.validation';
import { loadPlacementMatchingInput, assertPlacementApplicationPersistenceEnabled } from './placement-matching-data.service';
import { generatePlacementMatching } from './placement-matching.engine';
import {
  placementMatchingStoredResultSchema,
  type PlacementMatchingStoredApplication,
  type PlacementMatchingStoredResult,
} from './placement-matching.validation';
import {
  canDeletePlacementRun,
  canReviewPlacementRun,
  canUpdatePlacementRunStatus,
} from './placement-run-lifecycle';
import {
  buildPlacementRunReversalPlan,
  applicationIdForFinalizedPlacement,
  parseFinalizedResults,
  type ReversalApplicationLink,
  type ReversalPlacementRecord,
} from './placement-run-reversal';

type TxClient = Prisma.TransactionClient;
type PlacementRunClient = Prisma.TransactionClient | typeof prisma;

async function assertApplicationCycleClosed(
  client: PlacementRunClient
): Promise<void> {
  const setting = await client.internshipApplicationCycleSetting.findUnique({
    where: { id: GLOBAL_APPLICATION_CYCLE_SETTING_ID },
    select: { isOpen: true, eligibleBatches: true },
  });
  if (setting?.isOpen) {
    throw new AppError(
      'Close the internship application cycle before starting placement.',
      409,
      'CONFLICT'
    );
  }
  if (!setting || setting.eligibleBatches.length === 0) {
    throw new AppError(
      'Select and save at least one eligible student batch before starting placement.',
      409,
      'CONFLICT'
    );
  }
}

const placementRunInclude = {
  createdBy: { select: { id: true, name: true } },
  reviewedBy: { select: { id: true, name: true } },
  finalizedBy: { select: { id: true, name: true } },
} satisfies Prisma.PlacementRunInclude;

const placementRunSummarySelect = {
  id: true,
  academicYear: true,
  status: true,
  createdBy: { select: { id: true, name: true } },
  reviewStatus: true,
  reviewedBy: { select: { id: true, name: true } },
  reviewedAt: true,
  reviewNote: true,
  provisionalResults: true,
  finalizedBy: { select: { id: true, name: true } },
  createdAt: true,
  completedAt: true,
  finalizedAt: true,
  updatedAt: true,
} satisfies Prisma.PlacementRunSelect;

type PlacementRunRecord = Prisma.PlacementRunGetPayload<{
  include: typeof placementRunInclude;
}>;

type PlacementRunSummaryRecord = Prisma.PlacementRunGetPayload<{
  select: typeof placementRunSummarySelect;
}>;

type CurrentMatchingApplication =
  Awaited<ReturnType<typeof loadPlacementMatchingInput>>['applications'][number];
type CurrentMatchingOpportunity =
  Awaited<ReturnType<typeof loadPlacementMatchingInput>>['opportunities'][number];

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

function mapPlacementRunSummary(
  run: PlacementRunSummaryRecord
): PlacementRunSummaryDTO {
  return {
    id: run.id,
    academicYear: run.academicYear,
    status: run.status,
    createdBy: run.createdBy,
    reviewStatus: run.reviewStatus,
    reviewedBy: run.reviewedBy,
    reviewedAt: run.reviewedAt?.toISOString() ?? null,
    reviewNote: run.reviewNote,
    finalizedBy: run.finalizedBy,
    createdAt: run.createdAt.toISOString(),
    completedAt: run.completedAt?.toISOString() ?? null,
    finalizedAt: run.finalizedAt?.toISOString() ?? null,
    updatedAt: run.updatedAt.toISOString(),
    studentSummary: summarizePlacementRunStudents(run.provisionalResults),
  };
}

function summarizePlacementRunStudents(
  provisionalResults: Prisma.JsonValue | null
): PlacementRunStudentSummaryDTO | null {
  const parsed = placementMatchingStoredResultSchema.safeParse(
    provisionalResults
  );
  if (!parsed.success) return null;

  const allocatedStudentIds = new Set<string>();
  const manualReviewStudentIds = new Set<string>();
  const processedStudentIds = new Set<string>();
  for (const application of parsed.data.applications) {
    const studentId = application.student.userId;
    processedStudentIds.add(studentId);
    if (
      application.eligibility.status === 'ELIGIBLE' &&
      application.allocation.status === 'ALLOCATED' &&
      application.allocation.selected
    ) {
      allocatedStudentIds.add(studentId);
    } else if (
      application.eligibility.status === 'MANUAL_REVIEW' ||
      application.allocation.status === 'MANUAL_REVIEW'
    ) {
      manualReviewStudentIds.add(studentId);
    }
  }
  for (const studentId of allocatedStudentIds) {
    manualReviewStudentIds.delete(studentId);
  }

  return {
    totalStudentsProcessed: processedStudentIds.size,
    allocatedStudents: allocatedStudentIds.size,
    manualReviewStudents: manualReviewStudentIds.size,
    unallocatedStudents: Math.max(
      0,
      processedStudentIds.size -
        allocatedStudentIds.size -
        manualReviewStudentIds.size
    ),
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

function toInputJson(value: unknown): Prisma.InputJsonValue | null {
  if (value === null) return null;
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item: unknown) => toInputJson(item));
  }
  if (typeof value === 'object') {
    return toInputJsonObject(value);
  }
  throw new Error('Placement run result contains a non-JSON value.');
}

function toInputJsonObject(value: object): Prisma.InputJsonObject {
  const result: { [key: string]: Prisma.InputJsonValue | null } = {};
  for (const [key, nestedValue] of Object.entries(value)) {
    result[key] = toInputJson(nestedValue);
  }
  return result;
}

function parseMatchingResult(
  value: Prisma.JsonValue | null
): PlacementMatchingStoredResult {
  if (value === null) {
    throw new AppError(
      'The placement run has no generated matching results.',
      409,
      'CONFLICT'
    );
  }
  const parsed = placementMatchingStoredResultSchema.safeParse(value);
  if (!parsed.success) {
    throw new AppError(
      'The stored placement matching results are invalid.',
      500,
      'INTERNAL_SERVER_ERROR'
    );
  }
  return parsed.data;
}

function getAllocatedApplications(
  result: PlacementMatchingStoredResult
): PlacementMatchingStoredApplication[] {
  return result.applications.filter(
    (application) =>
      application.eligibility.status === 'ELIGIBLE' &&
      application.allocation.status === 'ALLOCATED' &&
      application.allocation.selected
  );
}

function hasCurrentSourceSnapshot(
  stored: PlacementMatchingStoredApplication,
  current: CurrentMatchingApplication,
  opportunity: CurrentMatchingOpportunity
): boolean {
  return (
    (stored.candidateId ?? stored.applicationId) === current.candidateId &&
    stored.applicationId === current.applicationId &&
    stored.student.userId === current.student.userId &&
    stored.student.role === current.student.role &&
    stored.student.portalType === current.student.portalType &&
    stored.student.accountStatus === current.student.accountStatus &&
    stored.student.profileAvailable === current.student.profileAvailable &&
    stored.student.gender === current.student.gender &&
    stored.student.enrollmentStatus === current.student.enrollmentStatus &&
    stored.student.cgpa === current.student.cgpa &&
    stored.student.profileUpdatedAt === current.student.profileUpdatedAt &&
    stored.applicationStatus === current.status &&
    stored.preferenceRank === current.preferenceRank &&
    stored.preferredPosition === current.preferredPosition &&
    stored.preferredLocation === current.preferredLocation &&
    stored.skills.length === current.skills.length &&
    stored.skills.every((skill, index) => skill === current.skills[index]) &&
    stored.opportunity !== null &&
    stored.opportunity.capacityId === opportunity.capacityId &&
    stored.opportunity.companyId === opportunity.companyId &&
    stored.sourceSnapshot.applicationUpdatedAt ===
      (current.applicationId === null ? null : current.updatedAt) &&
    stored.sourceSnapshot.studentUserUpdatedAt ===
      current.student.userUpdatedAt &&
    stored.sourceSnapshot.studentProfileUpdatedAt ===
      current.student.profileUpdatedAt &&
    stored.sourceSnapshot.capacityUpdatedAt ===
      opportunity.capacityUpdatedAt &&
    stored.sourceSnapshot.companyUpdatedAt === opportunity.companyUpdatedAt
  );
}

function groupByCapacity(
  applications: PlacementMatchingStoredApplication[]
): Map<string, PlacementMatchingStoredApplication[]> {
  const grouped = new Map<string, PlacementMatchingStoredApplication[]>();
  for (const application of applications) {
    const capacityId = application.opportunity?.capacityId;
    if (!capacityId) {
      throw new AppError(
        'An allocated result has no linked internship opportunity.',
        500,
        'INTERNAL_SERVER_ERROR'
      );
    }
    const records = grouped.get(capacityId) ?? [];
    records.push(application);
    grouped.set(capacityId, records);
  }
  return grouped;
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

export function addCalendarMonths(date: Date, months: number): Date {
  const result = new Date(date);
  const originalDay = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const lastDayOfMonth = new Date(
    Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)
  ).getUTCDate();
  result.setUTCDate(Math.min(originalDay, lastDayOfMonth));
  return result;
}

function isConcurrencyConflict(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    (error.code === 'P2002' || error.code === 'P2034')
  );
}

export async function listPlacementRuns(
  query: PlacementRunListQueryDTO
): Promise<PaginatedResult<PlacementRunSummaryDTO>> {
  const where: Prisma.PlacementRunWhereInput = {
    ...(query.academicYear ? { academicYear: query.academicYear } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.reviewStatus ? { reviewStatus: query.reviewStatus } : {}),
  };
  const [records, totalItems] = await prisma.$transaction([
    prisma.placementRun.findMany({
      where,
      select: placementRunSummarySelect,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.placementRun.count({ where }),
  ]);
  return {
    items: records.map(mapPlacementRunSummary),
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

export async function deletePlacementRun(runId: string): Promise<{ id: string }> {
  const deleted = await prisma.placementRun.deleteMany({
    where: {
      id: runId,
      status: { not: 'FINALIZED' },
    },
  });
  if (deleted.count === 1) {
    return { id: runId };
  }

  const run = await prisma.placementRun.findUnique({
    where: { id: runId },
    select: { status: true },
  });
  if (!run) {
    throw new AppError('Placement run not found.', 404, 'NOT_FOUND');
  }
  if (!canDeletePlacementRun(run.status)) {
    throw new AppError(
      'Finalized placement runs cannot be deleted. Reverse finalization first.',
      409,
      'CONFLICT'
    );
  }
  throw new AppError(
    'The placement run changed before it could be deleted. Reload and retry.',
    409,
    'CONFLICT'
  );
}

export async function reverseFinalizedPlacementRun(
  runId: string,
  reversedById: string
): Promise<PlacementRunDTO> {
  try {
    return await prisma.$transaction(
      async (transaction) => {
        const run = await transaction.placementRun.findUnique({
          where: { id: runId },
        });
        if (!run) {
          throw new AppError('Placement run not found.', 404, 'NOT_FOUND');
        }
        if (
          run.status !== 'FINALIZED' ||
          run.reviewStatus !== 'APPROVED' ||
          !run.finalizedAt ||
          !run.finalizedById
        ) {
          throw new AppError(
            'Only a finalized, approved placement run can be reversed.',
            409,
            'CONFLICT'
          );
        }

        const finalizedResults = parseFinalizedResults(run.finalizedResults);
        const placementIds = finalizedResults.placements.map(
          (placement) => placement.placementId
        );
        if (placementIds.length > 0) {
          const lockedPlacements = await transaction.$queryRaw<
            Array<{ id: string }>
          >(
            Prisma.sql`
              SELECT "id"
              FROM "placements"
              WHERE "id" IN (${Prisma.join(placementIds)})
              ORDER BY "id"
              FOR UPDATE
            `
          );
          if (lockedPlacements.length !== placementIds.length) {
            throw new AppError(
              'One or more placements created by this run are missing; the run cannot be reversed safely.',
              409,
              'CONFLICT'
            );
          }
        }

        const placementRecords: ReversalPlacementRecord[] =
          await transaction.placement.findMany({
            where: { id: { in: placementIds } },
            select: {
              id: true,
              studentId: true,
              companyId: true,
              capacityId: true,
              applicationId: true,
              academicYear: true,
              startDate: true,
              endDate: true,
              status: true,
              assignedById: true,
            },
          });
        const applicationIds = finalizedResults.placements
          .map((placement) => placement.applicationId)
          .filter((applicationId): applicationId is string =>
            Boolean(applicationId)
          );
        const applicationLinks: ReversalApplicationLink[] =
          applicationIds.length > 0
            ? await transaction.placement.findMany({
                where: { applicationId: { in: applicationIds } },
                  select: { id: true, studentId: true, applicationId: true },
              })
            : [];
        const plan = buildPlacementRunReversalPlan(
          run,
          finalizedResults,
          placementRecords,
          applicationLinks
        );

        const capacityIds = [...plan.capacitySlotsToRestore.keys()].sort();
        if (capacityIds.length > 0) {
          const lockedCapacities = await transaction.$queryRaw<
            Array<{ id: string }>
          >(
            Prisma.sql`
              SELECT "id"
              FROM "company_capacities"
              WHERE "id" IN (${Prisma.join(capacityIds)})
              ORDER BY "id"
              FOR UPDATE
            `
          );
          if (lockedCapacities.length !== capacityIds.length) {
            throw new AppError(
              'An internship capacity for this run is missing; the run cannot be reversed safely.',
              409,
              'CONFLICT'
            );
          }
        }

        const capacities = await transaction.companyCapacity.findMany({
          where: { id: { in: capacityIds } },
          select: { id: true, totalSlots: true, remainingSlots: true },
        });
        const capacityById = new Map(
          capacities.map((capacity) => [capacity.id, capacity])
        );
        for (const [capacityId, slotsToRestore] of plan.capacitySlotsToRestore) {
          const capacity = capacityById.get(capacityId);
          if (
            !capacity ||
            capacity.remainingSlots < 0 ||
            capacity.remainingSlots + slotsToRestore > capacity.totalSlots
          ) {
            throw new AppError(
              'Internship capacity no longer has room to restore this run safely.',
              409,
              'CONFLICT'
            );
          }
        }

        if (plan.placementIdsToTerminate.length > 0) {
          const terminated = await transaction.placement.updateMany({
            where: {
              id: { in: plan.placementIdsToTerminate },
              status: { in: ['ASSIGNED', 'ACTIVE'] },
            },
            data: { status: 'TERMINATED' },
          });
          if (terminated.count !== plan.placementIdsToTerminate.length) {
            throw new AppError(
              'A placement changed while finalization was being reversed. Reload and retry.',
              409,
              'CONFLICT'
            );
          }
        }

        for (const [capacityId, slotsToRestore] of plan.capacitySlotsToRestore) {
          const capacity = capacityById.get(capacityId);
          if (!capacity) {
            throw new AppError(
              'An internship capacity for this run is missing; the run cannot be reversed safely.',
              409,
              'CONFLICT'
            );
          }
          const restored = await transaction.companyCapacity.updateMany({
            where: {
              id: capacityId,
              remainingSlots: {
                lte: capacity.totalSlots - slotsToRestore,
              },
            },
            data: { remainingSlots: { increment: slotsToRestore } },
          });
          if (restored.count !== 1) {
            throw new AppError(
              'Internship capacity changed while finalization was being reversed. Reload and retry.',
              409,
              'CONFLICT'
            );
          }
        }

        const reversedAt = new Date();
        const reversalNote = `Finalization reversed at ${reversedAt.toISOString()}.`;
        const reviewNote = run.reviewNote
          ? `${run.reviewNote}\n\n${reversalNote}`
          : reversalNote;
        const updated = await transaction.placementRun.updateMany({
          where: {
            id: runId,
            status: 'FINALIZED',
            reviewStatus: 'APPROVED',
            finalizedAt: run.finalizedAt,
          },
          data: {
            status: 'COMPLETED',
            reviewStatus: 'REJECTED',
            reviewedById: reversedById,
            reviewedAt: reversedAt,
            reviewNote,
          },
        });
        if (updated.count !== 1) {
          throw new AppError(
            'The placement run changed while finalization was being reversed. Reload and retry.',
            409,
            'CONFLICT'
          );
        }

        const reversedRun = await transaction.placementRun.findUnique({
          where: { id: runId },
          include: placementRunInclude,
        });
        if (!reversedRun) {
          throw new AppError('Placement run not found.', 404, 'NOT_FOUND');
        }
        return mapPlacementRun(reversedRun);
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
  } catch (error) {
    if (isConcurrencyConflict(error)) {
      throw new AppError(
        'The placement run or its capacities changed concurrently. Reload and retry.',
        409,
        'CONFLICT'
      );
    }
    throw error;
  }
}

export async function createPlacementRun(
  dto: CreatePlacementRunDTO,
  createdById: string
): Promise<PlacementRunDTO> {
  try {
    const run = await prisma.$transaction(
      async (transaction) => {
        await assertApplicationCycleClosed(transaction);
        const applicationYear = await transaction.companyCapacity.findFirst({
          where: { academicYear: dto.academicYear },
          select: { id: true },
        });
        if (!applicationYear) {
          throw new AppError(
            'The selected application year is not present in internship opportunity records.',
            400,
            'VALIDATION_ERROR'
          );
        }
        const conflictingRun = await transaction.placementRun.findFirst({
          where: {
            academicYear: dto.academicYear,
            status: { in: ['PENDING', 'RUNNING', 'COMPLETED'] },
            reviewStatus: 'PENDING',
          },
          select: { id: true },
        });
        if (conflictingRun) {
          throw new AppError(
            'An active or awaiting-review placement run already exists for this academic year.',
            409,
            'CONFLICT'
          );
        }
        return transaction.placementRun.create({
          data: {
            academicYear: dto.academicYear,
            createdById,
          },
          include: placementRunInclude,
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
    return mapPlacementRun(run);
  } catch (error) {
    if (isConcurrencyConflict(error)) {
      throw new AppError(
        'Another placement run was created for this academic year. Reload and retry.',
        409,
        'CONFLICT'
      );
    }
    throw error;
  }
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
    where: { id: runId, status: current.status, reviewStatus: 'PENDING' },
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

export async function generatePlacementRun(
  runId: string
): Promise<PlacementRunDTO> {
  assertPlacementApplicationPersistenceEnabled();
  const current = await prisma.placementRun.findUnique({ where: { id: runId } });
  if (!current) {
    throw new AppError('Placement run not found.', 404, 'NOT_FOUND');
  }
  if (
    (current.status !== 'PENDING' && current.status !== 'FAILED') ||
    current.reviewStatus !== 'PENDING'
  ) {
    throw new AppError(
      'Only pending or failed, unreviewed placement runs can generate matching results.',
      409,
      'CONFLICT'
    );
  }

  const started = await prisma.$transaction(
    async (transaction) => {
      await assertApplicationCycleClosed(transaction);
      return transaction.placementRun.updateMany({
        where: {
          id: runId,
          status: current.status,
          reviewStatus: 'PENDING',
        },
        data: { status: 'RUNNING' },
      });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
  );
  if (started.count !== 1) {
    throw new AppError(
      'The placement run changed before matching could start.',
      409,
      'CONFLICT'
    );
  }

  try {
    const matchingInput = await prisma.$transaction(
      (transaction) => loadPlacementMatchingInput(runId, transaction),
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead }
    );
    const matchingResult = generatePlacementMatching(matchingInput);
    const completedAt = new Date();
    const updated = await prisma.placementRun.updateMany({
      where: {
        id: runId,
        status: 'RUNNING',
        reviewStatus: 'PENDING',
      },
      data: {
        status: 'COMPLETED',
        provisionalResults: toInputJsonObject(matchingResult),
        completedAt,
      },
    });
    if (updated.count !== 1) {
      throw new AppError(
        'The placement run changed before matching results could be saved.',
        409,
        'CONFLICT'
      );
    }
    return getPlacementRun(runId);
  } catch (error) {
    await prisma.placementRun.updateMany({
      where: { id: runId, status: 'RUNNING', reviewStatus: 'PENDING' },
      data: { status: 'FAILED' },
    });
    throw error;
  }
}

async function approveAndAllocatePlacementRun(
  runId: string,
  approvedById: string,
  reviewNote?: string
): Promise<PlacementRunDTO> {
  assertPlacementApplicationPersistenceEnabled();
  const createdPlacementIds: string[] = [];
  let finalizedRunResult: PlacementRunDTO;
  try {
    const { finalizedRunDto, notificationTargets } = await prisma.$transaction(
      async (transaction) => {
        const run = await getRunOrThrow(transaction, runId);
        if (!canReviewPlacementRun(run.status, run.reviewStatus)) {
          throw new AppError(
            'Only completed, unreviewed placement runs can be approved.',
            409,
            'CONFLICT'
          );
        }

        const matchingResult = parseMatchingResult(run.provisionalResults);
        if (matchingResult.academicYear !== run.academicYear) {
          throw new AppError(
            'The stored matching results do not match the placement run academic year.',
            409,
            'CONFLICT'
          );
        }
        const allocatedApplications = getAllocatedApplications(matchingResult);
        const allocatedStudentIds = new Set(
          allocatedApplications.map((application) => application.student.userId)
        );
        if (allocatedStudentIds.size !== allocatedApplications.length) {
          throw new AppError(
            'The stored matching results allocate a student more than once.',
            500,
            'INTERNAL_SERVER_ERROR'
          );
        }
        const allocatedApplicationIds = allocatedApplications
          .map((application) => application.applicationId)
          .filter((applicationId): applicationId is string =>
            Boolean(applicationId)
          );
        const previouslyPlacedApplications =
          allocatedApplicationIds.length > 0
            ? await transaction.placement.findMany({
              where: {
                applicationId: { in: allocatedApplicationIds },
              },
              select: { applicationId: true },
            })
            : [];
        const applicationsWithPlacementHistory = new Set(
          previouslyPlacedApplications
            .map((placement) => placement.applicationId)
            .filter((applicationId): applicationId is string =>
              Boolean(applicationId)
            )
        );

        const currentInput = await loadPlacementMatchingInput(
          runId,
          transaction
        );
        const currentApplications = new Map(
          currentInput.applications.map((application) => [
            application.candidateId,
            application,
          ])
        );
        const currentOpportunities = new Map(
          currentInput.opportunities.map((opportunity) => [
            opportunity.capacityId,
            opportunity,
          ])
        );
        const groupedApplications = groupByCapacity(allocatedApplications);
        const approvedAt = new Date();

        for (const application of allocatedApplications) {
          const currentApplication = currentApplications.get(
            application.candidateId ?? application.applicationId ?? ''
          );
          const capacityId = application.opportunity?.capacityId;
          const opportunity = capacityId
            ? currentOpportunities.get(capacityId)
            : undefined;
          if (!currentApplication || !opportunity || !capacityId) {
            throw new AppError(
              'An allocated application or opportunity is no longer available.',
              409,
              'CONFLICT'
            );
          }
          if (
            !hasCurrentSourceSnapshot(
              application,
              currentApplication,
              opportunity
            )
          ) {
            throw new AppError(
              'Student, application, company, or opportunity data changed after matching. Generate a new run before approval.',
              409,
              'CONFLICT'
            );
          }
          if (
            currentApplication.applicationId === null
              ? currentApplication.status !== 'NOT_SUBMITTED'
              : currentApplication.status !== 'PENDING' &&
                currentApplication.status !== 'APPROVED'
          ) {
            throw new AppError(
              'An allocated application or non-applicant student is no longer eligible for approval.',
              409,
              'CONFLICT'
            );
          }
          if (
            currentInput.existingPlacementStudentIds.has(
              currentApplication.student.userId
            )
          ) {
            throw new AppError(
              'One or more students now have an active placement or a non-terminated placement in this academic year.',
              409,
              'CONFLICT'
            );
          }
          if (
            opportunity.status !== 'APPROVED' ||
            opportunity.companyStatus !== 'ACTIVE' ||
            Date.parse(opportunity.applicationDeadline) < approvedAt.getTime()
          ) {
            throw new AppError(
              'An allocated opportunity is no longer approved, active, or within its application deadline.',
              409,
              'CONFLICT'
            );
          }
        }

        for (const [capacityId, applications] of groupedApplications) {
          const opportunity = currentOpportunities.get(capacityId);
          if (!opportunity) {
            throw new AppError(
              'Internship opportunity not found.',
              404,
              'NOT_FOUND'
            );
          }
          if (applications.length > opportunity.remainingSlots) {
            throw new AppError(
              'An opportunity no longer has enough remaining total slots.',
              409,
              'CONFLICT'
            );
          }
          if (
            opportunity.maleCapacity !== null ||
            opportunity.femaleCapacity !== null
          ) {
            if (
              opportunity.maleCapacity === null ||
              opportunity.femaleCapacity === null ||
              opportunity.maleCapacity + opportunity.femaleCapacity !==
                opportunity.totalSlots
            ) {
              throw new AppError(
                'An opportunity has inconsistent gender-specific capacity.',
                409,
                'CONFLICT'
              );
            }
            const usage = opportunity.genderUsage;
            if (!usage.known) {
              throw new AppError(
                'Existing gender-specific capacity usage is uncertain; this opportunity requires manual reconciliation before approval.',
                409,
                'CONFLICT'
              );
            }
            const maleAllocations = applications.filter(
              (application) => application.student.gender === 'MALE'
            ).length;
            const femaleAllocations = applications.filter(
              (application) => application.student.gender === 'FEMALE'
            ).length;
            const unknownGenderAllocations =
              applications.length - maleAllocations - femaleAllocations;
            if (
              unknownGenderAllocations > 0 ||
              usage.maleUsed + maleAllocations > opportunity.maleCapacity ||
              usage.femaleUsed + femaleAllocations >
                opportunity.femaleCapacity
            ) {
              throw new AppError(
                'The final allocations exceed or cannot verify gender-specific capacity.',
                409,
                'CONFLICT'
              );
            }
          }
        }

        const mentorAssignments =
          allocatedStudentIds.size > 0
            ? await transaction.studentMentorAssignment.findMany({
                where: {
                  studentId: { in: [...allocatedStudentIds] },
                  status: 'ACTIVE',
                },
                select: {
                  studentId: true,
                  mentorId: true,
                  mentor: {
                    select: {
                      role: true,
                      portalType: true,
                      status: true,
                    },
                  },
                },
                orderBy: [{ assignedAt: 'desc' }, { id: 'asc' }],
              })
            : [];
        const mentorByStudentId = new Map<string, string>();
        for (const assignment of mentorAssignments) {
          if (mentorByStudentId.has(assignment.studentId)) {
            throw new AppError(
              'A student has multiple active academic mentor assignments; resolve them before approval.',
              409,
              'CONFLICT'
            );
          }
          if (
            assignment.mentor.role !== 'MENTOR' ||
            assignment.mentor.portalType !== 'INSIDER' ||
            assignment.mentor.status !== 'ACTIVE'
          ) {
            throw new AppError(
              'An active student mentor assignment points to an inactive or invalid mentor.',
              409,
              'CONFLICT'
            );
          }
          mentorByStudentId.set(assignment.studentId, assignment.mentorId);
        }

        for (const [capacityId, applications] of groupedApplications) {
          const capacityUpdate = await transaction.companyCapacity.updateMany({
            where: {
              id: capacityId,
              academicYear: run.academicYear,
              status: 'APPROVED',
              remainingSlots: { gte: applications.length },
            },
            data: { remainingSlots: { decrement: applications.length } },
          });
          if (capacityUpdate.count !== 1) {
            throw new AppError(
              'An opportunity no longer has enough remaining slots for this run.',
              409,
              'CONFLICT'
            );
          }
        }

        const placementEndDate = addCalendarMonths(approvedAt, 4);
        const placementIdByCandidateId = new Map<string, string>();
        const notificationTargets: Array<{
          studentId: string;
          placementId: string;
          companyName: string;
          academicYear: string;
        }> = [];
        for (const application of allocatedApplications) {
          const capacityId = application.opportunity?.capacityId;
          const opportunity = capacityId
            ? currentOpportunities.get(capacityId)
            : undefined;
          if (!opportunity || !capacityId) {
            throw new AppError(
              'An allocated opportunity is no longer available.',
              409,
              'CONFLICT'
            );
          }
          const placement = await transaction.placement.create({
            data: {
              studentId: application.student.userId,
              companyId: opportunity.companyId,
              capacityId,
              mentorId: mentorByStudentId.get(application.student.userId) ?? null,
              supervisorId: null,
              applicationId:
                application.applicationId === null
                  ? null
                  : applicationIdForFinalizedPlacement(
                      application.applicationId,
                      applicationsWithPlacementHistory
                    ),
              academicYear: run.academicYear,
              startDate: approvedAt,
              endDate: placementEndDate,
              status: 'ASSIGNED',
              assignedById: approvedById,
            },
            select: { id: true },
          });
          placementIdByCandidateId.set(
            application.candidateId ?? application.applicationId ?? '',
            placement.id
          );
          notificationTargets.push({
            studentId: application.student.userId,
            placementId: placement.id,
            companyName: opportunity.companyName,
            academicYear: run.academicYear,
          });
        }

        if (allocatedApplicationIds.length > 0) {
          await transaction.internshipApplication.updateMany({
            where: {
              id: { in: allocatedApplicationIds },
              status: 'PENDING',
            },
            data: {
              status: 'APPROVED',
              reviewedById: approvedById,
              reviewedAt: approvedAt,
              reviewNote: reviewNote ?? null,
            },
          });

          await transaction.internshipApplication.updateMany({
            where: {
              id: { notIn: allocatedApplicationIds },
              studentId: { in: [...allocatedStudentIds] },
              status: 'PENDING',
              capacity: {
                academicYear: run.academicYear,
              },
            },
            data: {
              status: 'REJECTED',
              reviewedById: approvedById,
              reviewedAt: approvedAt,
              reviewNote:
                reviewNote ??
                'Superseded by approved placement allocation for this academic year.',
            },
          });
        }

        const finalizedResults = toInputJsonObject({
          matchingResult,
          finalizedAt: approvedAt.toISOString(),
          placements: allocatedApplications.map((application) => {
            const candidateId =
              application.candidateId ?? application.applicationId ?? '';
            const placementId = placementIdByCandidateId.get(candidateId);
            if (!placementId) {
              throw new AppError(
                'Finalization data is incomplete for an allocated application.',
                500,
                'INTERNAL_SERVER_ERROR'
              );
            }
            return {
              candidateId,
              applicationId: application.applicationId,
              sourceKind:
                application.applicationId === null
                  ? 'NON_APPLICANT'
                  : 'APPLICATION',
              placementId,
              startDate: approvedAt.toISOString(),
              endDate: placementEndDate.toISOString(),
            };
          }),
        });
        const updated = await transaction.placementRun.updateMany({
          where: {
            id: runId,
            status: 'COMPLETED',
            reviewStatus: 'PENDING',
            finalizedAt: null,
          },
          data: {
            status: 'FINALIZED',
            reviewStatus: 'APPROVED',
            reviewedById: approvedById,
            reviewedAt: approvedAt,
            reviewNote: reviewNote ?? null,
            finalizedById: approvedById,
            finalizedAt: approvedAt,
            finalizedResults,
          },
        });
        if (updated.count !== 1) {
          throw new AppError(
            'The placement run changed before approval and allocation could be saved.',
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
        return {
          finalizedRunDto: mapPlacementRun(finalizedRun),
          notificationTargets,
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );

    if (notificationTargets.length > 0) {
      await Promise.allSettled(
        notificationTargets.map((target) =>
          publishNotification({
            recipientId: target.studentId,
            title: 'Official Placement Assigned',
            message: `You have been assigned to ${target.companyName} for ${target.academicYear}.`,
            type: 'PLACEMENT',
            entityType: 'PLACEMENT_ASSIGNED',
            entityId: target.placementId,
          })
        )
      );
    }

    return finalizedRunDto;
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

  // Trigger post-commit company placement history & assignment notifications (FR-04.4)
  await recordFinalizedCompanyPlacements(createdPlacementIds, finalizedById);

  return finalizedRunResult;
}

export async function reviewPlacementRun(
  runId: string,
  dto: ReviewPlacementRunDTO,
  reviewedById: string
): Promise<PlacementRunDTO> {
  if (dto.status === 'APPROVED') {
    return approveAndAllocatePlacementRun(runId, reviewedById, dto.note);
  }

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
  const matchingResult = parseMatchingResult(current.provisionalResults);
  if (matchingResult.academicYear !== current.academicYear) {
    throw new AppError(
      'The stored matching results do not match the placement run academic year.',
      409,
      'CONFLICT'
    );
  }

  const reviewedAt = new Date();
  const updated = await prisma.placementRun.updateMany({
    where: {
      id: runId,
      status: 'COMPLETED',
      reviewStatus: 'PENDING',
    },
    data: {
      reviewStatus: dto.status,
      reviewedById,
      reviewedAt,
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
