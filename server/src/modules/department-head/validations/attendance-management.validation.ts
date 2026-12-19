import { z } from 'zod';

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoCalendarDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

const isoDateSchema = z.string().trim().refine(isValidIsoCalendarDate, {
  message: 'Date must be a valid calendar date in YYYY-MM-DD format.',
});

const attendanceFilterFields = {
  student: z.string().trim().min(1).max(120).optional(),
  studentId: z.string().trim().min(1).max(64).optional(),
  company: z.string().trim().min(1).max(160).optional(),
  date: isoDateSchema.optional(),
  from: isoDateSchema.optional(),
  to: isoDateSchema.optional(),
  status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED']).optional(),
};

function validateDateRange(
  filters: { date?: string; from?: string; to?: string },
  context: z.RefinementCtx
): void {
  if (filters.date && (filters.from || filters.to)) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['date'],
      message: 'Use either an exact date or a date range, not both.',
    });
  }
  if (filters.from && filters.to && filters.from > filters.to) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['from'],
      message: 'Start date cannot be after end date.',
    });
  }
}

export const attendanceManagementListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    order: z.enum(['asc', 'desc']).default('desc'),
    ...attendanceFilterFields,
  })
  .superRefine(validateDateRange);

export const attendanceManagementFilterQuerySchema = z
  .object(attendanceFilterFields)
  .superRefine(validateDateRange);

export const studentAttendanceSummaryQuerySchema = z
  .object({
    from: isoDateSchema.optional(),
    to: isoDateSchema.optional(),
  })
  .superRefine((filters, context) => {
    if (filters.from && filters.to && filters.from > filters.to) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['from'],
        message: 'Start date cannot be after end date.',
      });
    }
  });

export const attendanceMonthlyRosterQuerySchema = z.object({
  month: z
    .string()
    .trim()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be in YYYY-MM format.'),
  search: z.string().trim().max(120).optional(),
});

export const attendanceIdParamsSchema = z.object({
  attendanceId: z.string().trim().min(1).max(64),
});

export const attendanceStudentIdParamsSchema = z.object({
  studentId: z.string().trim().min(1).max(64),
});

export type AttendanceManagementListQueryDTO = z.infer<
  typeof attendanceManagementListQuerySchema
>;
export type AttendanceManagementFilterQueryDTO = z.infer<
  typeof attendanceManagementFilterQuerySchema
>;
export type StudentAttendanceSummaryQueryDTO = z.infer<
  typeof studentAttendanceSummaryQuerySchema
>;
export type AttendanceMonthlyRosterQueryDTO = z.infer<
  typeof attendanceMonthlyRosterQuerySchema
>;
