import { prisma } from '../../config/prisma';
import { AppError } from '../../shared/utils/AppError';
import type { MentorEvaluationSummaryDTO } from './mentor.types';
import type { SaveMentorEvaluationDTO } from './mentor.validation';

export async function upsertMentorEvaluation(
  mentorId: string,
  studentId: string,
  dto: SaveMentorEvaluationDTO
): Promise<MentorEvaluationSummaryDTO> {
  const placement = await prisma.placement.findFirst({
    where: { mentorId, studentId },
    select: { id: true, studentId: true },
  });

  if (!placement) {
    throw new AppError(
      'Assigned student placement not found.',
      404,
      'NOT_FOUND'
    );
  }

  const existing = await prisma.mentorEvaluation.findUnique({
    where: { placementId: placement.id },
  });

  if (existing && existing.status === 'SUBMITTED') {
    throw new AppError(
      'This evaluation has already been submitted to the Department Head and is locked.',
      400,
      'INVALID_STATE'
    );
  }

  const isSubmit = dto.action === 'SUBMIT';
  const saved = await prisma.mentorEvaluation.upsert({
    where: { placementId: placement.id },
    create: {
      placementId: placement.id,
      mentorId,
      studentId: placement.studentId,
      awardedScore: dto.awardedScore,
      maxScore: 25,
      comment: dto.comment?.trim() || null,
      status: isSubmit ? 'SUBMITTED' : 'DRAFT',
      submittedAt: isSubmit ? new Date() : null,
    },
    update: {
      awardedScore: dto.awardedScore,
      maxScore: 25,
      comment: dto.comment?.trim() || null,
      status: isSubmit ? 'SUBMITTED' : 'DRAFT',
      submittedAt: isSubmit ? new Date() : null,
    },
  });

  return {
    id: saved.id,
    placementId: saved.placementId,
    studentId: saved.studentId,
    awardedScore: saved.awardedScore,
    maxScore: saved.maxScore,
    comment: saved.comment,
    status: saved.status,
    submittedAt: saved.submittedAt ? saved.submittedAt.toISOString() : null,
  };
}
