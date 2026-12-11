import { z } from 'zod';

export const reportSubmissionsQuerySchema = z.object({
  source: z.enum(['MENTOR', 'SUPERVISOR']).default('MENTOR'),
  search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const reportSubmissionParamsSchema = z.object({
  reportId: z.string().trim().min(1).max(128),
});

export type ReportSubmissionsQueryDTO = z.infer<
  typeof reportSubmissionsQuerySchema
>;
