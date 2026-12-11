import { randomUUID } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { USER_STATUSES } from '../../shared/constants/roles';
import type { PaginationMeta } from '../../shared/types/common.types';
import type { AuthenticatedUser } from '../../shared/types/express';
import { AppError } from '../../shared/utils/AppError';
import type {
  AssignmentsListResult,
  GroupAssignmentResult,
  StudentAssignmentHistoryResult,
  SupervisorAssignmentView,
} from './assignments.types';
import type {
  AssignStudentToSupervisorDTO,
  GroupAssignStudentsDTO,
  ListAssignmentsQueryDTO,
  ReassignStudentSupervisorDTO,
} from './assignments.validation';

type TxClient = Prisma.TransactionClient;

const ASSIGNMENT_INCLUDE = {
  placement: {
    select: {
      id: true,
      academicYear: true,
      status: true,
      application: {
        select: {
          preferredPosition: true,
          capacity: { select: { specialization: true } },
        },
      },
    },
  },
  student: {
    select: {
      id: true,
      name: true,
      email: true,
      studentProfile: {
        select: {
          studentId: true,
          firstName: true,
          middleName: true,
          lastName: true,
          department: true,
        },
      },
    },
  },
  supervisor: {
    select: {
      id: true,
      name: true,
      email: true,
      industrySupervisorProfile: {
        select: {
          id: true,
          fullName: true,
          corporateEmail: true,
          technicalPosition: true,
          department: true,
          serviceStatus: true,
        },
      },
    },
  },
  supervisorProfile: {
    select: {
      id: true,
      fullName: true,
      corporateEmail: true,
      technicalPosition: true,
      department: true,
      serviceStatus: true,
    },
  },
  assignedBy: {
    select: {
      id: true,
      name: true,
    },
  },
} satisfies Prisma.StudentSupervisorAssignmentInclude;

type AssignmentRow = Prisma.StudentSupervisorAssignmentGetPayload<{
  include: typeof ASSIGNMENT_INCLUDE;
}>;

interface EligibleSupervisorContext {
  profileId: string;
  userId: string;
  fullName: string;
  technicalPosition: string;
  department: string;
}

function requireCompanyRepContext(actor: AuthenticatedUser): string {
  if (!actor.companyId) {
    throw new AppError(
      'Your account is not associated with any company.',
      403,
      'FORBIDDEN'
    );
  }
  return actor.companyId;
}

function formatStudentName(row: AssignmentRow['student']): string {
  if (row.studentProfile) {
    const joined = [
      row.studentProfile.firstName,
      row.studentProfile.middleName,
      row.studentProfile.lastName,
    ]
      .filter(Boolean)
      .join(' ')
      .trim();
    if (joined) return joined;
  }
  return row.name;
}

function mapAssignmentView(row: AssignmentRow): SupervisorAssignmentView {
  const supProfile =
    row.supervisorProfile ?? row.supervisor.industrySupervisorProfile ?? null;

  return {
    id: row.id,
    placementId: row.placementId,
    studentId: row.studentId,
    studentIdentifier: row.student.studentProfile?.studentId ?? null,
    studentName: formatStudentName(row.student),
    studentEmail: row.student.email,
    studentDepartment: row.student.studentProfile?.department ?? null,
    supervisorId: row.supervisorId,
    supervisorProfileId: row.supervisorProfileId,
    supervisorName: supProfile?.fullName ?? row.supervisor.name,
    supervisorEmail: supProfile?.corporateEmail ?? row.supervisor.email,
    supervisorTechnicalPosition: supProfile?.technicalPosition ?? null,
    supervisorDepartment: supProfile?.department ?? null,
    supervisorServiceStatus: supProfile?.serviceStatus ?? null,
    academicYear: row.academicYear,
    placementStatus: row.placement.status,
    technicalArea:
      row.technicalArea ??
      row.placement.application?.preferredPosition ??
      row.placement.application?.capacity.specialization ??
      null,
    groupBatchKey: row.groupBatchKey,
    status: row.status,
    reassignmentReason: row.reassignmentReason,
    assignedById: row.assignedById,
    assignedByName: row.assignedBy.name,
    assignedAt: row.assignedAt.toISOString(),
    endedAt: row.endedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function isUniqueViolationError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 'P2002'
  );
}

