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
