import { z } from 'zod';

/**
 * Query validation for Mentor dashboard endpoints.
 * Strictly forbids client-supplied mentorId overrides; identity comes from session.
 */
export const dashboardQuerySchema = z.object({}).strict();

export const studentIdParamSchema = z.object({
  studentId: z.string().trim().min(1, 'Student ID is required.'),
});

export const progressListQuerySchema = z.object({
  status: z.enum(['ALL', 'ON_TRACK', 'DELAYED', 'INSUFFICIENT']).optional(),
  search: z.string().trim().max(100).optional(),
});

export const createProgressFeedbackSchema = z.object({
  comment: z
    .string()
    .trim()
    .min(5, 'Feedback must be at least 5 characters.')
    .max(1000, 'Feedback cannot exceed 1000 characters.'),
  rating: z.enum(['EXCELLENT', 'SATISFACTORY', 'NEEDS_IMPROVEMENT']).default('SATISFACTORY'),
});

export const createInfoRequestSchema = z.object({
  target: z.enum(['STUDENT', 'SUPERVISOR']),
  message: z
    .string()
    .trim()
    .min(5, 'Request message must be at least 5 characters.')
    .max(1000, 'Request message cannot exceed 1000 characters.'),
});

export type DashboardQueryDTO = z.infer<typeof dashboardQuerySchema>;
export type ProgressListQueryDTO = z.infer<typeof progressListQuerySchema>;
export type CreateProgressFeedbackDTO = z.infer<typeof createProgressFeedbackSchema>;
export type CreateInfoRequestDTO = z.infer<typeof createInfoRequestSchema>;
