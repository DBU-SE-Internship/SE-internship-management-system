import type { Prisma } from '@prisma/client';
import { prisma } from '../../../config/prisma';
import { AppError } from '../../../shared/utils/AppError';
import type {
  DepartmentalMarkComponentDTO,
  StudentDefenseEvaluationDTO,
  StudentDepartmentalGradeDTO,
  StudentGradesOverviewDTO,
  StudentLiveGradeProgressDTO,
} from '../types';

const defenseEvaluationInclude = {
  evaluator: {
    select: {
      id: true,
      name: true,
    },
  },
  schedule: {
    select: {
      id: true,
      studentId: true,
      projectTitle: true,
      status: true,
      scheduledStartTime: true,
      room: {
        select: {
          name: true,
          panelMembers: {
            select: {
              userId: true,
              panelRole: true,
            },
          },
        },
      },
    },
  },
  scores: {
    include: {
      criterion: {
        select: {
          id: true,
          name: true,
          description: true,
          maxScore: true,
          displayOrder: true,
        },
      },
    },
  },
} satisfies Prisma.DefenseEvaluationInclude;

type DefenseEvaluationWithRelations = Prisma.DefenseEvaluationGetPayload<{
  include: typeof defenseEvaluationInclude;
}>;

const departmentalGradeInclude = {
  placement: {
    select: {
      academicYear: true,
      company: {
        select: {
          name: true,
        },
      },
    },
  },
  publishedBy: {
    select: {
      id: true,
      name: true,
    },
  },
} satisfies Prisma.DepartmentalGradeInclude;

type DepartmentalGradeWithRelations = Prisma.DepartmentalGradeGetPayload<{
  include: typeof departmentalGradeInclude;
}>;

const PANEL_ROLE_LABELS: Record<string, string> = {
  CHAIR: 'Defense Committee Chair',
  SECRETARY: 'Defense Committee Secretary',
  MEMBER: 'Defense Committee Member',
};

function mapDefenseEvaluationToDTO(
  evaluation: DefenseEvaluationWithRelations
): StudentDefenseEvaluationDTO {
  const panelMember = evaluation.schedule.room.panelMembers.find(
    (member) => member.userId === evaluation.evaluatorId
  );
  const evaluatorRoleLabel = panelMember
    ? PANEL_ROLE_LABELS[panelMember.panelRole] ?? 'Defense Committee Member'
    : 'Defense Committee Evaluator';

  const sortedScores = [...evaluation.scores].sort(
    (a, b) => a.criterion.displayOrder - b.criterion.displayOrder
  );

  const totalMaxScore = Number(
    sortedScores
      .reduce((sum, item) => sum + item.criterion.maxScore, 0)
      .toFixed(2)
  );

  return {
    id: evaluation.id,
    scheduleId: evaluation.scheduleId,
    projectTitle: evaluation.schedule.projectTitle,
    defenseStatus: evaluation.schedule.status,
    defenseDate: evaluation.schedule.scheduledStartTime.toISOString(),
    roomName: evaluation.schedule.room.name,
    evaluatorId: evaluation.evaluatorId,
    evaluatorName: evaluation.evaluator.name,
    evaluatorRoleLabel,
    totalScore: Number(evaluation.totalScore.toFixed(2)),
    totalMaxScore,
    remarks: evaluation.remarks,
    isFinalized: evaluation.isFinalized,
    submittedAt: evaluation.submittedAt
      ? evaluation.submittedAt.toISOString()
      : null,
    criterionScores: sortedScores.map((item) => ({
      criterionId: item.criterionId,
      criterionName: item.criterion.name,
      description: item.criterion.description,
      score: Number(item.score.toFixed(2)),
      maxScore: Number(item.criterion.maxScore.toFixed(2)),
    })),
  };
}

