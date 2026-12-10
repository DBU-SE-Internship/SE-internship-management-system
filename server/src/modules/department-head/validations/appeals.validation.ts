import { z } from 'zod';

export const DEPARTMENT_HEAD_APPEAL_STATUSES = [
  'OPEN',
  'UNDER_REVIEW',
  'RESOLVED',
  'DISMISSED',
] as const;

export const DEPARTMENT_HEAD_APPEAL_CATEGORIES = [
  'PLACEMENT',
  'EVALUATION',
  'ATTENDANCE',
  'OTHER',
] as const;

export const departmentHeadAppealListQuerySchema = z.object({
  status: z.enum(DEPARTMENT_HEAD_APPEAL_STATUSES).optional(),
  category: z.enum(DEPARTMENT_HEAD_APPEAL_CATEGORIES).optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const appealIdParamSchema = z.object({
  appealId: z.string().trim().min(1, 'Appeal ID is required.'),
});

export const updateAppealReviewSchema = z
  .object({
    status: z.enum(['UNDER_REVIEW', 'RESOLVED', 'DISMISSED']),
    resolutionNote: z.string().trim().optional(),
  })
  .superRefine((value, context) => {
    if (
      (value.status === 'RESOLVED' || value.status === 'DISMISSED') &&
      (!value.resolutionNote || value.resolutionNote.length < 5)
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['resolutionNote'],
        message: 'A resolution note of at least 5 characters is required.',
      });
    }
  });

export type DepartmentHeadAppealListQueryDTO = z.infer<
  typeof departmentHeadAppealListQuerySchema
>;
export type AppealIdParamDTO = z.infer<typeof appealIdParamSchema>;
export type UpdateAppealReviewDTO = z.infer<typeof updateAppealReviewSchema>;