async function resolveEligibleSupervisorInTx(
  tx: TxClient,
  companyId: string,
  supervisorIdentifier: string
): Promise<EligibleSupervisorContext> {
  const profile = await tx.industrySupervisorProfile.findFirst({
    where: {
      OR: [{ userId: supervisorIdentifier }, { id: supervisorIdentifier }],
    },
    include: {
      user: { select: { id: true, status: true } },
    },
  });

  if (!profile) {
    throw new AppError(
      'Selected industry supervisor was not found.',
      404,
      'NOT_FOUND'
    );
  }

  if (profile.companyId !== companyId) {
    throw new AppError(
      'Selected supervisor does not belong to your company.',
      403,
      'FORBIDDEN'
    );
  }

  if (
    profile.serviceStatus !== 'ACTIVE' ||
    profile.user.status === USER_STATUSES.INACTIVE
  ) {
    throw new AppError(
      'Inactive or deactivated supervisors cannot receive student assignments.',
      400,
      'BAD_REQUEST'
    );
  }

  return {
    profileId: profile.id,
    userId: profile.userId,
    fullName: profile.fullName,
    technicalPosition: profile.technicalPosition,
    department: profile.department,
  };
}

function isAssignablePlacementStatus(status: string): boolean {
  return status === 'ASSIGNED' || status === 'ACTIVE';
}

export async function assignStudentToSupervisor(
  actor: AuthenticatedUser,
  dto: AssignStudentToSupervisorDTO
): Promise<SupervisorAssignmentView> {
  const companyId = requireCompanyRepContext(actor);

  try {
    const created = await prisma.$transaction(async (tx) => {
      const supervisor = await resolveEligibleSupervisorInTx(
        tx,
        companyId,
        dto.supervisorId
      );

      const placement = await tx.placement.findUnique({
        where: { id: dto.placementId },
        include: {
          student: {
            select: {
              id: true,
              name: true,
              studentProfile: {
                select: {
                  firstName: true,
                  middleName: true,
                  lastName: true,
                  studentId: true,
                },
              },
            },
          },
          application: {
            select: {
              preferredPosition: true,
              capacity: { select: { specialization: true } },
            },
          },
          supervisorAssignments: {
            where: { status: 'ACTIVE' },
            select: { id: true },
          },
        },
      });

      if (!placement) {
        throw new AppError(
          'Student placement record not found.',
          404,
          'NOT_FOUND'
        );
      }

      if (placement.companyId !== companyId) {
        throw new AppError(
          'You cannot assign students who are not officially placed at your company.',
          403,
          'FORBIDDEN'
        );
      }

      if (!isAssignablePlacementStatus(placement.status)) {
        throw new AppError(
          `Cannot assign a supervisor to a placement with status ${placement.status}.`,
          400,
          'BAD_REQUEST'
        );
      }

      if (placement.supervisorAssignments.length > 0) {
        throw new AppError(
          'This student placement already has an active supervisor assignment. Use reassignment to change supervisors.',
          409,
          'CONFLICT'
        );
      }

      const resolvedArea =
        dto.technicalArea ??
        placement.application?.preferredPosition ??
        placement.application?.capacity.specialization ??
        supervisor.department;

      const assignment = await tx.studentSupervisorAssignment.create({
        data: {
          placementId: placement.id,
          studentId: placement.studentId,
          supervisorId: supervisor.userId,
          supervisorProfileId: supervisor.profileId,
          companyId,
          assignedById: actor.id,
          academicYear: placement.academicYear,
          technicalArea: resolvedArea,
          status: 'ACTIVE',
        },
        include: ASSIGNMENT_INCLUDE,
      });

      await tx.placement.update({
        where: { id: placement.id },
        data: { supervisorId: supervisor.userId },
      });

      await tx.placementHistory.create({
        data: {
          placementId: placement.id,
          companyId,
          actorId: actor.id,
          eventType: 'SUPERVISOR_ASSIGNED',
          previousStatus: placement.status,
          newStatus: placement.status,
          assignedTechnicalArea: resolvedArea,
          note: `Assigned student to industry supervisor ${supervisor.fullName} (${supervisor.technicalPosition}).`,
        },
      });

      const studentDisplay = formatStudentName(assignment.student);
      await tx.supervisorAssignmentNotification.create({
        data: {
          assignmentId: assignment.id,
          placementId: placement.id,
          companyId,
          supervisorId: supervisor.userId,
          studentId: placement.studentId,
          eventType: 'STUDENT_ASSIGNED_TO_SUPERVISOR',
          title: 'New Student Assigned',
          message: `${studentDisplay}${assignment.student.studentProfile?.studentId ? ` (${assignment.student.studentProfile.studentId})` : ''} has been assigned to you for ${resolvedArea ?? supervisor.department}.`,
        },
      });

      return assignment;
    });

    return mapAssignmentView(created);
  } catch (error) {
    if (isUniqueViolationError(error)) {
      throw new AppError(
        'A duplicate active supervisor assignment already exists for this placement.',
        409,
        'CONFLICT'
      );
    }
    throw error;
  }
}

