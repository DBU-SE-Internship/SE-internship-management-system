import { z } from 'zod';

export const companySearchQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(120).optional(),
  industrySector: z.string().trim().max(100).optional(),
  academicYear: z.string().trim().max(20).optional(),
  minSlots: z.coerce.number().int().min(1).max(500).optional(),
  sortBy: z
    .enum(['companyName', 'remainingSlots', 'academicYear', 'createdAt'])
    .default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
});

export const capacityIdParamSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity ID is required.'),
});

export const applicationIdParamSchema = z.object({
  applicationId: z.string().trim().min(1, 'Application ID is required.'),
});

export const resumeIdParamSchema = z.object({
  resumeId: z.string().trim().min(1, 'Resume ID is required.'),
});

export const documentIdParamSchema = z.object({
  documentId: z.string().trim().min(1, 'Document ID is required.'),
});

export const applicationFilterQuerySchema = z.object({
  status: z
    .enum(['PENDING', 'APPROVED', 'REJECTED', 'WITHDRAWN'])
    .optional(),
});

export const submitApplicationSchema = z.object({
  capacityId: z.string().trim().min(1, 'Company capacity selection is required.'),
  priority: z.coerce
    .number()
    .int('Priority must be a whole number.')
    .min(1, 'Priority must be at least 1 (1st choice).')
    .max(5, 'Priority cannot exceed 5.')
    .default(1),
  preferredPosition: z
    .string()
    .trim()
    .max(120, 'Preferred position must not exceed 120 characters.')
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
});

export type CompanySearchQueryDTO = z.infer<typeof companySearchQuerySchema>;
export type CapacityIdParamDTO = z.infer<typeof capacityIdParamSchema>;
export type ApplicationIdParamDTO = z.infer<typeof applicationIdParamSchema>;
export type ResumeIdParamDTO = z.infer<typeof resumeIdParamSchema>;
export type DocumentIdParamDTO = z.infer<typeof documentIdParamSchema>;
export type ApplicationFilterQueryDTO = z.infer<typeof applicationFilterQuerySchema>;
export type SubmitApplicationDTO = z.infer<typeof submitApplicationSchema>;
