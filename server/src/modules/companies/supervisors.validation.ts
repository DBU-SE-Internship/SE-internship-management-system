import { z } from 'zod';
import {
  optionalEthiopianPhoneNullable,
  requiredNoDigitTextSchema,
  requiredPersonNameSchema,
} from './companies.validation.helpers';

export const supervisorIdParamsSchema = z.object({
  supervisorId: z.string().trim().min(1, 'Supervisor ID is required'),
});

export const registerSupervisorSchema = z
  .object({
    fullName: requiredPersonNameSchema('Full name', 2, 120),
    corporateEmail: z
      .string({ required_error: 'Corporate email is required' })
      .trim()
      .max(254, 'Corporate email cannot exceed 254 characters')
      .email('Please provide a valid corporate email address')
      .transform((val) => val.toLowerCase()),
    technicalPosition: requiredNoDigitTextSchema('Technical position', 2, 100),
    department: requiredNoDigitTextSchema('Department or team', 2, 100),
    phoneNumber: optionalEthiopianPhoneNullable('Phone number'),
  })
  .strict();

export const updateSupervisorSchema = z
  .object({
    fullName: requiredPersonNameSchema('Full name', 2, 120).optional(),
    corporateEmail: z
      .string()
      .trim()
      .max(254, 'Corporate email cannot exceed 254 characters')
      .email('Please provide a valid corporate email address')
      .transform((val) => val.toLowerCase())
      .optional(),
    technicalPosition: requiredNoDigitTextSchema('Technical position', 2, 100).optional(),
    department: requiredNoDigitTextSchema('Department or team', 2, 100).optional(),
    phoneNumber: optionalEthiopianPhoneNullable('Phone number'),
  })
  .strict()
  .refine((data) => Object.values(data).some((val) => val !== undefined), {
    message: 'At least one supervisor field must be provided for update.',
  });

export const listSupervisorsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  serviceStatus: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  accountStatus: z
    .enum(['ACTIVE', 'INACTIVE', 'PENDING_PASSWORD_CHANGE'])
    .optional(),
  search: z.string().trim().max(120).optional(),
});

export type SupervisorIdParamsDTO = z.infer<typeof supervisorIdParamsSchema>;
export type RegisterSupervisorDTO = z.infer<typeof registerSupervisorSchema>;
export type UpdateSupervisorDTO = z.infer<typeof updateSupervisorSchema>;
export type ListSupervisorsQueryDTO = z.infer<typeof listSupervisorsQuerySchema>;
