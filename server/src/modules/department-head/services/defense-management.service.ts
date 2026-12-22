import { hashPassword } from 'better-auth/crypto';
import { prisma } from '../../../config/prisma';
import {
  PORTAL_TYPES,
  ROLES,
  USER_STATUSES,
} from '../../../shared/constants/roles';
import { AppError } from '../../../shared/utils/AppError';
import type {
  AssignDefensePanelDTO,
  CreateDefenseRoomDTO,
  CreateDefenseScheduleDTO,
  CreateExternalEvaluatorDTO,
  CreateRubricCriterionDTO,
  UpdateExternalEvaluatorLifecycleDTO,
  UpdateRubricCriterionDTO,
} from '../validations/defense-management.validation';

type TxClient = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

const DEFAULT_COMMITTEE_PASSWORD = 'Committee@1234';

function validateFutureExpiry(accessExpiresAt?: string | null): Date | null {
  if (!accessExpiresAt) return null;
  const parsed = new Date(accessExpiresAt);
  if (parsed <= new Date()) {
    throw new AppError(
      'Lifecycle expiration date must be in the future.',
      422,
      'VALIDATION_ERROR'
    );
  }
  return parsed;
}

export async function listEligibleEvaluators() {
  const users = await prisma.user.findMany({
    where: {
      role: { in: [ROLES.MENTOR, ROLES.DEFENSE_COMMITTEE] },
    },
    orderBy: [{ role: 'asc' }, { name: 'asc' }],
    select: {
      id: true,
      name: true,
      email: true,
      identifier: true,
      role: true,
      status: true,
      phoneNumber: true,
      accessExpiresAt: true,
      createdAt: true,
      _count: {
        select: { defensePanelMemberships: true },
      },
    },
  });

  const now = new Date();
  return users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    identifier: u.identifier,
    role: u.role,
    status: u.status,
    phoneNumber: u.phoneNumber,
    accessExpiresAt: u.accessExpiresAt ? u.accessExpiresAt.toISOString() : null,
    isExpired: Boolean(u.accessExpiresAt && u.accessExpiresAt <= now),
    assignedRoomsCount: u._count.defensePanelMemberships,
    createdAt: u.createdAt.toISOString(),
  }));
}

export async function createExternalEvaluator(
  dto: CreateExternalEvaluatorDTO,
  createdById: string
) {
  const existing = await prisma.user.findUnique({
    where: { email: dto.email },
    select: { id: true },
  });

  if (existing) {
    throw new AppError(
      'An account with this email address already exists.',
      409,
      'CONFLICT'
    );
  }

  const expiresAt = validateFutureExpiry(dto.accessExpiresAt);
  const identifier = `COMMITTEE-${dto.lastName.toUpperCase()}-${Date.now()}`;
  const displayName =
    `${dto.title}. ${dto.firstName} ${dto.middleName} ${dto.lastName}`.trim();
  const passwordHash = await hashPassword(DEFAULT_COMMITTEE_PASSWORD);

  const createdUser = await prisma.$transaction(async (tx: TxClient) => {
    const user = await tx.user.create({
      data: {
        name: displayName,
        identifier,
        email: dto.email,
        phoneNumber: dto.phoneNumber,
        role: ROLES.DEFENSE_COMMITTEE,
        portalType: PORTAL_TYPES.INSIDER,
        status: USER_STATUSES.PENDING_PASSWORD_CHANGE,
        emailVerified: true,
        accessExpiresAt: expiresAt,
        createdById,
      },
    });

    await tx.account.create({
      data: {
        accountId: user.id,
        providerId: 'credential',
        userId: user.id,
        password: passwordHash,
      },
    });

    return user;
  });

  return {
    id: createdUser.id,
    name: createdUser.name,
    email: createdUser.email,
    identifier: createdUser.identifier,
    role: createdUser.role,
    status: createdUser.status,
    accessExpiresAt: createdUser.accessExpiresAt
      ? createdUser.accessExpiresAt.toISOString()
      : null,
    temporaryPassword: DEFAULT_COMMITTEE_PASSWORD,
    createdAt: createdUser.createdAt.toISOString(),
  };
}

