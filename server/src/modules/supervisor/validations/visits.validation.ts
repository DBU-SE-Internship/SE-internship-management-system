import { z } from 'zod';

const visitStatusSchema = z.enum([
  'SCHEDULED',
  'CONFIRMED',
  'RESCHEDULE_REQUESTED',
  'COMPLETED',
  'CANCELLED',
]);

export const visitIdParamsSchema = z.object({
  visitId: z.string().trim().min(1, 'Visit ID is required'),
});

export const listVisitsQuerySchema = z.object({
  status: visitStatusSchema.optional(),
  studentId: z.string().trim().min(1).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const respondToVisitSchema = z
  .object({
    decision: z.enum(['CONFIRMED', 'RESCHEDULE_REQUESTED']),
    supervisorNote: z.string().trim().max(1000).optional(),
    proposedRescheduleAt: z.string().trim().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.decision === 'RESCHEDULE_REQUESTED') {
      if (!data.proposedRescheduleAt) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['proposedRescheduleAt'],
          message:
            'Proposed reschedule date and time is required when requesting a reschedule.',
        });
        return;
      }

      if (!Number.isFinite(Date.parse(data.proposedRescheduleAt))) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['proposedRescheduleAt'],
          message: 'Proposed reschedule date and time must be a valid ISO date-time.',
        });
      }
    }
  });
