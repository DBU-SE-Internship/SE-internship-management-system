import { z } from 'zod';

export const notificationIdParamsSchema = z.object({
  notificationId: z
    .string()
    .trim()
    .min(1, 'Notification ID is required')
    .max(200),
});

export const listNotificationsQuerySchema = z.object({
  category: z
    .enum([
      'ASSIGNMENT',
      'STUDENT',
      'TASK',
      'ATTENDANCE',
      'VISIT',
      'MESSAGE',
      'EVALUATION',
      'FINAL_REPORT',
    ])
    .optional(),
  unreadOnly: z
    .union([
      z.boolean(),
      z.enum(['true', 'false']).transform((value) => value === 'true'),
    ])
    .optional()
    .transform((value) => value === true),
});

export type ListNotificationsQueryInput = z.infer<
  typeof listNotificationsQuerySchema
>;