export async function updateExternalEvaluatorLifecycle(
  userId: string,
  dto: UpdateExternalEvaluatorLifecycleDTO
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true },
  });

  if (!user) {
    throw new AppError('Evaluator account not found.', 404, 'NOT_FOUND');
  }

  if (user.role !== ROLES.DEFENSE_COMMITTEE) {
    throw new AppError(
      'Lifecycle controls only apply to external Defense Committee accounts.',
      422,
      'VALIDATION_ERROR'
    );
  }

  const data: { status?: 'ACTIVE' | 'INACTIVE' | 'PENDING_PASSWORD_CHANGE'; accessExpiresAt?: Date | null } = {};
  if (dto.status !== undefined) {
    data.status = dto.status;
  }
  if (dto.accessExpiresAt !== undefined) {
    data.accessExpiresAt = validateFutureExpiry(dto.accessExpiresAt);
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      accessExpiresAt: true,
    },
  });

  return {
    ...updated,
    accessExpiresAt: updated.accessExpiresAt
      ? updated.accessExpiresAt.toISOString()
      : null,
  };
}

export async function listDefenseRooms() {
  const rooms = await prisma.defenseRoom.findMany({
    orderBy: [{ date: 'asc' }, { name: 'asc' }],
    include: {
      panelMembers: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
              status: true,
              accessExpiresAt: true,
            },
          },
        },
        orderBy: { assignedAt: 'asc' },
      },
      schedules: {
        include: {
          student: {
            select: {
              id: true,
              name: true,
              email: true,
              identifier: true,
            },
          },
        },
        orderBy: { scheduledStartTime: 'asc' },
      },
    },
  });

  return rooms.map((room) => ({
    id: room.id,
    name: room.name,
    buildingLocation: room.buildingLocation,
    date: room.date.toISOString(),
    sessionWindow: room.sessionWindow,
    createdAt: room.createdAt.toISOString(),
    panelMembers: room.panelMembers.map((pm) => ({
      id: pm.id,
      userId: pm.userId,
      panelRole: pm.panelRole,
      accessExpiresAt: pm.accessExpiresAt ? pm.accessExpiresAt.toISOString() : null,
      user: {
        id: pm.user.id,
        name: pm.user.name,
        email: pm.user.email,
        role: pm.user.role,
        status: pm.user.status,
      },
    })),
    schedules: room.schedules.map((s) => ({
      id: s.id,
      studentId: s.studentId,
      projectTitle: s.projectTitle,
      scheduledStartTime: s.scheduledStartTime.toISOString(),
      scheduledEndTime: s.scheduledEndTime.toISOString(),
      status: s.status,
      student: s.student,
    })),
  }));
}

export async function createDefenseRoom(
  dto: CreateDefenseRoomDTO,
  createdById: string
) {
  const room = await prisma.defenseRoom.create({
    data: {
      name: dto.name,
      buildingLocation: dto.buildingLocation,
      date: new Date(dto.date),
      sessionWindow: dto.sessionWindow,
      createdById,
    },
  });

  return {
    id: room.id,
    name: room.name,
    buildingLocation: room.buildingLocation,
    date: room.date.toISOString(),
    sessionWindow: room.sessionWindow,
    createdAt: room.createdAt.toISOString(),
  };
}

