import { Prisma } from '@prisma/client';
import { prisma } from '../../../config/prisma';
import {
  PORTAL_TYPES,
  ROLES,
  USER_STATUSES,
} from '../../../shared/constants/roles';
import { AppError } from '../../../shared/utils/AppError';
import type {
  AvailableMentorDTO,
  AvailableMentorQueryDTO,
  AvailableMentorResultDTO,
  MentorAvailabilityDTO,
  MentorCapacityUpdateResultDTO,
  MentorManagementOverviewDTO,
  MentorWorkloadDTO,
  MentorWorkloadQueryDTO,
  MentorWorkloadResultDTO,
  UpdateMentorCapacityDTO,
} from '../types/department-head.types';

const mentorWorkloadSelect = {
  id: true,
  title: true,
  firstName: true,
  middleName: true,
  lastName: true,
  capacityEnabled: true,
  maximumStudents: true,
  user: {
    select: {
      id: true,
      name: true,
      identifier: true,
      status: true,
    },
  },
} satisfies Prisma.MentorProfileSelect;

type MentorWorkloadRecord = Prisma.MentorProfileGetPayload<{
  select: typeof mentorWorkloadSelect;
}>;

function toMentorWorkload(
  mentor: MentorWorkloadRecord,
  currentlyAssignedStudents: number
): MentorWorkloadDTO {
  return {
    mentorId: mentor.user.id,
    staffId: mentor.user.identifier,
    name: [mentor.firstName, mentor.middleName, mentor.lastName]
      .filter((name): name is string => Boolean(name))
      .join(' '),
    title: mentor.title,
    status: mentor.user.status,
    currentlyAssignedStudents,
    availability: toMentorAvailability(
      mentor.capacityEnabled,
      mentor.maximumStudents,
      currentlyAssignedStudents
    ),
  };
}

export function toMentorAvailability(
  capacityEnabled: boolean,
  maximumStudents: number | null,
  currentlyAssignedStudents: number
): MentorAvailabilityDTO {
  if (!capacityEnabled) {
    return {
      capacityEnabled: false,
      maximumStudents,
      status: 'NO_LIMIT',
      canAcceptAdditionalStudents: true,
    };
  }

  if (maximumStudents === null) {
    throw new AppError(
      'Mentor capacity is enabled without a maximum student count.',
      500,
      'INTERNAL_SERVER_ERROR'
    );
  }

  if (currentlyAssignedStudents > maximumStudents) {
    return {
      capacityEnabled: true,
      maximumStudents,
      status: 'OVER_CAPACITY',
      canAcceptAdditionalStudents: false,
    };
  }

  if (currentlyAssignedStudents === maximumStudents) {
    return {
      capacityEnabled: true,
      maximumStudents,
      status: 'AT_CAPACITY',
      canAcceptAdditionalStudents: false,
    };
  }

  return {
    capacityEnabled: true,
    maximumStudents,
    status: 'AVAILABLE',
    canAcceptAdditionalStudents: true,
  };
}

export async function countCurrentAssignedStudents(
  mentorId: string,
  transaction: Prisma.TransactionClient
): Promise<number> {
  return transaction.studentMentorAssignment.count({
    where: {
      mentorId,
      status: 'ACTIVE',
      student: {
        is: {
          role: ROLES.STUDENT,
          portalType: PORTAL_TYPES.INSIDER,
          studentProfile: { isNot: null },
        },
      },
    },
  });
}

function buildMentorWhere(
  search?: string,
  accountStatus?: MentorWorkloadQueryDTO['accountStatus']
): Prisma.MentorProfileWhereInput {
  return {
    user: {
      is: {
        role: ROLES.MENTOR,
        portalType: PORTAL_TYPES.INSIDER,
        ...(accountStatus ? { status: accountStatus } : {}),
      },
    },
    ...(search
      ? {
          OR: [
            { firstName: { contains: search, mode: 'insensitive' } },
            { middleName: { contains: search, mode: 'insensitive' } },
            { lastName: { contains: search, mode: 'insensitive' } },
            {
              user: {
                is: {
                  name: { contains: search, mode: 'insensitive' },
                },
              },
            },
            {
              user: {
                is: {
                  identifier: { contains: search, mode: 'insensitive' },
                },
              },
            },
          ],
        }
      : {}),
  };
}

async function getWorkloadCounts(
  mentorIds: string[],
  transaction: Prisma.TransactionClient
): Promise<Map<string, number>> {
  if (mentorIds.length === 0) return new Map();

  const assignments = await transaction.studentMentorAssignment.groupBy({
    where: {
      mentorId: { in: mentorIds },
      status: 'ACTIVE',
      student: {
        is: {
          role: ROLES.STUDENT,
          portalType: PORTAL_TYPES.INSIDER,
          studentProfile: { isNot: null },
        },
      },
    },
    by: ['mentorId'],
    _count: { _all: true },
  });
  const workloadByMentor = new Map<string, number>();
  for (const assignment of assignments) {
    workloadByMentor.set(
      assignment.mentorId,
      assignment._count._all
    );
  }
  return workloadByMentor;
}

