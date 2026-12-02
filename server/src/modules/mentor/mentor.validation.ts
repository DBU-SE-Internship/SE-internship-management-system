import { z } from 'zod';

/**
 * Query validation for Mentor dashboard endpoints.
 * Strictly forbids client-supplied mentorId overrides; identity comes from session.
 */
export const dashboardQuerySchema = z.object({}).strict();

export type DashboardQueryDTO = z.infer<typeof dashboardQuerySchema>;