export async function assignDefensePanel(
  roomId: string,
  dto: AssignDefensePanelDTO
) {
  const room = await prisma.defenseRoom.findUnique({
    where: { id: roomId },
    include: {
      schedules: {
        select: {
          studentId: true,
          student: { select: { name: true } },
        },
      },
    },
  });

  if (!room) {
    throw new AppError('Defense room not found.', 404, 'NOT_FOUND');
  }

  const uniqueIds = [...new Set(dto.members.map((m) => m.userId))];
  const users = await prisma.user.findMany({
    where: { id: { in: uniqueIds } },
    select: {
      id: true,
      name: true,
      role: true,
      status: true,
      accessExpiresAt: true,
    },
  });

  if (users.length !== uniqueIds.length) {
    throw new AppError('One or more selected evaluators were not found.', 404, 'NOT_FOUND');
  }

  const now = new Date();
  for (const user of users) {
    if (user.role !== ROLES.MENTOR && user.role !== ROLES.DEFENSE_COMMITTEE) {
      throw new AppError(
        `${user.name} is not eligible to serve on a defense committee.`,
        422,
        'VALIDATION_ERROR'
      );
    }
    if (user.status === USER_STATUSES.INACTIVE) {
      throw new AppError(
        `${user.name}'s account is inactive.`,
        422,
        'VALIDATION_ERROR'
      );
    }
    if (user.accessExpiresAt && user.accessExpiresAt <= now) {
      throw new AppError(
        `${user.name}'s defense access period has expired.`,
        422,
        'VALIDATION_ERROR'
      );
    }
  }

  // Conflict-of-interest check: mentor cannot be on the panel for their own mentee
  const scheduledStudentIds = room.schedules.map((s) => s.studentId);
  if (scheduledStudentIds.length > 0) {
    const [assignmentConflict, placementConflict] = await Promise.all([
      prisma.studentMentorAssignment.findFirst({
        where: {
          status: 'ACTIVE',
          studentId: { in: scheduledStudentIds },
          mentorId: { in: uniqueIds },
        },
        include: {
          mentor: { select: { name: true } },
          student: { select: { name: true } },
        },
      }),
      prisma.placement.findFirst({
        where: {
          studentId: { in: scheduledStudentIds },
          mentorId: { in: uniqueIds },
        },
        include: {
          mentor: { select: { name: true } },
          student: { select: { name: true } },
        },
      }),
    ]);

    const conflict = assignmentConflict ?? placementConflict;
    if (conflict && conflict.mentor) {
      throw new AppError(
        `Conflict of interest: ${conflict.mentor.name} is the academic mentor for scheduled candidate ${conflict.student.name}.`,
        409,
        'CONFLICT'
      );
    }
  }

  const preparedMembers = dto.members.map((m) => ({
    roomId,
    userId: m.userId,
    panelRole: m.panelRole,
    accessExpiresAt: validateFutureExpiry(m.accessExpiresAt),
  }));

  await prisma.$transaction(async (tx: TxClient) => {
    await tx.defensePanelMember.deleteMany({ where: { roomId } });
    await tx.defensePanelMember.createMany({ data: preparedMembers });
    await tx.notification.createMany({
      data: preparedMembers.map((m) => ({
        recipientId: m.userId,
        title: 'Defense Committee Assignment',
        message: `You have been assigned as ${m.panelRole} for defense room ${room.name} (${room.buildingLocation}, ${room.sessionWindow}).`,
        type: 'DEFENSE',
        entityType: 'DefenseRoom',
        entityId: roomId,
      })),
    });
  });

  return listDefenseRooms().then((rooms) => rooms.find((r) => r.id === roomId));
}

export async function createDefenseSchedule(dto: CreateDefenseScheduleDTO) {
  const [room, student] = await Promise.all([
    prisma.defenseRoom.findUnique({
      where: { id: dto.roomId },
      include: {
        panelMembers: {
          select: { userId: true },
        },
      },
    }),
    prisma.user.findUnique({
      where: { id: dto.studentId },
      select: { id: true, name: true, role: true },
    }),
  ]);

  if (!room) {
    throw new AppError('Defense room not found.', 404, 'NOT_FOUND');
  }

  if (!student || student.role !== ROLES.STUDENT) {
    throw new AppError('Student not found.', 404, 'NOT_FOUND');
  }

  const start = new Date(dto.scheduledStartTime);
  const end = new Date(dto.scheduledEndTime);

  // Overlapping slot check within the same room
  const overlapping = await prisma.defenseSchedule.findFirst({
    where: {
      roomId: dto.roomId,
      scheduledStartTime: { lt: end },
      scheduledEndTime: { gt: start },
    },
    select: { id: true },
  });

  if (overlapping) {
    throw new AppError(
      'This time slot overlaps with an existing defense schedule in the selected room.',
      409,
      'CONFLICT'
    );
  }

  // Conflict-of-interest check: student cannot be scheduled into a room where their mentor is on the panel
  const panelUserIds = room.panelMembers.map((pm) => pm.userId);
  if (panelUserIds.length > 0) {
    const [assignmentConflict, placementConflict] = await Promise.all([
      prisma.studentMentorAssignment.findFirst({
        where: {
          status: 'ACTIVE',
          studentId: dto.studentId,
          mentorId: { in: panelUserIds },
        },
        include: {
          mentor: { select: { name: true } },
        },
      }),
      prisma.placement.findFirst({
        where: {
          studentId: dto.studentId,
          mentorId: { in: panelUserIds },
        },
        include: {
          mentor: { select: { name: true } },
        },
      }),
    ]);

    const mentorConflict = assignmentConflict ?? placementConflict;
    if (mentorConflict && mentorConflict.mentor) {
      throw new AppError(
        `Conflict of interest: ${student.name}'s academic mentor (${mentorConflict.mentor.name}) is assigned to this room's panel.`,
        409,
        'CONFLICT'
      );
    }
  }

  const schedule = await prisma.defenseSchedule.create({
    data: {
      roomId: dto.roomId,
      studentId: dto.studentId,
      projectTitle: dto.projectTitle,
      scheduledStartTime: start,
      scheduledEndTime: end,
    },
    include: {
      student: {
        select: { id: true, name: true, email: true, identifier: true },
      },
      room: {
        select: { id: true, name: true, buildingLocation: true },
      },
    },
  });

  return {
    id: schedule.id,
    roomId: schedule.roomId,
    studentId: schedule.studentId,
    projectTitle: schedule.projectTitle,
    scheduledStartTime: schedule.scheduledStartTime.toISOString(),
    scheduledEndTime: schedule.scheduledEndTime.toISOString(),
    status: schedule.status,
    student: schedule.student,
    room: schedule.room,
  };
}

