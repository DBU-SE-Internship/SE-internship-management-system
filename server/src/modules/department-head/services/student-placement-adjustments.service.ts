import { Prisma } from '@prisma/client';
import { prisma } from '../../../config/prisma';
import { PORTAL_TYPES, ROLES } from '../../../shared/constants/roles';
import { AppError } from '../../../shared/utils/AppError';
import type {
  StudentPlacementCapacityOptionDTO,
  StudentPlacementMutationDTO,
} from '../types/department-head.types';
import { addCalendarMonths } from './placement-runs.service';

type PlacementTransaction = Prisma.TransactionClient;

const allocatedPlacementStatuses = ['ASSIGNED', 'ACTIVE'] as const;

const placementAdjustmentInclude = {
  company: { select: { id: true, name: true } },
  capacity: {
    select: {
      id: true,
      academicYear: true,
      totalSlots: true,
      status: true,
      company: { select: { partnershipStatus: true } },
    },
  },
  application: {
    select: {
      capacity: { select: { id: true } },
    },
  },
} satisfies Prisma.PlacementInclude;

type PlacementAdjustmentRecord = Prisma.PlacementGetPayload<{
  include: typeof placementAdjustmentInclude;
}>;

export function getManualPlacementDates(
  previousPlacement: Pick<PlacementAdjustmentRecord, 'startDate' | 'endDate'> | null,
  assignedAt: Date
): { startDate: Date; endDate: Date } {
  return previousPlacement
    ? {
        startDate: previousPlacement.startDate,
        endDate: previousPlacement.endDate,
      }
    : {
        startDate: assignedAt,
        endDate: addCalendarMonths(assignedAt, 4),
      };
}

async function findStudentUserId(
  transaction: PlacementTransaction,
  studentId: string
): Promise<string> {
  const student = await transaction.studentProfile.findFirst({
    where: {
      studentId,
      user: {
        is: { role: ROLES.STUDENT, portalType: PORTAL_TYPES.INSIDER },
      },
    },
    select: { userId: true },
  });
  if (!student) {
    throw new AppError('Student profile not found.', 404, 'NOT_FOUND');
  }
  return student.userId;
}

async function lockStudent(
  transaction: PlacementTransaction,
  userId: string
): Promise<void> {
  const rows = await transaction.$queryRaw<Array<{ id: string }>>`
    SELECT "id" FROM "users" WHERE "id" = ${userId} FOR UPDATE
  `;
  if (rows.length !== 1) {
    throw new AppError('Student account not found.', 404, 'NOT_FOUND');
  }
}

async function lockCapacities(
  transaction: PlacementTransaction,
  capacityIds: string[]
): Promise<void> {
  const ids = [...new Set(capacityIds)].sort();
  if (ids.length === 0) return;
  const rows = await transaction.$queryRaw<Array<{ id: string }>>(
    Prisma.sql`
      SELECT "id"
      FROM "company_capacities"
      WHERE "id" IN (${Prisma.join(ids)})
      ORDER BY "id"
      FOR UPDATE
    `
  );
  if (rows.length !== ids.length) {
    throw new AppError(
      'An internship capacity is no longer available.',
      409,
      'CONFLICT'
    );
  }
}

function isAllocatedPlacement(
  placement: PlacementAdjustmentRecord
): boolean {
  return (
    placement.status === 'ASSIGNED' ||
    placement.status === 'ACTIVE'
  );
}

function getPlacementCapacityId(
  placement: PlacementAdjustmentRecord
): string | null {
  return (
    placement.capacityId ??
    placement.application?.capacity.id ??
    placement.capacity?.id ??
    null
  );
}

async function findStudentPlacement(
  transaction: PlacementTransaction,
  userId: string
): Promise<PlacementAdjustmentRecord | null> {
  const activePlacements = await transaction.placement.findMany({
    where: {
      studentId: userId,
      status: { in: [...allocatedPlacementStatuses] },
    },
    include: placementAdjustmentInclude,
    orderBy: [{ updatedAt: 'desc' }],
    take: 2,
  });
  if (activePlacements.length > 1) {
    throw new AppError(
      'This student has multiple active placements. Resolve the duplicate assignments before making a manual adjustment.',
      409,
      'CONFLICT'
    );
  }
  if (activePlacements[0]) return activePlacements[0];

  const previousPlacement = await transaction.placement.findFirst({
    where: { studentId: userId, status: 'TERMINATED' },
    include: placementAdjustmentInclude,
    orderBy: [{ updatedAt: 'desc' }],
  });
  return previousPlacement;
}

async function countAllocatedPlacements(
  transaction: PlacementTransaction,
  capacityId: string
): Promise<number> {
  return transaction.placement.count({
    where: {
      capacityId,
      status: { in: [...allocatedPlacementStatuses] },
    },
  });
}

