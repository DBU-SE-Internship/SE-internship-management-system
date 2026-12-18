import { prisma } from '../../config/prisma';
import { ROLES, type Role } from '../../shared/constants/roles';
import { AppError } from '../../shared/utils/AppError';
import { tryAutoConsolidateAndPublishGrade } from '../grading';
import type {
  AssignedDefenseRoom,
  CandidateDeliverablesSummary,
  DefenseAccessSummary,
  DefenseCandidateSchedule,
} from './defense-committee.types';
import type {
  ScheduleListQueryDTO,
  SubmitEvaluationDTO,
  UpdateAttendanceDTO,
} from './defense-committee.validation';

type TxClient = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

async function getActivePanelMemberships(userId: string) {
  const now = new Date();
  return prisma.defensePanelMember.findMany({
    where: {
      userId,
      OR: [{ accessExpiresAt: null }, { accessExpiresAt: { gt: now } }],
    },
    select: {
      roomId: true,
      panelRole: true,
      accessExpiresAt: true,
    },
  });
}

async function assertRoomAccess(userId: string, roomId: string): Promise<void> {
  const memberships = await getActivePanelMemberships(userId);
  if (!memberships.some((m) => m.roomId === roomId)) {
    throw new AppError(
      'You are not assigned to this defense room or your access has expired.',
      403,
      'FORBIDDEN'
    );
  }
}

export async function getDefenseCommitteeAccess(
  userId: string,
  role: Role
): Promise<DefenseAccessSummary> {
  const memberships = await getActivePanelMemberships(userId);
  return {
    hasAccess: role === ROLES.DEFENSE_COMMITTEE || memberships.length > 0,
    activeRoomCount: memberships.length,
  };
}

export async function listAssignedDefenseRooms(
  userId: string
): Promise<AssignedDefenseRoom[]> {
  const memberships = await getActivePanelMemberships(userId);
  if (memberships.length === 0) return [];

  const roomIds = memberships.map((m) => m.roomId);
  const membershipMap = new Map(memberships.map((m) => [m.roomId, m]));

  const rooms = await prisma.defenseRoom.findMany({
    where: { id: { in: roomIds } },
    orderBy: [{ date: 'asc' }, { name: 'asc' }],
    include: {
      panelMembers: {
        include: {
          user: {
            select: { id: true, name: true, email: true },
          },
        },
        orderBy: { assignedAt: 'asc' },
      },
      _count: {
        select: { schedules: true },
      },
    },
  });

  return rooms.map((room) => {
    const mine = membershipMap.get(room.id)!;
    return {
      id: room.id,
      name: room.name,
      buildingLocation: room.buildingLocation,
      date: room.date.toISOString(),
      sessionWindow: room.sessionWindow,
      myPanelRole: mine.panelRole,
      myAccessExpiresAt: mine.accessExpiresAt
        ? mine.accessExpiresAt.toISOString()
        : null,
      candidateCount: room._count.schedules,
      panelMembers: room.panelMembers.map((pm) => ({
        userId: pm.userId,
        name: pm.user.name,
        email: pm.user.email,
        panelRole: pm.panelRole,
      })),
    };
  });
}

export async function listCandidateSchedules(
  userId: string,
  query: ScheduleListQueryDTO
): Promise<DefenseCandidateSchedule[]> {
  const memberships = await getActivePanelMemberships(userId);
  if (memberships.length === 0) return [];

  const roomIds = memberships.map((m) => m.roomId);

  const dateFilter = query.date
    ? {
        gte: new Date(`${query.date}T00:00:00.000Z`),
        lte: new Date(`${query.date}T23:59:59.999Z`),
      }
    : undefined;

  const schedules = await prisma.defenseSchedule.findMany({
    where: {
      roomId: { in: roomIds },
      ...(query.status ? { status: query.status } : {}),
      ...(dateFilter ? { scheduledStartTime: dateFilter } : {}),
      ...(query.search
        ? {
            student: {
              OR: [
                { name: { contains: query.search, mode: 'insensitive' } },
                { identifier: { contains: query.search, mode: 'insensitive' } },
              ],
            },
          }
        : {}),
    },
    orderBy: { scheduledStartTime: 'asc' },
    include: {
      room: {
        select: { id: true, name: true, buildingLocation: true },
      },
      student: {
        select: {
          id: true,
          name: true,
          email: true,
          identifier: true,
          studentPlacements: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: {
              company: { select: { name: true } },
              mentor: { select: { name: true } },
            },
          },
          studentMentorAssignments: {
            where: { status: 'ACTIVE' },
            take: 1,
            select: {
              mentor: { select: { name: true } },
            },
          },
        },
      },
      evaluations: {
        where: { evaluatorId: userId },
        take: 1,
        include: {
          scores: {
            select: { criterionId: true, score: true },
          },
        },
      },
    },
  });

  return schedules.map((s) => {
    const latestPlacement = s.student.studentPlacements[0];
    const activeMentor = s.student.studentMentorAssignments[0];
    const myEval = s.evaluations[0] ?? null;

    return {
      id: s.id,
      roomId: s.room.id,
      roomName: s.room.name,
      buildingLocation: s.room.buildingLocation,
      projectTitle: s.projectTitle,
      scheduledStartTime: s.scheduledStartTime.toISOString(),
      scheduledEndTime: s.scheduledEndTime.toISOString(),
      status: s.status,
      student: {
        id: s.student.id,
        name: s.student.name,
        email: s.student.email,
        identifier: s.student.identifier,
      },
      companyName: latestPlacement?.company.name ?? null,
      mentorName:
        activeMentor?.mentor.name ?? latestPlacement?.mentor?.name ?? null,
      myEvaluation: myEval
        ? {
            id: myEval.id,
            totalScore: myEval.totalScore,
            remarks: myEval.remarks,
            isFinalized: myEval.isFinalized,
            submittedAt: myEval.submittedAt
              ? myEval.submittedAt.toISOString()
              : null,
            scores: myEval.scores,
          }
        : null,
    };
  });
}

