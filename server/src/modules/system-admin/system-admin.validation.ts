import { z } from 'zod';
import { PORTAL_TYPES, ROLES, USER_STATUSES } from '../../shared/constants/roles';

const ETHIOPIAN_PHONE_REGEX = /^(?:\+251|0)[79]\d{8}$/;
const NAME_REGEX = /^[\p{L}\s'.-]+$/u;

export const auditLogsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  action: z.string().trim().max(64).optional(),
  outcome: z.enum(['SUCCESS', 'FAILURE']).optional(),
  search: z.string().trim().max(120).optional(),
  from: z.string().datetime({ offset: true }).optional(),
  to: z.string().datetime({ offset: true }).optional(),
});

export const usersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  role: z
    .enum([
      ROLES.DEPARTMENT_HEAD,
      ROLES.STUDENT,
      ROLES.MENTOR,
      ROLES.COMPANY_REP,
      ROLES.SUPERVISOR,
      ROLES.DEFENSE_COMMITTEE,
      ROLES.SYSTEM_ADMIN,
    ])
    .optional(),
  portalType: z.enum([PORTAL_TYPES.INSIDER, PORTAL_TYPES.OUTSIDER]).optional(),
  status: z
    .enum([
      USER_STATUSES.ACTIVE,
      USER_STATUSES.INACTIVE,
      USER_STATUSES.PENDING_PASSWORD_CHANGE,
    ])
    .optional(),
  search: z.string().trim().max(120).optional(),
});

export const sessionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(120).optional(),
});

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
    .email('Please provide a valid email address')
    .transform((v) => v.toLowerCase()),
  identifier: z
    .string()
    .trim()
    .min(3, 'Staff identifier must be at least 3 characters')
    .max(40, 'Staff identifier cannot exceed 40 characters')
    .regex(/^[A-Za-z0-9/_-]+$/, 'Identifier may only contain letters, numbers, /, _, or -'),
  phoneNumber: z
    .union([
      z.literal(''),
      z
        .string()
        .trim()
        .regex(
          ETHIOPIAN_PHONE_REGEX,
          'Phone number must start with +2519, +2517, 09, or 07 followed by 8 digits'
        ),
    ])
    .nullable()
    .optional()
    .transform((v) => (v && v.trim().length > 0 ? v.trim() : null)),
});

export const userIdParamSchema = z.object({
  userId: z.string().trim().min(1, 'User ID is required'),
});

export const sessionIdParamSchema = z.object({
  sessionId: z.string().trim().min(1, 'Session ID is required'),
});

export const updateUserStatusSchema = z.object({
  status: z.enum([USER_STATUSES.ACTIVE, USER_STATUSES.INACTIVE]),
});

const BATCH_YEAR_REGEX = /^\d{4}$/;

export const rolloverPreviewQuerySchema = z.object({
  closingBatch: z
    .string()
    .trim()
    .regex(BATCH_YEAR_REGEX, 'Closing batch must be a 4-digit year (e.g., 2022)'),
  academicYear: z
    .string()
    .trim()
    .min(4, 'Academic year is required')
    .max(20, 'Academic year cannot exceed 20 characters'),
});

export const executeRolloverSchema = z
  .object({
    closingBatch: z
      .string()
      .trim()
      .regex(BATCH_YEAR_REGEX, 'Closing batch must be a 4-digit year (e.g., 2022)'),
    academicYear: z
      .string()
      .trim()
      .min(4, 'Academic year is required')
      .max(20, 'Academic year cannot exceed 20 characters'),
    nextBatch: z
      .string()
      .trim()
      .regex(BATCH_YEAR_REGEX, 'Next batch must be a 4-digit year (e.g., 2023)'),
    confirmText: z.string().trim().min(1, 'Confirmation text is required'),
    deactivateClosingBatchStudents: z.boolean().default(false),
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

export type AuditLogsQueryDTO = z.infer<typeof auditLogsQuerySchema>;
export type UsersQueryDTO = z.infer<typeof usersQuerySchema>;
export type SessionsQueryDTO = z.infer<typeof sessionsQuerySchema>;
export type CreateDepartmentHeadDTO = z.infer<typeof createDepartmentHeadSchema>;
export type UpdateUserStatusDTO = z.infer<typeof updateUserStatusSchema>;
export type RolloverPreviewQueryDTO = z.infer<typeof rolloverPreviewQuerySchema>;
export type ExecuteRolloverDTO = z.infer<typeof executeRolloverSchema>;
