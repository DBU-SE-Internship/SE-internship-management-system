import { z } from 'zod';

export const listFinalReportsQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z.enum(['NOT_STARTED', 'DRAFT', 'SUBMITTED']).optional(),
});

export const saveFinalReportDraftSchema = z.object({
  completionSummary: z.string().trim().max(5000).default(''),
  tasksOverview: z.string().trim().max(4000).optional(),
  attendanceOverview: z.string().trim().max(4000).optional(),
  strengths: z.string().trim().max(3000).optional(),
  areasForImprovement: z.string().trim().max(3000).optional(),
  recommendation: z.string().trim().max(3000).optional(),
});

export const submitFinalReportSchema = z.object({
  completionSummary: z
    .string()
    .trim()
    .min(20, 'Completion summary must be at least 20 characters.')
    .max(5000),
  tasksOverview: z
    .string()
    .trim()
    .min(10, 'Tasks overview must be at least 10 characters.')
    .max(4000),
  attendanceOverview: z
    .string()
    .trim()
    .min(10, 'Attendance overview must be at least 10 characters.')
    .max(4000),
  strengths: z
    .string()
    .trim()
    .min(10, 'Strengths must be at least 10 characters.')
    .max(3000),
  areasForImprovement: z.string().trim().max(3000).optional(),
  recommendation: z
    .string()
    .trim()
    .min(10, 'Recommendation must be at least 10 characters.')
    .max(3000),
});

export const listSubmittedReportsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  search: z.string().trim().max(120).optional(),
});
