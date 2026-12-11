import { z } from 'zod';
import {
  optionalMeaningfulTextNullable,
  optionalNoDigitTextNullable,
} from './companies.validation.helpers';

export const assignmentPlacementParamsSchema = z.object({
  placementId: z.string().trim().min(1, 'Placement ID is required'),
});

export const assignmentSupervisorParamsSchema = z.object({
  supervisorId: z.string().trim().min(1, 'Supervisor ID is required'),
});

export const assignmentStudentParamsSchema = z.object({
  studentId: z.string().trim().min(1, 'Student ID is required'),
});

export const assignStudentToSupervisorSchema = z
  .object({
    placementId: z
      .string({ required_error: 'Placement ID is required' })
      .trim()
      .min(1, 'Placement ID is required'),
    supervisorId: z
      .string({ required_error: 'Supervisor ID is required' })
      .trim()
      .min(1, 'Supervisor ID is required'),
    technicalArea: optionalNoDigitTextNullable('Technical area', 120, 2),
  })
  .strict();

export const groupAssignStudentsSchema = z
  .object({
    placementIds: z
      .array(z.string().trim().min(1, 'Placement ID cannot be empty'))
      .min(1, 'Select at least one officially placed student')
      .max(50, 'Cannot assign more than 50 students in a single batch'),
    supervisorId: z
      .string({ required_error: 'Supervisor ID is required' })
      .trim()
      .min(1, 'Supervisor ID is required'),
    technicalArea: optionalNoDigitTextNullable('Technical area', 120, 2),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (new Set(data.placementIds).size !== data.placementIds.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['placementIds'],
        message: 'Duplicate placement IDs are not allowed in a group assignment.',
      });
    }
  });

export const reassignStudentSupervisorSchema = z
  .object({
    supervisorId: z
      .string({ required_error: 'Replacement supervisor ID is required' })
      .trim()
      .min(1, 'Replacement supervisor ID is required'),
    technicalArea: optionalNoDigitTextNullable('Technical area', 120, 2),
    reassignmentReason: optionalMeaningfulTextNullable('Reassignment reason', 500),
  })
  .strict();

export const listAssignmentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  status: z.enum(['ACTIVE', 'ENDED', 'ALL']).default('ACTIVE'),
  supervisorId: z.string().trim().max(64).optional(),
  studentId: z.string().trim().max(64).optional(),
  academicYear: z.string().trim().max(20).optional(),
  search: z.string().trim().max(120).optional(),
});

export type AssignmentPlacementParamsDTO = z.infer<
  typeof assignmentPlacementParamsSchema
>;
export type AssignmentSupervisorParamsDTO = z.infer<
  typeof assignmentSupervisorParamsSchema
>;
export type AssignmentStudentParamsDTO = z.infer<
  typeof assignmentStudentParamsSchema
>;
export type AssignStudentToSupervisorDTO = z.infer<
  typeof assignStudentToSupervisorSchema
>;
export type GroupAssignStudentsDTO = z.infer<
  typeof groupAssignStudentsSchema
>;
export type ReassignStudentSupervisorDTO = z.infer<
  typeof reassignStudentSupervisorSchema
>;
export type ListAssignmentsQueryDTO = z.infer<typeof listAssignmentsQuerySchema>;