async function refreshRemainingCapacity(
  transaction: PlacementTransaction,
  capacityId: string
): Promise<void> {
  const capacity = await transaction.companyCapacity.findUnique({
    where: { id: capacityId },
    select: { totalSlots: true },
  });
  if (!capacity) {
    throw new AppError(
      'The assigned internship capacity could not be found.',
      409,
      'CONFLICT'
    );
  }
  const assignedStudents = await countAllocatedPlacements(
    transaction,
    capacityId
  );
  await transaction.companyCapacity.update({
    where: { id: capacityId },
    data: {
      remainingSlots: Math.max(0, capacity.totalSlots - assignedStudents),
    },
  });
}

async function reconcileUnassignedLegacyPlacement(
  transaction: PlacementTransaction,
  placement: PlacementAdjustmentRecord
): Promise<string> {
  const capacityId = getPlacementCapacityId(placement);
  if (!capacityId) {
    throw new AppError(
      'This placement is not linked to an internship capacity and cannot be adjusted safely.',
      409,
      'CONFLICT'
    );
  }
  if (!placement.capacityId) {
    await transaction.placement.update({
      where: { id: placement.id },
      data: { capacityId },
    });
  }
  return capacityId;
}

export async function listStudentPlacementOptions(
  studentId: string
): Promise<StudentPlacementCapacityOptionDTO[]> {
  return prisma.$transaction(async (transaction) => {
    const userId = await findStudentUserId(transaction, studentId);
    const placement = await findStudentPlacement(transaction, userId);
    const currentCapacityId = placement
      ? getPlacementCapacityId(placement)
      : null;
    if (placement && !currentCapacityId) {
      throw new AppError(
        'This placement is not linked to an internship capacity and cannot be adjusted safely.',
        409,
        'CONFLICT'
      );
    }

    const capacities = await transaction.companyCapacity.findMany({
      where: {
        status: 'APPROVED',
        company: { is: { partnershipStatus: 'ACTIVE' } },
        ...(placement ? { academicYear: placement.academicYear } : {}),
        ...(placement &&
        currentCapacityId &&
        isAllocatedPlacement(placement)
          ? { id: { not: currentCapacityId } }
          : {}),
      },
      select: {
        id: true,
        companyId: true,
        title: true,
        academicYear: true,
        totalSlots: true,
        company: { select: { name: true } },
      },
      orderBy: [{ company: { name: 'asc' } }, { title: 'asc' }],
    });
    if (capacities.length === 0) return [];

    const assignedCounts = await transaction.placement.groupBy({
      by: ['capacityId'],
      where: {
        capacityId: { in: capacities.map((capacity) => capacity.id) },
        status: { in: [...allocatedPlacementStatuses] },
      },
      _count: { _all: true },
    });
    const assignedCountByCapacityId = new Map(
      assignedCounts.map((count) => [count.capacityId, count._count._all])
    );

    return capacities.flatMap((capacity) => {
      const currentlyAssignedStudents =
        assignedCountByCapacityId.get(capacity.id) ?? 0;
      const remainingCapacity = Math.max(
        0,
        capacity.totalSlots - currentlyAssignedStudents
      );
      return remainingCapacity > 0
        ? [
            {
              capacityId: capacity.id,
              companyId: capacity.companyId,
              companyName: capacity.company.name,
              title: capacity.title,
              academicYear: capacity.academicYear,
              totalCapacity: capacity.totalSlots,
              currentlyAssignedStudents,
              remainingCapacity,
            },
          ]
        : [];
    });
  });
}

