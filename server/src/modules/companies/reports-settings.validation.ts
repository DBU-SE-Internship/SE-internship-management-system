import { z } from 'zod';

export const getCompanyReportsQuerySchema = z.object({
  academicYear: z
    .string()
    .trim()
    .max(20)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  placementStatus: z
    .enum(['ASSIGNED', 'ACTIVE', 'COMPLETED', 'TERMINATED'])
    .optional(),
  supervisorId: z
    .string()
    .trim()
    .max(64)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  search: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});

export type GetCompanyReportsQueryDTO = z.infer<
  typeof getCompanyReportsQuerySchema
>;