export async function getScheduleDeliverables(
  userId: string,
  scheduleId: string
): Promise<CandidateDeliverablesSummary> {
  const schedule = await prisma.defenseSchedule.findUnique({
    where: { id: scheduleId },
    include: {
      student: {
        select: {
          id: true,
          name: true,
          email: true,
          identifier: true,
          studentPlacements: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            include: {
              company: { select: { name: true } },
              mentor: { select: { name: true } },
              supervisor: { select: { name: true } },
              supervisorFinalReport: true,
              supervisorEvaluations: {
                where: { status: 'SUBMITTED' },
                select: { id: true },
              },
            },
          },
        },
      },
    },
  });

  if (!schedule) {
    throw new AppError('Defense schedule not found.', 404, 'NOT_FOUND');
  }

  await assertRoomAccess(userId, schedule.roomId);

  const placement = schedule.student.studentPlacements[0];
  const finalReport = placement?.supervisorFinalReport ?? null;

  return {
    scheduleId: schedule.id,
    projectTitle: schedule.projectTitle,
    status: schedule.status,
    student: {
      id: schedule.student.id,
      name: schedule.student.name,
      email: schedule.student.email,
      identifier: schedule.student.identifier,
    },
    companyName: placement?.company.name ?? null,
    mentorName: placement?.mentor?.name ?? null,
    supervisorName: placement?.supervisor?.name ?? null,
    deliverablesComplete: Boolean(
      finalReport && finalReport.status === 'SUBMITTED'
    ),
    supervisorFinalReport: finalReport
      ? {
          status: finalReport.status,
          submittedAt: finalReport.submittedAt
            ? finalReport.submittedAt.toISOString()
            : null,
          completionSummary: finalReport.completionSummary,
          recommendation: finalReport.recommendation,
        }
      : null,
    supervisorEvaluationsCount: placement?.supervisorEvaluations.length ?? 0,
  };
}

export async function updateCandidateAttendance(
  userId: string,
  scheduleId: string,
  dto: UpdateAttendanceDTO
) {
  const schedule = await prisma.defenseSchedule.findUnique({
    where: { id: scheduleId },
    select: { id: true, roomId: true, status: true },
  });

  if (!schedule) {
    throw new AppError('Defense schedule not found.', 404, 'NOT_FOUND');
  }

  await assertRoomAccess(userId, schedule.roomId);

  const statusMap = {
    PRESENT: schedule.status === 'EVALUATED' ? 'EVALUATED' : 'IN_PROGRESS',
    ABSENT: 'ABSENT',
    RESCHEDULED: 'RESCHEDULED',
  } as const;

  const updated = await prisma.defenseSchedule.update({
    where: { id: scheduleId },
    data: { status: statusMap[dto.attendanceStatus] },
    select: { id: true, status: true },
  });

  return updated;
}

export async function listActiveRubricCriteria() {
  return prisma.defenseRubricCriterion.findMany({
    where: { isActive: true },
    orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
  });
}

