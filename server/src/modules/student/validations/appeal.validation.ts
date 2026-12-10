import { z } from 'zod';

export const APPEAL_CATEGORIES = [
  'PLACEMENT',
  'EVALUATION',
  'ATTENDANCE',
  'OTHER',
] as const;

export const APPEAL_STATUSES = [
  'OPEN',
  'UNDER_REVIEW',
  'RESOLVED',
  'DISMISSED',
] as const;

export const appealIdParamSchema = z.object({
  appealId: z.string().trim().min(1, 'Appeal ID is required.'),
});

export const evidenceFileIdParamSchema = z.object({
  fileId: z.string().trim().min(1, 'Evidence file ID is required.'),
});

export const appealListQuerySchema = z.object({
  status: z.enum(APPEAL_STATUSES).optional(),
  category: z.enum(APPEAL_CATEGORIES).optional(),
});

const optionalEvidenceUrlSchema = z
  .string()
  .trim()
  .min(1, 'Evidence file URL cannot be empty.')
  .max(500, 'Evidence file URL is too long.')
  .refine(
    (value) => value.startsWith('/api/student/appeals/evidence/'),
    'Evidence URL must reference an uploaded appeal supporting document.'
  )
  .optional();

export const createAppealSchema = z.object({
  category: z.enum(APPEAL_CATEGORIES, {
    required_error: 'Appeal category is required.',
    invalid_type_error: 'Invalid appeal category.',
  }),
  subject: z
    .string()
    .trim()
    .min(1, 'Appeal subject is required.')
    .max(200, 'Subject must not exceed 200 characters.'),
  description: z
    .string()
    .trim()
    .min(1, 'Appeal description is required.')
    .max(4000, 'Description must not exceed 4000 characters.'),
  evidenceUrl: optionalEvidenceUrlSchema,
});

export const updateAppealSchema = z
  .object({
    category: z.enum(APPEAL_CATEGORIES).optional(),
    subject: z
      .string()
      .trim()
      .min(1, 'Appeal subject cannot be empty.')
      .max(200, 'Subject must not exceed 200 characters.')
      .optional(),
    description: z
      .string()
      .trim()
      .min(1, 'Appeal description cannot be empty.')
      .max(4000, 'Description must not exceed 4000 characters.')
      .optional(),
    evidenceUrl: optionalEvidenceUrlSchema.nullable(),
  })
  .refine(
    (value) =>
      value.category !== undefined ||
      value.subject !== undefined ||
      value.description !== undefined ||
      value.evidenceUrl !== undefined,
    { message: 'At least one appeal field must be provided for update.' }
  );

export type AppealIdParamDTO = z.infer<typeof appealIdParamSchema>;
export type EvidenceFileIdParamDTO = z.infer<typeof evidenceFileIdParamSchema>;
export type AppealListQueryDTO = z.infer<typeof appealListQuerySchema>;
export type CreateAppealDTO = z.infer<typeof createAppealSchema>;
export type UpdateAppealDTO = z.infer<typeof updateAppealSchema>;