export async function assignStudentPlacement(
  studentId: string,
  capacityId: string,
  assignedById: string
): Promise<StudentPlacementMutationDTO> {
  try {
    return await prisma.$transaction(
      async (transaction) => {
        const userId = await findStudentUserId(transaction, studentId);
        await lockStudent(transaction, userId);
        const previousPlacement = await findStudentPlacement(
          transaction,
          userId
        );
        const previousCapacityId = previousPlacement
          ? getPlacementCapacityId(previousPlacement)
          : null;
        if (previousPlacement && !previousCapacityId) {
          throw new AppError(
            'This placement is not linked to an internship capacity and cannot be adjusted safely.',
            409,
            'CONFLICT'
          );
        }
        if (
          previousPlacement &&
          isAllocatedPlacement(previousPlacement) &&
          previousCapacityId === capacityId
        ) {
          throw new AppError(
            'The student is already assigned to this internship.',
            409,
            'CONFLICT'
          );
        }

        await lockCapacities(
          transaction,
          previousCapacityId
            ? [previousCapacityId, capacityId]
            : [capacityId]
        );
        const targetCapacity = await transaction.companyCapacity.findUnique({
          where: { id: capacityId },
          include: { company: { select: { name: true, partnershipStatus: true } } },
        });
        if (!targetCapacity) {
          throw new AppError('Internship capacity not found.', 404, 'NOT_FOUND');
        }
        if (
          targetCapacity.status !== 'APPROVED' ||
          targetCapacity.company.partnershipStatus !== 'ACTIVE' ||
          (previousPlacement &&
            targetCapacity.academicYear !== previousPlacement.academicYear)
        ) {
          throw new AppError(
            'The selected internship is not approved and available for this placement year.',
            409,
            'CONFLICT'
          );
        }

        const currentlyAssigned = await countAllocatedPlacements(
          transaction,
          capacityId
        );
        if (currentlyAssigned >= targetCapacity.totalSlots) {
          throw new AppError(
            'The selected internship has no remaining capacity.',
            409,
            'CONFLICT'
          );
        }

        if (
          previousPlacement &&
          isAllocatedPlacement(previousPlacement)
        ) {
          if (!previousCapacityId) {
            throw new AppError(
              'This placement is not linked to an internship capacity and cannot be adjusted safely.',
              409,
              'CONFLICT'
            );
          }
          const ended = await transaction.placement.updateMany({
            where: {
              id: previousPlacement.id,
              status: { in: [...allocatedPlacementStatuses] },
            },
            data: { status: 'TERMINATED' },
          });
          if (ended.count !== 1) {
            throw new AppError(
              'The student placement changed before the adjustment was saved. Reload and retry.',
              409,
              'CONFLICT'
            );
          }
          await refreshRemainingCapacity(transaction, previousCapacityId);
        } else if (previousPlacement && !previousPlacement.capacityId) {
          await reconcileUnassignedLegacyPlacement(
            transaction,
            previousPlacement
          );
        }

        const assignedAfterChange = await countAllocatedPlacements(
          transaction,
          capacityId
        );
        if (assignedAfterChange >= targetCapacity.totalSlots) {
          throw new AppError(
            'The selected internship has no remaining capacity.',
            409,
            'CONFLICT'
          );
        }
        await transaction.companyCapacity.update({
          where: { id: capacityId },
          data: {
            remainingSlots: targetCapacity.totalSlots - assignedAfterChange - 1,
          },
        });

        const assignedAt = new Date();
        const dates = getManualPlacementDates(previousPlacement, assignedAt);
        const placement = await transaction.placement.create({
          data: {
            studentId: userId,
            companyId: targetCapacity.companyId,
            capacityId,
            mentorId: previousPlacement?.mentorId ?? null,
            supervisorId: null,
            academicYear: targetCapacity.academicYear,
            startDate: dates.startDate,
            endDate: dates.endDate,
            status: 'ASSIGNED',
            assignedById,
          },
          select: { id: true, status: true },
        });
        return { placementId: placement.id, status: placement.status };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2034'
    ) {
      throw new AppError(
        'The placement or internship capacity changed concurrently. Reload and retry.',
        409,
        'CONFLICT'
      );
    }
    throw error;
  }
}

export async function unassignStudentPlacement(
  studentId: string
): Promise<StudentPlacementMutationDTO> {
  try {
    return await prisma.$transaction(
      async (transaction) => {
        const userId = await findStudentUserId(transaction, studentId);
        await lockStudent(transaction, userId);
        const placement = await findStudentPlacement(transaction, userId);
        if (!placement || !isAllocatedPlacement(placement)) {
          throw new AppError(
            'The student does not have an active internship placement.',
            409,
            'CONFLICT'
          );
        }
        const capacityId = getPlacementCapacityId(placement);
        if (!capacityId) {
          throw new AppError(
            'This placement is not linked to an internship capacity and cannot be unassigned safely.',
            409,
            'CONFLICT'
          );
        }
        await lockCapacities(transaction, [capacityId]);

        const ended = await transaction.placement.updateMany({
          where: {
            id: placement.id,
            status: { in: [...allocatedPlacementStatuses] },
          },
          data: { status: 'TERMINATED' },
        });
        if (ended.count !== 1) {
          throw new AppError(
            'The student placement changed before it could be unassigned. Reload and retry.',
            409,
            'CONFLICT'
          );
        }

        await refreshRemainingCapacity(transaction, capacityId);
        return { placementId: placement.id, status: 'UNALLOCATED' };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2034'
    ) {
      throw new AppError(
        'The placement or internship capacity changed concurrently. Reload and retry.',
        409,
        'CONFLICT'
      );
    }
    throw error;
  }
}