export async function listAvailableMentors(
  query: AvailableMentorQueryDTO
): Promise<AvailableMentorResultDTO> {
  const where = buildMentorWhere(query.search?.trim(), USER_STATUSES.ACTIVE);

  return prisma.$transaction(
    async (transaction) => {
      const mentors = await transaction.mentorProfile.findMany({
        where,
        select: mentorWorkloadSelect,
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }, { id: 'asc' }],
      });
      const workloadByMentor = await getWorkloadCounts(
        mentors.map((mentor) => mentor.user.id),
        transaction
      );
      const eligibleMentors: AvailableMentorDTO[] = mentors.flatMap((mentor) => {
        const currentlyAssignedStudents =
          workloadByMentor.get(mentor.user.id) ?? 0;
        const availability = toMentorAvailability(
          mentor.capacityEnabled,
          mentor.maximumStudents,
          currentlyAssignedStudents
        );
        if (!availability.canAcceptAdditionalStudents) return [];

        return [
          {
            mentorId: mentor.user.id,
            staffId: mentor.user.identifier,
            fullName: [mentor.firstName, mentor.middleName, mentor.lastName]
              .filter((name): name is string => Boolean(name))
              .join(' '),
            availabilityStatus: availability.status,
            currentlyAssignedStudents,
            workloadCapacity: availability.capacityEnabled
              ? availability.maximumStudents
              : null,
            remainingCapacity: availability.capacityEnabled
              ? (availability.maximumStudents ?? 0) -
                currentlyAssignedStudents
              : null,
          },
        ];
      });
      const totalItems = eligibleMentors.length;
      const totalPages = Math.max(1, Math.ceil(totalItems / query.limit));
      const start = (query.page - 1) * query.limit;

      return {
        items: eligibleMentors.slice(start, start + query.limit),
        pagination: {
          page: query.page,
          limit: query.limit,
          totalItems,
          totalPages,
          hasNextPage: query.page < totalPages,
          hasPrevPage: query.page > 1,
        },
      };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead }
  );
}

export async function updateMentorCapacity(
  mentorId: string,
  input: UpdateMentorCapacityDTO
): Promise<MentorCapacityUpdateResultDTO> {
  return prisma.$transaction(
    async (transaction) => {
      const mentor = await transaction.mentorProfile.findFirst({
        where: {
          userId: mentorId,
          user: {
            is: {
              role: ROLES.MENTOR,
              portalType: PORTAL_TYPES.INSIDER,
            },
          },
        },
        select: {
          id: true,
          capacityEnabled: true,
          maximumStudents: true,
        },
      });

      if (!mentor) {
        throw new AppError('Academic mentor not found.', 404, 'NOT_FOUND');
      }

      const maximumStudents =
        input.maximumStudents ?? mentor.maximumStudents;
      if (input.capacityEnabled && maximumStudents === null) {
        throw new AppError(
          'Set a positive maximum student count before enabling capacity.',
          422,
          'VALIDATION_ERROR'
        );
      }

      const currentlyAssignedStudents = await countCurrentAssignedStudents(
        mentorId,
        transaction
      );
      if (
        input.capacityEnabled &&
        maximumStudents !== null &&
        maximumStudents < currentlyAssignedStudents
      ) {
        throw new AppError(
          `Maximum capacity cannot be less than the current workload of ${currentlyAssignedStudents} students.`,
          409,
          'CONFLICT'
        );
      }

      const updatedMentor = await transaction.mentorProfile.update({
        where: { id: mentor.id },
        data: {
          capacityEnabled: input.capacityEnabled,
          ...(input.maximumStudents !== undefined
            ? { maximumStudents: input.maximumStudents }
            : {}),
        },
        select: {
          capacityEnabled: true,
          maximumStudents: true,
        },
      });

      return {
        mentorId,
        currentlyAssignedStudents,
        availability: toMentorAvailability(
          updatedMentor.capacityEnabled,
          updatedMentor.maximumStudents,
          currentlyAssignedStudents
        ),
      };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
  );
}

export async function listMentorWorkloads(
  query: MentorWorkloadQueryDTO
): Promise<MentorWorkloadResultDTO> {
  const search = query.search?.trim();
  const mentorWhere = buildMentorWhere(search, query.accountStatus);

  return prisma.$transaction(
    async (transaction) => {
      const [mentors, totalItems] = await Promise.all([
        transaction.mentorProfile.findMany({
          where: mentorWhere,
          select: mentorWorkloadSelect,
          orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
          skip: (query.page - 1) * query.limit,
          take: query.limit,
        }),
        transaction.mentorProfile.count({ where: mentorWhere }),
      ]);

      const mentorIds = mentors.map((mentor) => mentor.user.id);
      const workloadByMentor = await getWorkloadCounts(mentorIds, transaction);

      const totalPages = Math.max(1, Math.ceil(totalItems / query.limit));
      return {
        items: mentors.map((mentor) =>
          toMentorWorkload(
            mentor,
            workloadByMentor.get(mentor.user.id) ?? 0
          )
        ),
        pagination: {
          page: query.page,
          limit: query.limit,
          totalItems,
          totalPages,
          hasNextPage: query.page < totalPages,
          hasPrevPage: query.page > 1,
        },
      };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead }
  );
}

export async function getMentorManagementOverview(): Promise<MentorManagementOverviewDTO> {
  return prisma.$transaction(
    async (transaction) => {
      const [totalMentors, assignedStudents] = await Promise.all([
        transaction.mentorProfile.count({
          where: {
            user: {
              is: {
                role: ROLES.MENTOR,
                portalType: PORTAL_TYPES.INSIDER,
              },
            },
          },
        }),
        transaction.studentMentorAssignment.findMany({
          where: {
            status: 'ACTIVE',
            student: {
              is: {
                role: ROLES.STUDENT,
                portalType: PORTAL_TYPES.INSIDER,
                studentProfile: { isNot: null },
              },
            },
          },
          select: { studentId: true },
        }),
      ]);

      return {
        totalMentors,
        totalAssignedStudents: assignedStudents.length,
      };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead }
  );
}