export async function listRubricCriteria() {
  return prisma.defenseRubricCriterion.findMany({
    orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
  });
}

export async function createRubricCriterion(dto: CreateRubricCriterionDTO) {
  return prisma.defenseRubricCriterion.create({
    data: {
      name: dto.name,
      description: dto.description,
      maxScore: dto.maxScore,
      displayOrder: dto.displayOrder ?? 0,
    },
  });
}

export async function updateRubricCriterion(
  criterionId: string,
  dto: UpdateRubricCriterionDTO
) {
  const existing = await prisma.defenseRubricCriterion.findUnique({
    where: { id: criterionId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError('Rubric criterion not found.', 404, 'NOT_FOUND');
  }

  return prisma.defenseRubricCriterion.update({
    where: { id: criterionId },
    data: dto,
  });
}

export async function listConsolidatedScores() {
  const evaluations = await prisma.defenseEvaluation.findMany({
    orderBy: { updatedAt: 'desc' },
    include: {
      evaluator: { select: { id: true, name: true, email: true, role: true } },
      schedule: {
        include: {
          student: { select: { id: true, name: true, identifier: true } },
          room: { select: { id: true, name: true, date: true } },
        },
      },
      scores: {
        include: {
          criterion: { select: { id: true, name: true, maxScore: true } },
        },
      },
    },
  });

  return evaluations.map((ev) => ({
    id: ev.id,
    scheduleId: ev.scheduleId,
    totalScore: ev.totalScore,
    remarks: ev.remarks,
    isFinalized: ev.isFinalized,
    submittedAt: ev.submittedAt ? ev.submittedAt.toISOString() : null,
    evaluator: ev.evaluator,
    student: ev.schedule.student,
    room: {
      id: ev.schedule.room.id,
      name: ev.schedule.room.name,
      date: ev.schedule.room.date.toISOString(),
    },
    projectTitle: ev.schedule.projectTitle,
    scores: ev.scores.map((s) => ({
      criterionId: s.criterionId,
      criterionName: s.criterion.name,
      maxScore: s.criterion.maxScore,
      score: s.score,
    })),
  }));
}

export async function unlockDefenseEvaluation(evaluationId: string) {
  const existing = await prisma.defenseEvaluation.findUnique({
    where: { id: evaluationId },
    select: { id: true, isFinalized: true },
  });

  if (!existing) {
    throw new AppError('Defense evaluation not found.', 404, 'NOT_FOUND');
  }

  const updated = await prisma.defenseEvaluation.update({
    where: { id: evaluationId },
    data: { isFinalized: false },
  });

  return {
    id: updated.id,
    isFinalized: updated.isFinalized,
  };
}
