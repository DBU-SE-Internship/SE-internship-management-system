import { z } from 'zod';

export const NOTIFICATION_TYPES = [
  'PLACEMENT',
  'REPORT',
  'TASK',
  'DEFENSE',
  'APPEAL',
  'SYSTEM',
] as const;

export const notificationListQuerySchema = z.object({
  type: z.enum(NOTIFICATION_TYPES).optional(),
  unreadOnly: z.enum(['true', 'false']).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const notificationIdParamSchema = z.object({
  notificationId: z
    .string()
    .trim()
    .min(1, 'Notification ID is required.'),
});

export type NotificationListQueryDTO = z.infer<
  typeof notificationListQuerySchema
>;
export type NotificationIdParamDTO = z.infer<typeof notificationIdParamSchema>;
