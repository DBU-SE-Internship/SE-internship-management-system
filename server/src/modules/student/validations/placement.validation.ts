import { z } from 'zod';

export const placementIdParamSchema = z.object({
  placementId: z.string().trim().min(1, 'Placement ID is required.'),
});

export type PlacementIdParamDTO = z.infer<typeof placementIdParamSchema>;
