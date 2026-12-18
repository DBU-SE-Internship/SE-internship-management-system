import { prisma } from '../../config/prisma';
import { AppError } from '../../shared/utils/AppError';
import type {
  DepartmentalConsolidationItemDTO,
  GradingWeightConfigDTO,
  MentorEvaluationPlacementDTO,
} from './grading.types';
import type {
  CalculateDepartmentalGradeDTO,
  UpdateGradingWeightsDTO,
  UpsertMentorEvaluationDTO,
} from './grading.validation';

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function computeLetterGrade(totalScore: number): string {
  if (totalScore >= 90) return 'A+';
  if (totalScore >= 85) return 'A';
  if (totalScore >= 80) return 'A-';
  if (totalScore >= 75) return 'B+';
  if (totalScore >= 70) return 'B';
  if (totalScore >= 65) return 'B-';
  if (totalScore >= 60) return 'C+';
  if (totalScore >= 50) return 'C';
  if (totalScore >= 45) return 'C-';
  if (totalScore >= 40) return 'D';
  return 'F';
}

export async function getActiveGradingWeights(
  academicYear?: string
): Promise<GradingWeightConfigDTO> {
  if (academicYear) {
    const yearConfig = await prisma.gradingWeightConfig.findFirst({
      where: { academicYear, isActive: true },
    });
    if (yearConfig) {
      return {
        id: yearConfig.id,
        academicYear: yearConfig.academicYear,
        mentorWeight: yearConfig.mentorWeight,
        defenseWeight: yearConfig.defenseWeight,
        supervisorWeight: yearConfig.supervisorWeight,
        isActive: yearConfig.isActive,
        updatedAt: yearConfig.updatedAt.toISOString(),
      };
    }
  }

  const globalConfig = await prisma.gradingWeightConfig.findFirst({
    where: { academicYear: null, isActive: true },
    orderBy: { updatedAt: 'desc' },
  });

  if (globalConfig) {
    return {
      id: globalConfig.id,
      academicYear: globalConfig.academicYear,
      mentorWeight: globalConfig.mentorWeight,
      defenseWeight: globalConfig.defenseWeight,
      supervisorWeight: globalConfig.supervisorWeight,
      isActive: globalConfig.isActive,
      updatedAt: globalConfig.updatedAt.toISOString(),
    };
  }

  return {
    id: null,
    academicYear: null,
    mentorWeight: 25,
    defenseWeight: 25,
    supervisorWeight: 50,
    isActive: true,
    updatedAt: null,
  };
}

export async function upsertGradingWeights(
  dto: UpdateGradingWeightsDTO,
  updatedById: string
): Promise<GradingWeightConfigDTO> {
  if (dto.academicYear) {
    const saved = await prisma.gradingWeightConfig.upsert({
      where: { academicYear: dto.academicYear },
      create: {
        academicYear: dto.academicYear,
        mentorWeight: dto.mentorWeight,
        defenseWeight: dto.defenseWeight,
        supervisorWeight: dto.supervisorWeight,
        isActive: true,
        updatedById,
      },
      update: {
        mentorWeight: dto.mentorWeight,
        defenseWeight: dto.defenseWeight,
        supervisorWeight: dto.supervisorWeight,
        isActive: true,
        updatedById,
      },
    });

    return {
      id: saved.id,
      academicYear: saved.academicYear,
      mentorWeight: saved.mentorWeight,
      defenseWeight: saved.defenseWeight,
      supervisorWeight: saved.supervisorWeight,
      isActive: saved.isActive,
      updatedAt: saved.updatedAt.toISOString(),
    };
  }

  const existingGlobal = await prisma.gradingWeightConfig.findFirst({
    where: { academicYear: null },
    select: { id: true },
  });

  const saved = existingGlobal
    ? await prisma.gradingWeightConfig.update({
        where: { id: existingGlobal.id },
        data: {
          mentorWeight: dto.mentorWeight,
          defenseWeight: dto.defenseWeight,
          supervisorWeight: dto.supervisorWeight,
          isActive: true,
          updatedById,
        },
      })
    : await prisma.gradingWeightConfig.create({
        data: {
          academicYear: null,
          mentorWeight: dto.mentorWeight,
          defenseWeight: dto.defenseWeight,
          supervisorWeight: dto.supervisorWeight,
          isActive: true,
          updatedById,
        },
      });

  return {
    id: saved.id,
    academicYear: saved.academicYear,
    mentorWeight: saved.mentorWeight,
    defenseWeight: saved.defenseWeight,
    supervisorWeight: saved.supervisorWeight,
    isActive: saved.isActive,
    updatedAt: saved.updatedAt.toISOString(),
  };
}

