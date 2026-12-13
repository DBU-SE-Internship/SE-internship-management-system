import { z } from 'zod';

const attendanceStatusEnum = z.enum(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED']);
const orderEnum = z.enum(['asc', 'desc']);
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoCalendarDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const candidate = new Date(Date.UTC(year, month - 1, day));
  return (
    candidate.getUTCFullYear() === year &&
    candidate.getUTCMonth() === month - 1 &&
    candidate.getUTCDate() === day
  );
}

const isoDateSchema = z
  .string()
  .trim()
  .refine(isValidIsoCalendarDate, {
    message: 'Date must be a valid calendar date in YYYY-MM-DD format.',
  });

const optionalRemarkSchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? null : value),
  z
    .string()
    .trim()
    .max(500, 'Remark must be at most 500 characters.')
    .nullable()
    .optional()
);

const singleEntryShape = z
  .object({
    studentId: z.string().trim().min(1, 'Student ID is required.'),
    date: isoDateSchema,
    status: attendanceStatusEnum,
    remark: optionalRemarkSchema,
  })
  .strict();

const batchEntryItemSchema = z
  .object({
    studentId: z.string().trim().min(1, 'Student ID is required.'),
    status: attendanceStatusEnum,
    remark: optionalRemarkSchema,
  })
  .strict();

const batchEntriesShape = z
  .object({
    date: isoDateSchema,
    entries: z
      .array(batchEntryItemSchema)
      .min(1, 'At least one student attendance entry is required.')
      .max(100, 'Cannot record more than 100 entries in one batch.'),
  })
  .strict()
  .superRefine((data, ctx) => {
    const seen = new Set<string>();
    data.entries.forEach((entry, index) => {
      if (seen.has(entry.studentId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['entries', index, 'studentId'],
          message: 'Duplicate student entry for the same date is not allowed.',
        });
      }
      seen.add(entry.studentId);
    });
  });

export const recordAttendanceSchema = z
  .union([batchEntriesShape, singleEntryShape])
  .transform((payload) => {
    if ('entries' in payload) {
      return {
        date: payload.date,
        entries: payload.entries,
      };
    }
    return {
      date: payload.date,
      entries: [
        {
          studentId: payload.studentId,
          status: payload.status,
          remark: payload.remark,
        },
      ],
    };
  });

export const updateAttendanceSchema = z
  .object({
    status: attendanceStatusEnum.optional(),
    remark: optionalRemarkSchema,
  })
  .strict()
  .refine((data) => data.status !== undefined || data.remark !== undefined, {
    message: 'Provide status and/or remark to update attendance.',
  });

export const attendanceIdParamsSchema = z
  .object({
    attendanceId: z.string().trim().min(1, 'Attendance ID is required.'),
  })
  .strict();

export const attendanceSheetQuerySchema = z
  .object({
    date: isoDateSchema.optional(),
  })
  .strict();

export const monthlyAttendanceSheetQuerySchema = z
  .object({
    studentId: z.string().trim().min(1, 'Student ID is required.'),
    period: z.coerce.number().int().min(1).max(24).optional(),
    month: z
      .string()
      .trim()
      .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be in YYYY-MM format.')
      .optional(),
  })
  .strict();

export const monthlyMatrixQuerySchema = z
  .object({
    month: z
      .string()
      .trim()
      .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be in YYYY-MM format.')
      .optional(),
    studentId: z.string().trim().min(1).optional(),
    status: attendanceStatusEnum.optional(),
  })
  .strict();

export const listAttendanceQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(15),
    studentId: z.string().trim().min(1).optional(),
    status: attendanceStatusEnum.optional(),
    from: isoDateSchema.optional(),
    to: isoDateSchema.optional(),
    order: orderEnum.default('desc'),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.from && data.to && data.from > data.to) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['from'],
        message: 'Start date (from) cannot be after end date (to).',
      });
    }
  });