export async function submitDefenseEvaluation(
  userId: string,
  scheduleId: string,
  dto: SubmitEvaluationDTO
) {
  const schedule = await prisma.defenseSchedule.findUnique({
    where: { id: scheduleId },
    select: { id: true, roomId: true, studentId: true, status: true },
  });

  if (!schedule) {
    throw new AppError('Defense schedule not found.', 404, 'NOT_FOUND');
  }

  await assertRoomAccess(userId, schedule.roomId);

  // Conflict-of-interest safeguard: mentor cannot score their own mentee
  const [mentorAssignment, placementMentor] = await Promise.all([
    prisma.studentMentorAssignment.findFirst({
      where: {
        status: 'ACTIVE',
        studentId: schedule.studentId,
        mentorId: userId,
      },
      select: { id: true },
    }),
    prisma.placement.findFirst({
      where: {
        studentId: schedule.studentId,
        mentorId: userId,
      },
      select: { id: true },
    }),
  ]);

  if (mentorAssignment || placementMentor) {
    throw new AppError(
      'Academic mentors cannot evaluate their own assigned mentees.',
      403,
      'FORBIDDEN'
    );
  }

  if (schedule.status !== 'IN_PROGRESS' && schedule.status !== 'EVALUATED') {
    throw new AppError(
      'Candidate must be marked Present before entering evaluation scores.',
      422,
      'VALIDATION_ERROR'
    );
  }

  const existingEvaluation = await prisma.defenseEvaluation.findUnique({
    where: {
      scheduleId_evaluatorId: {
        scheduleId,
        evaluatorId: userId,
      },
    },
    select: { id: true, isFinalized: true },
  });

  if (existingEvaluation?.isFinalized) {
    throw new AppError(
      'This evaluation has been finalized and locked. Contact the Department Head to unlock it.',
      403,
      'FORBIDDEN'
    );
  }

  const activeCriteria = await prisma.defenseRubricCriterion.findMany({
    where: { isActive: true },
    select: { id: true, name: true, maxScore: true },
  });

  if (activeCriteria.length === 0) {
    throw new AppError(
      'No active department rubric criteria are configured.',
      422,
      'VALIDATION_ERROR'
    );
  }

  const criteriaMap = new Map(activeCriteria.map((c) => [c.id, c]));
  const seenCriteria = new Set<string>();

  for (const item of dto.scores) {
    const criterion = criteriaMap.get(item.criterionId);
    if (!criterion) {
      throw new AppError(
        `Invalid or inactive rubric criterion: ${item.criterionId}`,
        422,
        'VALIDATION_ERROR'
      );
    }
    if (seenCriteria.has(item.criterionId)) {
      throw new AppError(
        `Duplicate score entry for criterion: ${criterion.name}`,
        422,
        'VALIDATION_ERROR'
      );
    }
    if (item.score < 0 || item.score > criterion.maxScore) {
      throw new AppError(
        `Score for "${criterion.name}" must be between 0 and ${criterion.maxScore}.`,
        422,
        'VALIDATION_ERROR'
      );
    }
    seenCriteria.add(item.criterionId);
  }

  if (dto.isFinalized && seenCriteria.size !== activeCriteria.length) {
    throw new AppError(
      'All active rubric criteria must be scored before finalizing the evaluation.',
      422,
      'VALIDATION_ERROR'
    );
  }

  const totalScore = dto.scores.reduce((sum, item) => sum + item.score, 0);
  const submittedAt = dto.isFinalized ? new Date() : null;

  const saved = await prisma.$transaction(async (tx: TxClient) => {
    const evaluation = await tx.defenseEvaluation.upsert({
      where: {
        scheduleId_evaluatorId: {
          scheduleId,
          evaluatorId: userId,
        },
      },
      create: {
        scheduleId,
        evaluatorId: userId,
        totalScore,
        remarks: dto.remarks ?? null,
        isFinalized: dto.isFinalized,
        submittedAt,
      },
      update: {
        totalScore,
        remarks: dto.remarks ?? null,
        isFinalized: dto.isFinalized,
        submittedAt,
      },
    });

    await tx.defenseEvaluationScore.deleteMany({
      where: { evaluationId: evaluation.id },
    });

    await tx.defenseEvaluationScore.createMany({
      data: dto.scores.map((s) => ({
        evaluationId: evaluation.id,
        criterionId: s.criterionId,
        score: s.score,
      })),
    });

    if (dto.isFinalized) {
      await tx.defenseSchedule.update({
        where: { id: scheduleId },
        data: { status: 'EVALUATED' },
      });
    }

    return evaluation;
  });

  if (dto.isFinalized) {
    const placement = await prisma.placement.findFirst({
      where: { studentId: schedule.studentId },
      orderBy: { createdAt: 'desc' },
      select: { id: true },
    });
    if (placement) {
      await tryAutoConsolidateAndPublishGrade(placement.id);
    }
  }

  return {
    id: saved.id,
    scheduleId: saved.scheduleId,
    totalScore: saved.totalScore,
    remarks: saved.remarks,
    isFinalized: saved.isFinalized,
    submittedAt: saved.submittedAt ? saved.submittedAt.toISOString() : null,
  };
}
