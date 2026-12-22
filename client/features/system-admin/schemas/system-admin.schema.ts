import { z } from 'zod';

const ETHIOPIAN_PHONE_REGEX = /^(?:\+251|0)[79]\d{8}$/;
const NAME_REGEX = /^[\p{L}\s'.-]+$/u;

export const createDepartmentHeadSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(2, 'First name must be at least 2 characters')
    .max(60, 'First name cannot exceed 60 characters')
    .regex(NAME_REGEX, 'First name contains invalid characters'),
  middleName: z
    .string()
    .trim()
    .min(2, 'Middle name must be at least 2 characters')
    .max(60, 'Middle name cannot exceed 60 characters')
    .regex(NAME_REGEX, 'Middle name contains invalid characters'),
  lastName: z
    .string()
    .trim()
    .min(2, 'Last name must be at least 2 characters')
    .max(60, 'Last name cannot exceed 60 characters')
    .regex(NAME_REGEX, 'Last name contains invalid characters'),
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .max(254, 'Email address is too long')
    .email('Please enter a valid email address'),
  identifier: z
    .string()
    .trim()
    .min(3, 'Staff identifier must be at least 3 characters')
    .max(40, 'Staff identifier cannot exceed 40 characters')
    .regex(
      /^[A-Za-z0-9/_-]+$/,
      'Identifier may only contain letters, numbers, /, _, or -'
    ),
  phoneNumber: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || ETHIOPIAN_PHONE_REGEX.test(value),
      'Phone number must start with +2519, +2517, 09, or 07 followed by 8 digits'
    ),
});

export type CreateDepartmentHeadFormValues = z.infer<
  typeof createDepartmentHeadSchema
>;

const BATCH_YEAR_REGEX = /^\d{4}$/;

export const executeRolloverSchema = z
  .object({
    closingBatch: z
      .string()
      .trim()
      .regex(
        BATCH_YEAR_REGEX,
        'Closing batch must be a 4-digit year (e.g., 2022)'
      ),
    academicYear: z
      .string()
      .trim()
      .min(4, 'Academic year is required')
      .max(20, 'Academic year cannot exceed 20 characters'),
    nextBatch: z
      .string()
      .trim()
      .regex(
        BATCH_YEAR_REGEX,
        'Next batch must be a 4-digit year (e.g., 2023)'
      ),
    confirmText: z
      .string()
      .trim()
      .min(1, 'Type the closing batch or academic year to confirm'),
    deactivateClosingBatchStudents: z.boolean(),
  })
  .refine(
    (data) =>
      data.confirmText === data.closingBatch ||
      data.confirmText === data.academicYear,
    {
      message:
        'Confirmation text must match the closing batch or academic year',
      path: ['confirmText'],
    }
  );

export type ExecuteRolloverFormValues = z.infer<typeof executeRolloverSchema>;