export async function listMentorEvaluations(
  mentorId: string
): Promise<MentorEvaluationPlacementDTO[]> {
  const placements = await prisma.placement.findMany({
    where: { mentorId },
    orderBy: { createdAt: 'desc' },
    include: {
      student: {
        select: { id: true, name: true, email: true, identifier: true },
      },
      company: {
        select: { name: true },
      },
      mentorEvaluation: true,
    },
  });

  return placements.map((p) => ({
    placementId: p.id,
    academicYear: p.academicYear,
    student: p.student,
    companyName: p.company.name,
    evaluation: p.mentorEvaluation
      ? {
          id: p.mentorEvaluation.id,
          awardedScore: p.mentorEvaluation.awardedScore,
          maxScore: p.mentorEvaluation.maxScore,
          comment: p.mentorEvaluation.comment,
          status: p.mentorEvaluation.status,
          submittedAt: p.mentorEvaluation.submittedAt
            ? p.mentorEvaluation.submittedAt.toISOString()
            : null,
        }
      : null,
  }));
}

export async function upsertMentorEvaluation(
  mentorId: string,
  placementId: string,
  dto: UpsertMentorEvaluationDTO
) {
  const placement = await prisma.placement.findUnique({
    where: { id: placementId },
    select: {
      id: true,
      mentorId: true,
      studentId: true,
      mentorEvaluation: {
        select: { id: true, status: true },
      },
    },
  });

  if (!placement) {
    throw new AppError('Placement not found.', 404, 'NOT_FOUND');
  }

  if (placement.mentorId !== mentorId) {
    throw new AppError(
      'You are not the assigned academic mentor for this placement.',
      403,
      'FORBIDDEN'
    );
  }

  if (placement.mentorEvaluation?.status === 'SUBMITTED') {
    throw new AppError(
      'This mentor evaluation has already been submitted and locked.',
      403,
      'FORBIDDEN'
    );
  }

  const status = dto.submit ? 'SUBMITTED' : 'DRAFT';
  const submittedAt = dto.submit ? new Date() : null;

  const saved = await prisma.mentorEvaluation.upsert({
    where: { placementId },
    create: {
      placementId,
      mentorId,
      studentId: placement.studentId,
      awardedScore: dto.awardedScore,
      maxScore: dto.maxScore,
      comment: dto.comment ?? null,
      status,
      submittedAt,
    },
    update: {
      awardedScore: dto.awardedScore,
      maxScore: dto.maxScore,
      comment: dto.comment ?? null,
      status,
      submittedAt,
    },
  });

  if (dto.submit) {
    await tryAutoConsolidateAndPublishGrade(placementId);
  }

  return {
    id: saved.id,
    placementId: saved.placementId,
    awardedScore: saved.awardedScore,
    maxScore: saved.maxScore,
    comment: saved.comment,
    status: saved.status,
    submittedAt: saved.submittedAt ? saved.submittedAt.toISOString() : null,
  };
}

export async function listDepartmentalConsolidation(): Promise<
  DepartmentalConsolidationItemDTO[]
