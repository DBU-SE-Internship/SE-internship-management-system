import { z } from 'zod';

export const departmentHeadNotificationIdParamSchema = z.object({
  notificationId: z.string().trim().min(1, 'Notification ID is required.'),
});

export type DepartmentHeadNotificationIdParamDTO = z.infer<
  typeof departmentHeadNotificationIdParamSchema
>;
