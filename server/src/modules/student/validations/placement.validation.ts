import { z } from 'zod';

export const placementIdParamSchema = z.object({
  placementId: z.string().trim().min(1, 'Placement ID is required.'),
});

export const scheduleIdParamSchema = z.object({
  scheduleId: z.string().trim().min(1, 'Defense schedule ID is required.'),
});

export type PlacementIdParamDTO = z.infer<typeof placementIdParamSchema>;
export type ScheduleIdParamDTO = z.infer<typeof scheduleIdParamSchema>;