> {
  const [placements, activeRubric, finalizedDefenseEvals] = await Promise.all([
    prisma.placement.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        student: {
          select: { id: true, name: true, email: true, identifier: true },
        },
        company: { select: { name: true } },
        mentor: { select: { name: true } },
        supervisor: { select: { name: true } },
        supervisorEvaluations: {
          where: { status: 'SUBMITTED' },
          orderBy: { submittedAt: 'desc' },
          take: 1,
        },
        mentorEvaluation: true,
        departmentalGrade: true,
      },
    }),
    prisma.defenseRubricCriterion.findMany({
      where: { isActive: true },
      select: { maxScore: true },
    }),
    prisma.defenseEvaluation.findMany({
      where: { isFinalized: true },
      select: {
        totalScore: true,
        schedule: { select: { studentId: true } },
        scores: {
          select: {
            criterion: { select: { maxScore: true } },
          },
        },
      },
    }),
  ]);

  const activeRubricMax = activeRubric.reduce((sum, c) => sum + c.maxScore, 0);
  const defenseByStudent = new Map<
    string,
    Array<{ totalScore: number; maxScore: number }>
  >();
  for (const ev of finalizedDefenseEvals) {
    const evalMax =
      ev.scores.length > 0
        ? ev.scores.reduce((sum, s) => sum + s.criterion.maxScore, 0)
        : activeRubricMax;
    const list = defenseByStudent.get(ev.schedule.studentId) ?? [];
    list.push({ totalScore: ev.totalScore, maxScore: evalMax });
    defenseByStudent.set(ev.schedule.studentId, list);
  }

  return placements.map((p) => {
    const supEval = p.supervisorEvaluations[0] ?? null;
    const mentorEval =
      p.mentorEvaluation?.status === 'SUBMITTED' ? p.mentorEvaluation : null;
    const defEntries = defenseByStudent.get(p.studentId) ?? [];
    const defenseAvg =
      defEntries.length > 0
        ? round2(
            defEntries.reduce((s, v) => s + v.totalScore, 0) / defEntries.length
          )
        : null;
    const defenseMax =
      defEntries.length > 0
        ? round2(
            defEntries.reduce((s, v) => s + v.maxScore, 0) / defEntries.length
          )
        : activeRubricMax > 0
          ? activeRubricMax
          : null;

    const supervisorReady = Boolean(supEval && supEval.totalMaxScore > 0);
    const mentorReady = Boolean(mentorEval && mentorEval.maxScore > 0);
    const defenseReady = Boolean(
      defEntries.length > 0 && defenseMax !== null && defenseMax > 0
    );

    return {
      placementId: p.id,
      academicYear: p.academicYear,
      student: p.student,
      companyName: p.company.name,
      mentorName: p.mentor?.name ?? null,
      supervisorName: p.supervisor?.name ?? null,
      readiness: {
        supervisorReady,
        mentorReady,
        defenseReady,
        allReady: supervisorReady && mentorReady && defenseReady,
      },
      rawScores: {
        supervisorAwarded: supEval?.totalAwardedScore ?? null,
        supervisorMax: supEval?.totalMaxScore ?? null,
        mentorAwarded: mentorEval?.awardedScore ?? null,
        mentorMax: mentorEval?.maxScore ?? null,
        defenseAverage: defenseAvg,
        defenseMax,
        defenseEvaluatorsCount: defEntries.length,
      },
      departmentalGrade: p.departmentalGrade
        ? {
            id: p.departmentalGrade.id,
            supervisorScore: p.departmentalGrade.supervisorScore,
            supervisorMaxScore: p.departmentalGrade.supervisorMaxScore,
            mentorScore: p.departmentalGrade.mentorScore,
            mentorMaxScore: p.departmentalGrade.mentorMaxScore,
            defenseScore: p.departmentalGrade.defenseScore,
            defenseMaxScore: p.departmentalGrade.defenseMaxScore,
            totalScore: p.departmentalGrade.totalScore,
            totalMaxScore: p.departmentalGrade.totalMaxScore,
            letterGrade: p.departmentalGrade.letterGrade,
            remarks: p.departmentalGrade.remarks,
            isPublished: p.departmentalGrade.isPublished,
            publishedAt: p.departmentalGrade.publishedAt
              ? p.departmentalGrade.publishedAt.toISOString()
              : null,
          }
        : null,
    };
  });
}

