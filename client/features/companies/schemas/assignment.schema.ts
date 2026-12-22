import { z } from 'zod';
import {
  optionalMeaningfulTextField,
  optionalNoDigitTextField,
} from './validation.helpers';

export const individualAssignmentFormSchema = z.object({
  supervisorId: z.string().trim().min(1, 'Select an active industry supervisor.'),
  technicalArea: optionalNoDigitTextField('Technical area', 120, 2),
});

export const groupAssignmentFormSchema = z.object({
  supervisorId: z.string().trim().min(1, 'Select an active industry supervisor.'),
  technicalArea: optionalNoDigitTextField('Technical area', 120, 2),
});

export const reassignSupervisorFormSchema = z.object({
  supervisorId: z
    .string()
    .trim()
    .min(1, 'Select a replacement industry supervisor.'),
  technicalArea: optionalNoDigitTextField('Technical area', 120, 2),
  reassignmentReason: optionalMeaningfulTextField('Reassignment reason', 500),
});

export type IndividualAssignmentFormValues = z.infer<
  typeof individualAssignmentFormSchema
>;
export type GroupAssignmentFormValues = z.infer<
  typeof groupAssignmentFormSchema
>;
export type ReassignSupervisorFormValues = z.infer<
  typeof reassignSupervisorFormSchema
>;
