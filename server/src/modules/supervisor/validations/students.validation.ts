import { z } from 'zod';

const placementStatusEnum = z.enum([
  'ASSIGNED',
  'ACTIVE',
  'COMPLETED',
  'TERMINATED',
]);

const sortByEnum = z.enum([
  'studentName',
  'studentIdentifier',
  'studentUniversity',
  'startDate',
  'status',
]);

const orderEnum = z.enum(['asc', 'desc']);

/**
 * Query validation for GET /api/supervisor/students (FR-2.1).
 * Strictly forbids client-supplied supervisorId overrides.
 */
export const listAssignedStudentsQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    search: z.string().trim().max(100).optional(),
    status: placementStatusEnum.optional(),
    sortBy: sortByEnum.default('studentName'),
    order: orderEnum.default('asc'),
  })
  .strict();

export const studentIdParamsSchema = z
  .object({
    studentId: z.string().trim().min(1, 'Student ID is required'),
  })
  .strict();

export type ListAssignedStudentsQueryDTO = z.infer<
  typeof listAssignedStudentsQuerySchema
>;
export type StudentIdParamsDTO = z.infer<typeof studentIdParamsSchema>;