export async function assignStudentsGroupToSupervisor(
  actor: AuthenticatedUser,
  dto: GroupAssignStudentsDTO
): Promise<GroupAssignmentResult> {
  const companyId = requireCompanyRepContext(actor);

  try {
    const result = await prisma.$transaction(async (tx) => {
      const supervisor = await resolveEligibleSupervisorInTx(
        tx,
        companyId,
        dto.supervisorId
      );

      const placements = await tx.placement.findMany({
        where: { id: { in: dto.placementIds } },
        include: {
          student: {
            select: {
              id: true,
              name: true,
              studentProfile: {
                select: {
                  firstName: true,
                  middleName: true,
                  lastName: true,
                  studentId: true,
                },
              },
            },
          },
          application: {
            select: {
              preferredPosition: true,
              capacity: { select: { specialization: true } },
            },
          },
          supervisorAssignments: {
            where: { status: 'ACTIVE' },
            select: { id: true },
          },
        },
      });

      const placementById = new Map(placements.map((p) => [p.id, p]));

      for (const requestedId of dto.placementIds) {
        const placement = placementById.get(requestedId);
        if (!placement) {
          throw new AppError(
            `Placement ${requestedId} was not found.`,
            404,
            'NOT_FOUND'
          );
        }
        if (placement.companyId !== companyId) {
          throw new AppError(
            'Group assignment contains a student not officially placed at your company.',
            403,
            'FORBIDDEN'
          );
        }
        if (!isAssignablePlacementStatus(placement.status)) {
          throw new AppError(
            `Placement ${requestedId} has status ${placement.status} and cannot be assigned.`,
            400,
            'BAD_REQUEST'
          );
        }
        if (placement.supervisorAssignments.length > 0) {
          throw new AppError(
            `Student ${placement.student.name} already has an active supervisor assignment.`,
            409,
            'CONFLICT'
          );
        }
      }

      const groupBatchKey = `grp_${randomUUID().replace(/-/g, '').slice(0, 12)}`;
      const createdAssignments: AssignmentRow[] = [];

      for (const requestedId of dto.placementIds) {
        const placement = placementById.get(requestedId)!;
        const resolvedArea =
          dto.technicalArea ??
          placement.application?.preferredPosition ??
          placement.application?.capacity.specialization ??
          supervisor.department;

        const assignment = await tx.studentSupervisorAssignment.create({
          data: {
            placementId: placement.id,
            studentId: placement.studentId,
            supervisorId: supervisor.userId,
            supervisorProfileId: supervisor.profileId,
            companyId,
            assignedById: actor.id,
            academicYear: placement.academicYear,
            technicalArea: resolvedArea,
            groupBatchKey,
            status: 'ACTIVE',
          },
          include: ASSIGNMENT_INCLUDE,
        });

        await tx.placement.update({
          where: { id: placement.id },
          data: { supervisorId: supervisor.userId },
        });

        await tx.placementHistory.create({
          data: {
            placementId: placement.id,
            companyId,
            actorId: actor.id,
            eventType: 'SUPERVISOR_ASSIGNED',
            previousStatus: placement.status,
            newStatus: placement.status,
            assignedTechnicalArea: resolvedArea,
            note: `Group-assigned (${groupBatchKey}) to industry supervisor ${supervisor.fullName}.`,
          },
        });

        const studentDisplay = formatStudentName(assignment.student);
        await tx.supervisorAssignmentNotification.create({
          data: {
            assignmentId: assignment.id,
            placementId: placement.id,
            companyId,
            supervisorId: supervisor.userId,
            studentId: placement.studentId,
            eventType: 'STUDENT_ASSIGNED_TO_SUPERVISOR',
            title: 'New Group Student Assignment',
            message: `${studentDisplay}${assignment.student.studentProfile?.studentId ? ` (${assignment.student.studentProfile.studentId})` : ''} has been assigned to you (${resolvedArea ?? supervisor.department}).`,
          },
        });

        createdAssignments.push(assignment);
      }

      return { supervisor, groupBatchKey, createdAssignments };
    });

    return {
      groupBatchKey: result.groupBatchKey,
      assignedCount: result.createdAssignments.length,
      supervisorId: result.supervisor.userId,
      supervisorName: result.supervisor.fullName,
      technicalArea: dto.technicalArea ?? result.supervisor.department,
      assignments: result.createdAssignments.map(mapAssignmentView),
    };
  } catch (error) {
    if (isUniqueViolationError(error)) {
      throw new AppError(
        'Group assignment conflicted with an existing active supervisor assignment.',
        409,
        'CONFLICT'
      );
    }
    throw error;
  }
}

