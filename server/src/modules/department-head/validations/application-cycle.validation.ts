import { z } from 'zod';

export const updateInternshipApplicationCycleSchema = z
  .object({
    isOpen: z.boolean(),
    eligibleBatches: z
      .array(z.string().trim().min(1).max(64))
      .max(1, 'Select only one eligible student batch.')
  })
  .superRefine((settings, context) => {
    if (new Set(settings.eligibleBatches).size !== settings.eligibleBatches.length) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['eligibleBatches'],
        message: 'A student batch can only be selected once.',
      });
    }

    if (settings.isOpen && settings.eligibleBatches.length === 0) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['eligibleBatches'],
        message: 'Select at least one eligible batch before opening the cycle.',
      });
    }
  });

export type UpdateInternshipApplicationCycleDTO = z.infer<
  typeof updateInternshipApplicationCycleSchema
>;
