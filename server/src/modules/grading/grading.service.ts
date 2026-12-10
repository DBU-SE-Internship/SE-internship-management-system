import { prisma } from '../../config/prisma';
import { AppError } from '../../shared/utils/AppError';
import type {
  GradingWeightConfigDTO,
  MentorEvaluationPlacementDTO,
} from './grading.types';
import type {
  UpdateGradingWeightsDTO,
  UpsertMentorEvaluationDTO,
} from './grading.validation';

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
