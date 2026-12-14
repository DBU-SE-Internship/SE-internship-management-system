import { z } from 'zod';

function weightSchema(label: string) {
  return z
    .number()
    .finite()
    .min(0, `${label} weight cannot be negative.`)
    .max(100, `${label} weight cannot exceed 100.`)
    .optional();
}

function directScoreSchema(label: string) {
  return z
    .number()
    .finite()
    .min(0, `${label} score cannot be negative.`)
    .max(100, `${label} score cannot exceed 100.`)
    .nullable()
    .optional();
}

const evaluationActionSchema = z
  .object({
    comment: z
      .string()
      .trim()
      .max(2000, 'Evaluation comment must not exceed 2000 characters.')
      .nullable()
      .optional(),
    finalProjectWeight: weightSchema('Final Project'),
    dailyContributionsWeight: weightSchema('Daily Contributions'),
    attendanceWeight: weightSchema('Attendance'),
    finalProjectScore: directScoreSchema('Final Project'),
    dailyContributionsScore: directScoreSchema('Daily Contributions'),
    attendanceScore: directScoreSchema('Attendance'),
  })
  .strict();

export const saveEvaluationDraftSchema = evaluationActionSchema;
export const submitEvaluationSchema = evaluationActionSchema;

export const monthlyEvaluationParamsSchema = z
  .object({
    studentId: z.string().trim().min(1, 'Student ID is required'),
    monthNumber: z.coerce
      .number()
      .int()
      .min(1, 'Month number must be between 1 and 4.')
      .max(4, 'Month number must be between 1 and 4.') as z.ZodType<
      1 | 2 | 3 | 4
    >,
  })
  .strict();

function criterionScoreSchema(maxWeight: number, label: string) {
  return z
    .number()
    .finite()
    .min(0, `${label} cannot be negative.`)
    .max(maxWeight, `${label} cannot exceed ${maxWeight}%.`);
}

export const dbuCriterionScoresSchema = z
  .object({
    ethicalBehavior: criterionScoreSchema(5, 'Ethical Behavior'),
    reliability: criterionScoreSchema(5, 'Reliability'),
    dedication: criterionScoreSchema(5, 'Dedication'),
    effectiveCommunication: criterionScoreSchema(
      5,
      'Effective communication and teamwork skills'
    ),
    teamCooperation: criterionScoreSchema(5, 'Team Cooperation'),
    professionalTools: criterionScoreSchema(
      5,
      'Ability to use professional tools'
    ),
    taskCompletion: criterionScoreSchema(
      5,
      'Ability to successfully complete a given task'
    ),
    problemSolving: criterionScoreSchema(
      5,
      'Ability to identify and solve software engineering problems'
    ),
    professionalDevelopment: criterionScoreSchema(
      5,
      'Professional development displayed'
    ),
    innovationAwareness: criterionScoreSchema(
      5,
      'Knowledge, entrepreneurship, innovation, and sustainable development awareness'
    ),
    technicalSkills: criterionScoreSchema(5, 'Technical skills'),
    organizationalSkills: criterionScoreSchema(5, 'Organizational skills'),
    timelyProjectDelivery: criterionScoreSchema(
      15,
      'Project completion and task delivery on time'
    ),
    projectQuality: criterionScoreSchema(25, 'Quality of the project'),
  })
  .strict();

export const monthlyEvaluationActionSchema = z
  .object({
    monthLabel: z.string().trim().min(1).max(60).optional(),
    remark: z.string().trim().max(1000).nullable().optional(),
    signatureName: z.string().trim().min(2).max(120).optional(),
    scores: dbuCriterionScoresSchema,
  })
  .strict();

export const listDepartmentHeadMonthlyReportsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  search: z.string().trim().max(120).optional(),
  monthNumber: z.coerce
    .number()
    .int()
    .min(1)
    .max(4)
    .optional() as z.ZodType<1 | 2 | 3 | 4 | undefined>,
  studentId: z.string().trim().min(1).optional(),
});
