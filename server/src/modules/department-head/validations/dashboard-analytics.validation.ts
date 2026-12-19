import { z } from 'zod';

export const departmentHeadDashboardAnalyticsQuerySchema = z.object({
  batch: z.string().trim().min(1).max(32).optional(),
});

export type DepartmentHeadDashboardAnalyticsQuery = z.infer<
  typeof departmentHeadDashboardAnalyticsQuerySchema
>;
