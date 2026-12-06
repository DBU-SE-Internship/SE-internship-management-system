import { z } from 'zod';
const academicYearSchema = z
  .string()
  .trim()
  .regex(
    /^\d{4}(\/\d{2,4})?$/,
    'Academic year must be in format YYYY or YYYY/YY (e.g. 2026/27)'
  );

const semesterSchema = z.enum(['FIRST', 'SECOND', 'SUMMER'], {
  required_error: 'Semester is required (FIRST, SECOND, or SUMMER)',
});

const totalCapacitySchema = z
  .number({
    required_error: 'Total capacity is required',
    invalid_type_error: 'Total capacity must be a number',
  })
  .int('Total capacity must be a whole integer')
  .min(1, 'Total capacity must be at least 1 student')
  .max(1000, 'Total capacity cannot exceed 1000 students');

export const capacityIdParamsSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity announcement ID is required'),
});

export const createCapacitySchema = z
  .object({
    academicYear: academicYearSchema,
    semester: semesterSchema,
    totalCapacity: totalCapacitySchema,
    status: z.enum(['DRAFT', 'SUBMITTED']).default('DRAFT'),
  })
  .strict();

export const updateCapacityDraftSchema = z
  .object({
    academicYear: academicYearSchema.optional(),
    semester: semesterSchema.optional(),
    totalCapacity: totalCapacitySchema.optional(),
  })
  .strict()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'At least one field must be provided to update the draft.',
  });

export const listCapacitiesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: z
    .enum(['DRAFT', 'SUBMITTED', 'APPROVED', 'REVISION_REQUESTED'])
    .optional(),
  academicYear: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  semester: z.enum(['FIRST', 'SECOND', 'SUMMER']).optional(),
});

export const resubmitCapacitySchema = z
  .object({
    note: z
      .string()
      .trim()
      .max(500, 'Revision note cannot exceed 500 characters')
      .optional()
      .transform((val) => (val && val.length > 0 ? val : undefined)),
  })
  .strict()
  .optional();

export const reviewCapacitySchema = z
  .object({
    decision: z.enum(['APPROVED', 'REVISION_REQUESTED'], {
      required_error: 'Review decision must be APPROVED or REVISION_REQUESTED',
    }),
    reviewFeedback: z
      .string()
      .trim()
      .max(1000, 'Review feedback cannot exceed 1000 characters')
      .optional()
      .transform((val) => (val && val.length > 0 ? val : undefined)),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (
      data.decision === 'REVISION_REQUESTED' &&
      (!data.reviewFeedback || data.reviewFeedback.length < 5)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['reviewFeedback'],
        message:
          'Review feedback (at least 5 characters) is required when requesting revisions.',
      });
    }
  });

export const listReviewCapacitiesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: z
    .enum(['SUBMITTED', 'APPROVED', 'REVISION_REQUESTED'])
    .optional(),
  academicYear: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  semester: z.enum(['FIRST', 'SECOND', 'SUMMER']).optional(),
  companyId: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});

export const listApprovedCapacitiesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  academicYear: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  semester: z.enum(['FIRST', 'SECOND', 'SUMMER']).optional(),
  industrySector: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  city: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  search: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});

export type CapacityIdParamsDTO = z.infer<typeof capacityIdParamsSchema>;
export type CreateCapacityDTO = z.infer<typeof createCapacitySchema>;
export type UpdateCapacityDraftDTO = z.infer<typeof updateCapacityDraftSchema>;
export type ListCapacitiesQueryDTO = z.infer<typeof listCapacitiesQuerySchema>;
export type ResubmitCapacityDTO = z.infer<typeof resubmitCapacitySchema>;
export type ReviewCapacityDTO = z.infer<typeof reviewCapacitySchema>;
export type ListReviewCapacitiesQueryDTO = z.infer<
  typeof listReviewCapacitiesQuerySchema
>;
export type ListApprovedCapacitiesQueryDTO = z.infer<
  typeof listApprovedCapacitiesQuerySchema
>;
