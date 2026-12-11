import { z } from 'zod';

export const weightsQuerySchema = z.object({
  academicYear: z.string().trim().max(20).optional(),
});

export const updateGradingWeightsSchema = z
  .object({
    academicYear: z
      .string()
      .trim()
      .max(20)
      .nullable()
      .optional()
      .transform((val) => (val === '' ? null : val ?? null)),
    mentorWeight: z.number().min(0, 'Mentor weight cannot be negative').max(100),
    defenseWeight: z.number().min(0, 'Defense weight cannot be negative').max(100),
    supervisorWeight: z
      .number()
      .min(0, 'Supervisor weight cannot be negative')
      .max(100),
  })
  .refine(
    (data) =>
      Math.abs(data.mentorWeight + data.defenseWeight + data.supervisorWeight - 100) <
      0.001,
    {
      message: 'Mentor, Defense, and Supervisor weights must sum to exactly 100%',
      path: ['supervisorWeight'],
    }
  );

export const placementParamsSchema = z.object({
  placementId: z.string().trim().min(1, 'Placement ID is required'),
});

export const upsertMentorEvaluationSchema = z
  .object({
    awardedScore: z
      .number({ invalid_type_error: 'Awarded score must be a number' })
      .min(0, 'Awarded score cannot be negative'),
    maxScore: z
      .number({ invalid_type_error: 'Max score must be a number' })
      .positive('Max score must be greater than 0')
      .max(100, 'Max score cannot exceed 100')
      .default(100),
    comment: z
      .string()
      .trim()
      .max(2000, 'Comment cannot exceed 2000 characters')
      .optional(),
    submit: z.boolean().default(false),
  })
  .refine((data) => data.awardedScore <= data.maxScore, {
    message: 'Awarded score cannot exceed max score',
    path: ['awardedScore'],
  });

export const gradeParamsSchema = z.object({
  gradeId: z.string().trim().min(1, 'Grade ID is required'),
});

export const calculateDepartmentalGradeSchema = z.object({
  remarks: z
    .string()
    .trim()
    .max(2000, 'Remarks cannot exceed 2000 characters')
    .optional(),
});

export type WeightsQueryDTO = z.infer<typeof weightsQuerySchema>;
export type UpdateGradingWeightsDTO = z.infer<typeof updateGradingWeightsSchema>;
export type UpsertMentorEvaluationDTO = z.infer<typeof upsertMentorEvaluationSchema>;
export type CalculateDepartmentalGradeDTO = z.infer<
  typeof calculateDepartmentalGradeSchema
>;