async function loadPlacementEvaluationInputs(placementId: string) {
  const placement = await prisma.placement.findUnique({
    where: { id: placementId },
    include: {
      supervisorEvaluations: {
        where: { status: 'SUBMITTED' },
        orderBy: { submittedAt: 'desc' },
        take: 1,
      },
      mentorEvaluation: true,
      departmentalGrade: true,
    },
  });

  if (!placement) {
    return null;
  }

  const [weights, activeRubric, finalizedDefenseEvals] = await Promise.all([
    getActiveGradingWeights(placement.academicYear),
    prisma.defenseRubricCriterion.findMany({
      where: { isActive: true },
      select: { maxScore: true },
    }),
    prisma.defenseEvaluation.findMany({
      where: {
        isFinalized: true,
        schedule: { studentId: placement.studentId },
      },
      select: {
        totalScore: true,
        scores: {
          select: {
            criterion: { select: { maxScore: true } },
          },
        },
      },
    }),
  ]);

  const supEval = placement.supervisorEvaluations[0] ?? null;
  const mentorEval =
    placement.mentorEvaluation?.status === 'SUBMITTED'
      ? placement.mentorEvaluation
      : null;
  const activeRubricMax = activeRubric.reduce((sum, c) => sum + c.maxScore, 0);

  const normalizedDefenseRatios = finalizedDefenseEvals
    .map((ev) => {
      const evalMax =
        ev.scores.length > 0
          ? ev.scores.reduce((sum, s) => sum + s.criterion.maxScore, 0)
          : activeRubricMax;
      return evalMax > 0 ? ev.totalScore / evalMax : null;
    })
    .filter((r): r is number => r !== null);

  const missing: string[] = [];
  if (!supEval || supEval.totalMaxScore <= 0) {
    missing.push('Submitted Supervisor Evaluation');
  }
  if (!mentorEval || mentorEval.maxScore <= 0) {
    missing.push('Submitted Mentor Evaluation');
  }
  if (normalizedDefenseRatios.length === 0) {
    missing.push('Finalized Defense Evaluation');
  }

  if (missing.length > 0) {
    return {
      placement,
      weights,
      ready: false as const,
      missing,
      scores: null,
    };
  }

  const supervisorScore = round2(
    (supEval!.totalAwardedScore / supEval!.totalMaxScore) *
      weights.supervisorWeight
  );
  const mentorScore = round2(
    (mentorEval!.awardedScore / mentorEval!.maxScore) * weights.mentorWeight
  );
  const avgDefenseRatio =
    normalizedDefenseRatios.reduce((sum, r) => sum + r, 0) /
    normalizedDefenseRatios.length;
  const defenseScore = round2(avgDefenseRatio * weights.defenseWeight);
  const totalScore = round2(supervisorScore + mentorScore + defenseScore);
  const letterGrade = computeLetterGrade(totalScore);

  return {
    placement,
    weights,
    ready: true as const,
    missing: [],
    scores: {
      supervisorScore,
      supervisorMaxScore: weights.supervisorWeight,
      mentorScore,
      mentorMaxScore: weights.mentorWeight,
      defenseScore,
      defenseMaxScore: weights.defenseWeight,
      totalScore,
      totalMaxScore: 100,
      letterGrade,
    },
  };
}

/**
 * Automatically computes and publishes a student's DepartmentalGrade once all
 * three evaluation sources (Supervisor, Mentor, Defense Committee) are ready.
 */