export async function listCompanyAssignments(
  actor: AuthenticatedUser,
  query: ListAssignmentsQueryDTO
): Promise<AssignmentsListResult> {
  const companyId = requireCompanyRepContext(actor);

  const where: Prisma.StudentSupervisorAssignmentWhereInput = {
    companyId,
    ...(query.status !== 'ALL' ? { status: query.status } : {}),
    ...(query.academicYear ? { academicYear: query.academicYear } : {}),
    ...(query.studentId ? { studentId: query.studentId } : {}),
    ...(query.supervisorId
      ? {
          OR: [
            { supervisorId: query.supervisorId },
            { supervisorProfileId: query.supervisorId },
          ],
        }
      : {}),
  };

  if (query.search) {
    where.AND = [
      {
        OR: [
          {
            student: {
              name: { contains: query.search, mode: 'insensitive' },
            },
          },
          {
            student: {
              studentProfile: {
                studentId: { contains: query.search, mode: 'insensitive' },
              },
            },
          },
          {
            supervisor: {
              name: { contains: query.search, mode: 'insensitive' },
            },
          },
          {
            supervisorProfile: {
              fullName: { contains: query.search, mode: 'insensitive' },
            },
          },
          {
            technicalArea: { contains: query.search, mode: 'insensitive' },
          },
        ],
      },
    ];
  }

  const skip = (query.page - 1) * query.limit;

  const [
    rows,
    totalItems,
    totalActive,
    totalEnded,
    unassignedPlacementsCount,
    eligibleSupervisorsCount,
  ] = await Promise.all([
    prisma.studentSupervisorAssignment.findMany({
      where,
      skip,
      take: query.limit,
      orderBy: [{ status: 'asc' }, { assignedAt: 'desc' }],
      include: ASSIGNMENT_INCLUDE,
    }),
    prisma.studentSupervisorAssignment.count({ where }),
    prisma.studentSupervisorAssignment.count({
      where: { companyId, status: 'ACTIVE' },
    }),
    prisma.studentSupervisorAssignment.count({
      where: { companyId, status: 'ENDED' },
    }),
    prisma.placement.count({
      where: {
        companyId,
        status: { in: ['ASSIGNED', 'ACTIVE'] },
        supervisorAssignments: { none: { status: 'ACTIVE' } },
      },
    }),
    prisma.industrySupervisorProfile.count({
      where: {
        companyId,
        serviceStatus: 'ACTIVE',
        user: { status: { not: USER_STATUSES.INACTIVE } },
      },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalItems / query.limit));
  const pagination: PaginationMeta = {
    page: query.page,
    limit: query.limit,
    totalItems,
    totalPages,
    hasNextPage: query.page < totalPages,
    hasPrevPage: query.page > 1,
  };

  return {
    items: rows.map(mapAssignmentView),
    summary: {
      totalActive,
      totalEnded,
      unassignedPlacementsCount,
      eligibleSupervisorsCount,
    },
    pagination,
  };
}

export async function listAssignmentsBySupervisor(
  actor: AuthenticatedUser,
  supervisorIdentifier: string
): Promise<{
  supervisor: {
    userId: string;
    profileId: string;
    fullName: string;
    technicalPosition: string;
    department: string;
    serviceStatus: string;
  };
  activeAssignments: SupervisorAssignmentView[];
  historicalAssignments: SupervisorAssignmentView[];
}> {
  const companyId = requireCompanyRepContext(actor);

  const profile = await prisma.industrySupervisorProfile.findFirst({
    where: {
      OR: [{ userId: supervisorIdentifier }, { id: supervisorIdentifier }],
    },
  });

  if (!profile) {
    throw new AppError('Industry supervisor not found.', 404, 'NOT_FOUND');
  }

  if (profile.companyId !== companyId) {
    throw new AppError(
      'You cannot access supervisor assignments belonging to another company.',
      403,
      'FORBIDDEN'
    );
  }

  const rows = await prisma.studentSupervisorAssignment.findMany({
    where: {
      companyId,
      supervisorId: profile.userId,
    },
    orderBy: [{ status: 'asc' }, { assignedAt: 'desc' }],
    include: ASSIGNMENT_INCLUDE,
  });

  const mapped = rows.map(mapAssignmentView);
  return {
    supervisor: {
      userId: profile.userId,
      profileId: profile.id,
      fullName: profile.fullName,
      technicalPosition: profile.technicalPosition,
      department: profile.department,
      serviceStatus: profile.serviceStatus,
    },
    activeAssignments: mapped.filter((a) => a.status === 'ACTIVE'),
    historicalAssignments: mapped.filter((a) => a.status === 'ENDED'),
  };
}

export async function listAssignmentsByStudent(
  actor: AuthenticatedUser,
  studentId: string
): Promise<StudentAssignmentHistoryResult[]> {
  const companyId = requireCompanyRepContext(actor);

  const placements = await prisma.placement.findMany({
    where: { companyId, studentId },
    orderBy: { createdAt: 'desc' },
    include: {
      student: {
        select: {
          id: true,
          name: true,
          studentProfile: {
            select: {
              studentId: true,
              firstName: true,
              middleName: true,
              lastName: true,
            },
          },
        },
      },
      supervisorAssignments: {
        orderBy: [{ assignedAt: 'desc' }],
        include: ASSIGNMENT_INCLUDE,
      },
    },
  });

  if (placements.length === 0) {
    throw new AppError(
      'No official placement found for this student at your company.',
      404,
      'NOT_FOUND'
    );
  }

  return placements.map((p) => {
    const history = p.supervisorAssignments.map(mapAssignmentView);
    const currentAssignment =
      history.find((item) => item.status === 'ACTIVE') ?? null;

    const studentName = p.student.studentProfile
      ? [
          p.student.studentProfile.firstName,
          p.student.studentProfile.middleName,
          p.student.studentProfile.lastName,
        ]
          .filter(Boolean)
          .join(' ')
          .trim()
      : p.student.name;

    return {
      placementId: p.id,
      studentId: p.studentId,
      studentName: studentName || p.student.name,
      studentIdentifier: p.student.studentProfile?.studentId ?? null,
      academicYear: p.academicYear,
      currentAssignment,
      history,
    };
  });
}

export async function reassignStudentSupervisor(
  actor: AuthenticatedUser,
  placementId: string,
  dto: ReassignStudentSupervisorDTO
): Promise<{
  previousAssignment: SupervisorAssignmentView;
  currentAssignment: SupervisorAssignmentView;
}> {
  const companyId = requireCompanyRepContext(actor);

  try {
    const result = await prisma.$transaction(async (tx) => {
      const placement = await tx.placement.findUnique({
        where: { id: placementId },
        include: {
          supervisorAssignments: {
            where: { status: 'ACTIVE' },
            include: ASSIGNMENT_INCLUDE,
          },
        },
      });

      if (!placement) {
        throw new AppError(
          'Student placement record not found.',
          404,
          'NOT_FOUND'
        );
      }

      if (placement.companyId !== companyId) {
        throw new AppError(
          'You cannot reassign students who are not placed at your company.',
          403,
          'FORBIDDEN'
        );
      }

      if (!isAssignablePlacementStatus(placement.status)) {
        throw new AppError(
          `Cannot reassign a supervisor on a placement with status ${placement.status}.`,
          400,
          'BAD_REQUEST'
        );
      }

      const activeAssignment = placement.supervisorAssignments[0] ?? null;
      if (!activeAssignment) {
        throw new AppError(
          'This placement does not have an active supervisor assignment yet. Create an initial assignment first.',
          400,
          'BAD_REQUEST'
        );
      }

      const nextSupervisor = await resolveEligibleSupervisorInTx(
        tx,
        companyId,
        dto.supervisorId
      );

      if (activeAssignment.supervisorId === nextSupervisor.userId) {
        throw new AppError(
          'Student is already actively assigned to this supervisor.',
          409,
          'CONFLICT'
        );
      }

      const now = new Date();
      const endedPrevious = await tx.studentSupervisorAssignment.update({
        where: { id: activeAssignment.id },
        data: {
          status: 'ENDED',
          endedAt: now,
          ...(dto.reassignmentReason !== undefined
            ? { reassignmentReason: dto.reassignmentReason }
            : {}),
        },
        include: ASSIGNMENT_INCLUDE,
      });

      const resolvedArea =
        dto.technicalArea !== undefined
          ? dto.technicalArea
          : activeAssignment.technicalArea ?? nextSupervisor.department;

      const createdNext = await tx.studentSupervisorAssignment.create({
        data: {
          placementId: placement.id,
          studentId: placement.studentId,
          supervisorId: nextSupervisor.userId,
          supervisorProfileId: nextSupervisor.profileId,
          companyId,
          assignedById: actor.id,
          academicYear: placement.academicYear,
          technicalArea: resolvedArea,
          status: 'ACTIVE',
          reassignmentReason: dto.reassignmentReason ?? null,
          assignedAt: now,
        },
        include: ASSIGNMENT_INCLUDE,
      });

      await tx.placement.update({
        where: { id: placement.id },
        data: { supervisorId: nextSupervisor.userId },
      });

      const prevSupName =
        activeAssignment.supervisorProfile?.fullName ??
        activeAssignment.supervisor.name;
      await tx.placementHistory.create({
        data: {
          placementId: placement.id,
          companyId,
          actorId: actor.id,
          eventType: 'SUPERVISOR_REASSIGNED',
          previousStatus: placement.status,
          newStatus: placement.status,
          assignedTechnicalArea: resolvedArea,
          note: `Reassigned supervisor from ${prevSupName} to ${nextSupervisor.fullName}${dto.reassignmentReason ? `: ${dto.reassignmentReason}` : '.'}`,
        },
      });

      const studentDisplay = formatStudentName(createdNext.student);
      await tx.supervisorAssignmentNotification.create({
        data: {
          assignmentId: createdNext.id,
          placementId: placement.id,
          companyId,
          supervisorId: nextSupervisor.userId,
          studentId: placement.studentId,
          eventType: 'STUDENT_REASSIGNED_TO_SUPERVISOR',
          title: 'Student Reassigned to You',
          message: `${studentDisplay}${createdNext.student.studentProfile?.studentId ? ` (${createdNext.student.studentProfile.studentId})` : ''} has been reassigned to you (previously supervised by ${prevSupName}).`,
        },
      });

      return { endedPrevious, createdNext };
    });

    return {
      previousAssignment: mapAssignmentView(result.endedPrevious),
      currentAssignment: mapAssignmentView(result.createdNext),
    };
  } catch (error) {
    if (isUniqueViolationError(error)) {
      throw new AppError(
        'Reassignment failed due to a conflicting active assignment.',
        409,
        'CONFLICT'
      );
    }
    throw error;
  }
}

export async function listCompanyAssignmentHistory(
  actor: AuthenticatedUser,
  query: ListAssignmentsQueryDTO
): Promise<AssignmentsListResult> {
  return listCompanyAssignments(actor, {
    ...query,
    status: query.status === 'ACTIVE' ? 'ALL' : query.status,
  });
}
