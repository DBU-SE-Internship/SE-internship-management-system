import { z } from 'zod';
import {
  optionalNoDigitTextUndefined,
  optionalPhoneUndefined,
} from './companies.validation.helpers';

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

export const updateCompanyRepSettingsSchema = z
  .object({
    phoneNumber: optionalPhoneUndefined('Phone number'),
    jobTitle: optionalNoDigitTextUndefined('Job title', 100),
    department: optionalNoDigitTextUndefined('Department', 100),
  })
  .strict()
  .refine((data) => Object.values(data).some((val) => val !== undefined), {
    message: 'At least one representative setting must be provided for update.',
  });

export type GetCompanyReportsQueryDTO = z.infer<
  typeof getCompanyReportsQuerySchema
>;
export type UpdateCompanyRepSettingsDTO = z.infer<
  typeof updateCompanyRepSettingsSchema
>;