export async function tryAutoConsolidateAndPublishGrade(
  placementId: string
): Promise<boolean> {
  const inputs = await loadPlacementEvaluationInputs(placementId);
  if (!inputs || !inputs.ready || !inputs.scores) {
    return false;
  }

  if (inputs.placement.departmentalGrade?.isPublished) {
    return true;
  }

  const now = new Date();
  const saved = await prisma.departmentalGrade.upsert({
    where: { placementId },
    create: {
      placementId,
      studentId: inputs.placement.studentId,
      ...inputs.scores,
      remarks: null,
      isPublished: true,
      publishedAt: now,
    },
    update: {
      ...inputs.scores,
      isPublished: true,
      publishedAt: now,
    },
  });

  await prisma.notification.create({
    data: {
      recipientId: inputs.placement.studentId,
      title: 'Final Internship Grade Published',
      message: `Your final internship grade (${saved.totalScore}/100, ${saved.letterGrade}) has been finalized automatically.`,
      type: 'SYSTEM',
      entityType: 'DepartmentalGrade',
      entityId: saved.id,
    },
  });

  return true;
}

export async function calculateAndUpsertDepartmentalGrade(
  placementId: string,
  dto: CalculateDepartmentalGradeDTO
) {
  const inputs = await loadPlacementEvaluationInputs(placementId);

  if (!inputs) {
    throw new AppError('Placement not found.', 404, 'NOT_FOUND');
  }

  if (inputs.placement.departmentalGrade?.isPublished) {
    throw new AppError(
      'This departmental grade is already published. Unpublish it before recalculating.',
      409,
      'CONFLICT'
    );
  }

  if (!inputs.ready || !inputs.scores) {
    throw new AppError(
      `Cannot calculate final grade. Missing: ${inputs.missing.join(', ')}.`,
      422,
      'VALIDATION_ERROR'
    );
  }

  const saved = await prisma.departmentalGrade.upsert({
    where: { placementId },
    create: {
      placementId,
      studentId: inputs.placement.studentId,
      ...inputs.scores,
      remarks: dto.remarks ?? null,
    },
    update: {
      ...inputs.scores,
      remarks: dto.remarks ?? inputs.placement.departmentalGrade?.remarks ?? null,
    },
  });

  return {
    id: saved.id,
    placementId: saved.placementId,
    supervisorScore: saved.supervisorScore,
    supervisorMaxScore: saved.supervisorMaxScore,
    mentorScore: saved.mentorScore,
    mentorMaxScore: saved.mentorMaxScore,
    defenseScore: saved.defenseScore,
    defenseMaxScore: saved.defenseMaxScore,
    totalScore: saved.totalScore,
    totalMaxScore: saved.totalMaxScore,
    letterGrade: saved.letterGrade,
    remarks: saved.remarks,
    isPublished: saved.isPublished,
  };
}

export async function publishDepartmentalGrade(
  gradeId: string,
  publisherId: string
) {
  const existing = await prisma.departmentalGrade.findUnique({
    where: { id: gradeId },
    select: { id: true, studentId: true, totalScore: true, letterGrade: true },
  });

  if (!existing) {
    throw new AppError('Departmental grade not found.', 404, 'NOT_FOUND');
  }

  const updated = await prisma.departmentalGrade.update({
    where: { id: gradeId },
    data: {
      isPublished: true,
      publishedAt: new Date(),
      publishedById: publisherId,
    },
  });

  await prisma.notification.create({
    data: {
      recipientId: existing.studentId,
      title: 'Final Internship Grade Published',
      message: `Your final departmental internship grade (${existing.totalScore}/100${
        existing.letterGrade ? `, ${existing.letterGrade}` : ''
      }) has been published.`,
      type: 'SYSTEM',
      entityType: 'DepartmentalGrade',
      entityId: existing.id,
    },
  });

  return {
    id: updated.id,
    isPublished: updated.isPublished,
    publishedAt: updated.publishedAt ? updated.publishedAt.toISOString() : null,
  };
}

export async function unpublishDepartmentalGrade(gradeId: string) {
  const existing = await prisma.departmentalGrade.findUnique({
    where: { id: gradeId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError('Departmental grade not found.', 404, 'NOT_FOUND');
  }

  const updated = await prisma.departmentalGrade.update({
    where: { id: gradeId },
    data: {
      isPublished: false,
      publishedAt: null,
      publishedById: null,
    },
  });

  return {
    id: updated.id,
    isPublished: updated.isPublished,
  };
}