function mapDepartmentalGradeToDTO(
  grade: DepartmentalGradeWithRelations
): StudentDepartmentalGradeDTO {
  const percentage =
    grade.totalMaxScore > 0
      ? Number(((grade.totalScore / grade.totalMaxScore) * 100).toFixed(2))
      : 0;

  const components: DepartmentalMarkComponentDTO[] = [
    {
      key: 'SUPERVISOR',
      label: 'Industry Supervisor Evaluation',
      score:
        grade.supervisorScore !== null
          ? Number(grade.supervisorScore.toFixed(2))
          : null,
      maxScore:
        grade.supervisorMaxScore !== null
          ? Number(grade.supervisorMaxScore.toFixed(2))
          : null,
    },
    {
      key: 'MENTOR',
      label: 'Academic Mentor Evaluation',
      score:
        grade.mentorScore !== null
          ? Number(grade.mentorScore.toFixed(2))
          : null,
      maxScore:
        grade.mentorMaxScore !== null
          ? Number(grade.mentorMaxScore.toFixed(2))
          : null,
    },
    {
      key: 'DEFENSE',
      label: 'Defense Committee Evaluation',
      score:
        grade.defenseScore !== null
          ? Number(grade.defenseScore.toFixed(2))
          : null,
      maxScore:
        grade.defenseMaxScore !== null
          ? Number(grade.defenseMaxScore.toFixed(2))
          : null,
    },
  ];

  return {
    id: grade.id,
    placementId: grade.placementId,
    academicYear: grade.placement.academicYear,
    companyName: grade.placement.company.name,
    totalScore: Number(grade.totalScore.toFixed(2)),
    totalMaxScore: Number(grade.totalMaxScore.toFixed(2)),
    percentage,
    letterGrade: grade.letterGrade,
    remarks: grade.remarks,
    isPublished: grade.isPublished,
    publishedAt: grade.publishedAt ? grade.publishedAt.toISOString() : null,
    publisherName: grade.publishedBy?.name ?? 'Automatic Consolidation',
    components,
  };
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

async function resolveStudentWeights(academicYear?: string | null): Promise<{
  supervisorWeight: number;
  mentorWeight: number;
  defenseWeight: number;
}> {
  if (academicYear) {
    const yearConfig = await prisma.gradingWeightConfig.findFirst({
      where: { academicYear, isActive: true },
      select: { supervisorWeight: true, mentorWeight: true, defenseWeight: true },
    });
    if (yearConfig) {
      return yearConfig;
    }
  }

  const globalConfig = await prisma.gradingWeightConfig.findFirst({
    where: { academicYear: null, isActive: true },
    orderBy: { updatedAt: 'desc' },
    select: { supervisorWeight: true, mentorWeight: true, defenseWeight: true },
  });
  if (globalConfig) {
    return globalConfig;
  }

  return { supervisorWeight: 50, mentorWeight: 25, defenseWeight: 25 };
}

export async function getStudentLiveGradeProgress(
  studentId: string,
  preloadedDefenseEvaluations?: StudentDefenseEvaluationDTO[]
): Promise<StudentLiveGradeProgressDTO | null> {
  const placement = await prisma.placement.findFirst({
    where: { studentId },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      academicYear: true,
      company: { select: { name: true } },
      supervisorEvaluations: {
        where: { status: 'SUBMITTED' },
        orderBy: { submittedAt: 'desc' },
        take: 1,
        select: { totalAwardedScore: true, totalMaxScore: true },
      },
      mentorEvaluation: {
        select: { status: true, awardedScore: true, maxScore: true },
      },
    },
  });

  const [weights, defenseEvaluations] = await Promise.all([
    resolveStudentWeights(placement?.academicYear),
    preloadedDefenseEvaluations
      ? Promise.resolve(preloadedDefenseEvaluations)
      : listStudentFinalizedDefenseEvaluations(studentId),
  ]);

  const supEval = placement?.supervisorEvaluations[0] ?? null;
  const supervisorScore =
    supEval && supEval.totalMaxScore > 0
      ? round2(
          (supEval.totalAwardedScore / supEval.totalMaxScore) *
            weights.supervisorWeight
        )
      : null;

  const mentorEval =
    placement?.mentorEvaluation?.status === 'SUBMITTED'
      ? placement.mentorEvaluation
      : null;
  const mentorScore =
    mentorEval && mentorEval.maxScore > 0
      ? round2((mentorEval.awardedScore / mentorEval.maxScore) * weights.mentorWeight)
      : null;

  const validDefenseRatios = defenseEvaluations
    .map((ev) => (ev.totalMaxScore > 0 ? ev.totalScore / ev.totalMaxScore : null))
    .filter((ratio): ratio is number => ratio !== null);
  const defenseScore =
    validDefenseRatios.length > 0
      ? round2(
          (validDefenseRatios.reduce((sum, r) => sum + r, 0) /
            validDefenseRatios.length) *
            weights.defenseWeight
        )
      : null;

  const components: DepartmentalMarkComponentDTO[] = [
    {
      key: 'SUPERVISOR',
      label: 'Industry Supervisor Evaluation',
      score: supervisorScore,
      maxScore: weights.supervisorWeight,
    },
    {
      key: 'MENTOR',
      label: 'Academic Mentor Evaluation',
      score: mentorScore,
      maxScore: weights.mentorWeight,
    },
    {
      key: 'DEFENSE',
      label: 'Defense Committee Evaluation',
      score: defenseScore,
      maxScore: weights.defenseWeight,
    },
  ];

  const submitted = components.filter((c) => c.score !== null);
  const partialScore = round2(
    submitted.reduce((sum, c) => sum + (c.score ?? 0), 0)
  );
  const partialMaxScore = round2(
    submitted.reduce((sum, c) => sum + (c.maxScore ?? 0), 0)
  );
  const totalMaxScore = round2(
    weights.supervisorWeight + weights.mentorWeight + weights.defenseWeight
  );

  return {
    placementId: placement?.id ?? null,
    academicYear: placement?.academicYear ?? null,
    companyName: placement?.company.name ?? null,
    submittedComponentsCount: submitted.length,
    totalComponentsCount: 3,
    partialScore,
    partialMaxScore,
    totalMaxScore,
    isComplete: submitted.length === 3,
    components,
  };
}

