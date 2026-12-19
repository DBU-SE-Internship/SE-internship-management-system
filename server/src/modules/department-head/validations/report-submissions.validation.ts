import { z } from 'zod';

const reportSubmissionFiltersSchema = z.object({
  search: z.string().trim().max(120).optional(),
  academicYear: z.string().trim().min(1).max(32).optional(),
  mentorId: z.string().trim().min(1).max(64).optional(),
});

export const reportSubmissionsQuerySchema = reportSubmissionFiltersSchema.extend({
  source: z.enum(['MENTOR', 'SUPERVISOR']).default('MENTOR'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const reportSubmissionsArchiveQuerySchema =
  reportSubmissionFiltersSchema.extend({
    academicYear: z.string().trim().min(1).max(32),
  });

export const reportSubmissionParamsSchema = z.object({
  reportId: z.string().trim().min(1).max(128),
});

export type ReportSubmissionsQueryDTO = z.infer<
  typeof reportSubmissionsQuerySchema
>;
export type ReportSubmissionsArchiveQueryDTO = z.infer<
  typeof reportSubmissionsArchiveQuerySchema
>;
