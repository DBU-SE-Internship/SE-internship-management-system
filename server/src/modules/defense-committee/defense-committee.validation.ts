import { z } from 'zod';

export const scheduleParamsSchema = z.object({
  scheduleId: z.string().trim().min(1, 'Schedule ID is required'),
});

export const scheduleListQuerySchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date filter must be YYYY-MM-DD')
    .optional(),
  status: z
    .enum(['SCHEDULED', 'IN_PROGRESS', 'EVALUATED', 'ABSENT', 'RESCHEDULED'])
    .optional(),
  search: z.string().trim().max(100).optional(),
});

export const updateAttendanceSchema = z.object({
  attendanceStatus: z.enum(['PRESENT', 'ABSENT', 'RESCHEDULED'], {
    required_error: 'Attendance status is required',
  }),
});

export const submitEvaluationSchema = z.object({
  scores: z
    .array(
      z.object({
        criterionId: z.string().trim().min(1, 'Criterion ID is required'),
        score: z
          .number({ invalid_type_error: 'Score must be a number' })
          .min(0, 'Score cannot be negative'),
      })
    )
    .min(1, 'At least one criterion score is required'),
  remarks: z.string().trim().max(2000, 'Remarks cannot exceed 2000 characters').optional(),
  isFinalized: z.boolean().default(false),
});

export type ScheduleListQueryDTO = z.infer<typeof scheduleListQuerySchema>;
export type UpdateAttendanceDTO = z.infer<typeof updateAttendanceSchema>;
export type SubmitEvaluationDTO = z.infer<typeof submitEvaluationSchema>;