export async function listStudentFinalizedDefenseEvaluations(
  studentId: string
): Promise<StudentDefenseEvaluationDTO[]> {
  const evaluations = await prisma.defenseEvaluation.findMany({
    where: {
      isFinalized: true,
      schedule: {
        is: {
          studentId,
        },
      },
    },
    include: defenseEvaluationInclude,
    orderBy: [{ submittedAt: 'desc' }, { createdAt: 'desc' }],
  });

  return evaluations.map(mapDefenseEvaluationToDTO);
}

export async function getStudentFinalizedEvaluationById(
  studentId: string,
  evaluationId: string
): Promise<StudentDefenseEvaluationDTO> {
  const evaluation = await prisma.defenseEvaluation.findUnique({
    where: { id: evaluationId },
    include: defenseEvaluationInclude,
  });

  if (!evaluation) {
    throw new AppError('Defense evaluation not found.', 404, 'NOT_FOUND');
  }

  if (evaluation.schedule.studentId !== studentId) {
    throw new AppError(
      'You are not authorized to access another student’s evaluation results.',
      403,
      'FORBIDDEN'
    );
  }

  if (!evaluation.isFinalized) {
    throw new AppError(
      'This evaluation result is not available.',
      403,
      'FORBIDDEN'
    );
  }

  return mapDefenseEvaluationToDTO(evaluation);
}

export async function getStudentPublishedDepartmentalGrade(
  studentId: string
): Promise<StudentDepartmentalGradeDTO | null> {
  const grade = await prisma.departmentalGrade.findFirst({
    where: {
      studentId,
      isPublished: true,
    },
    include: departmentalGradeInclude,
    orderBy: [{ publishedAt: 'desc' }, { updatedAt: 'desc' }],
  });

  return grade ? mapDepartmentalGradeToDTO(grade) : null;
}

export async function getStudentPublishedDepartmentalGradeById(
  studentId: string,
  gradeId: string
): Promise<StudentDepartmentalGradeDTO> {
  const grade = await prisma.departmentalGrade.findUnique({
    where: { id: gradeId },
    include: departmentalGradeInclude,
  });

  if (!grade) {
    throw new AppError('Departmental grade record not found.', 404, 'NOT_FOUND');
  }

  if (grade.studentId !== studentId) {
    throw new AppError(
      'You are not authorized to access another student’s departmental marks.',
      403,
      'FORBIDDEN'
    );
  }

  if (!grade.isPublished) {
    throw new AppError(
      'This departmental grade record is not available.',
      403,
      'FORBIDDEN'
    );
  }

  return mapDepartmentalGradeToDTO(grade);
}

export async function getStudentGradesOverview(
  studentId: string
): Promise<StudentGradesOverviewDTO> {
  const [finalizedEvaluations, departmentalGrade] = await Promise.all([
    listStudentFinalizedDefenseEvaluations(studentId),
    getStudentPublishedDepartmentalGrade(studentId),
  ]);

  const liveProgress = await getStudentLiveGradeProgress(
    studentId,
    finalizedEvaluations
  );

  return {
    finalizedEvaluations,
    departmentalGrade,
    liveProgress,
    isDepartmentalResultPublished: departmentalGrade !== null,
    hasFinalizedEvaluations: finalizedEvaluations.length > 0,
  };
}
