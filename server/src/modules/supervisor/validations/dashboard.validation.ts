import { z } from 'zod';

/**
 * Query validation for Supervisor dashboard endpoints.
 * Strictly forbids client-supplied supervisorId overrides; identity comes from req.user.id.
 */
export const dashboardQuerySchema = z.object({}).strict();

export type DashboardQueryDTO = z.infer<typeof dashboardQuerySchema>;
