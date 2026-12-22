import { z } from 'zod';

export const placementIdParamsSchema = z.object({
  placementId: z.string().trim().min(1, 'Placement ID is required'),
});

export const notificationIdParamsSchema = z.object({
  notificationId: z.string().trim().min(1, 'Notification ID is required'),
});

export const listCompanyPlacementsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  academicYear: z.string().trim().max(20).optional(),
  status: z
    .enum(['ASSIGNED', 'ACTIVE', 'COMPLETED', 'TERMINATED'])
    .optional(),
  supervisorAssignment: z.enum(['ASSIGNED', 'UNASSIGNED']).optional(),
  search: z.string().trim().max(120).optional(),
});

export const listCompanyNotificationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  unreadOnly: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => val === 'true'),
});

export type PlacementIdParamsDTO = z.infer<typeof placementIdParamsSchema>;
export type NotificationIdParamsDTO = z.infer<
  typeof notificationIdParamsSchema
>;
export type ListCompanyPlacementsQueryDTO = z.infer<
  typeof listCompanyPlacementsQuerySchema
>;
export type ListCompanyNotificationsQueryDTO = z.infer<
  typeof listCompanyNotificationsQuerySchema
>;
