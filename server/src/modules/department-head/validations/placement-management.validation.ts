import { z } from 'zod';

const paginationFields = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
};

const placementRunStatusSchema = z.enum([
  'PENDING',
  'RUNNING',
  'COMPLETED',
  'FAILED',
  'FINALIZED',
]);

const placementRunReviewStatusSchema = z.enum([
  'PENDING',
  'APPROVED',
  'REJECTED',
]);

export const placementStudentListQuerySchema = z.object({
  ...paginationFields,
  search: z.string().trim().max(100).optional(),
  enrollmentStatus: z
    .enum(['ACTIVE', 'INACTIVE', 'GRADUATED', 'SUSPENDED', 'WITHDRAWN'])
    .optional(),
});

export const placementOpportunityListQuerySchema = z.object({
  ...paginationFields,
  search: z.string().trim().max(120).optional(),
  academicYear: z.string().trim().min(1).max(32).optional(),
  status: z
    .enum(['DRAFT', 'SUBMITTED', 'APPROVED', 'REVISION_REQUESTED', 'CLOSED'])
    .optional(),
});

export const placementListQuerySchema = z.object({
  ...paginationFields,
  academicYear: z.string().trim().min(1).max(32).optional(),
  status: z.enum(['ASSIGNED', 'ACTIVE', 'COMPLETED', 'TERMINATED']).optional(),
});

export const placementApplicationListQuerySchema = z.object({
  ...paginationFields,
  academicYear: z.string().trim().min(1).max(32).optional(),
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'WITHDRAWN']).optional(),
});

export const placementRunListQuerySchema = z.object({
  ...paginationFields,
  academicYear: z.string().trim().min(1).max(32).optional(),
  status: placementRunStatusSchema.optional(),
  reviewStatus: placementRunReviewStatusSchema.optional(),
});

export const placementIdParamSchema = z.object({
  placementId: z.string().trim().min(1),
});

export const studentIdentifierParamSchema = z.object({
  studentIdentifier: z.string().trim().min(1),
});

export const capacityIdParamSchema = z.object({
  capacityId: z.string().trim().min(1),
});

export const applicationIdParamSchema = z.object({
  applicationId: z.string().trim().min(1),
});

export const placementRunIdParamSchema = z.object({
  runId: z.string().trim().min(1),
});

export const createPlacementRunSchema = z.object({
  academicYear: z.string().trim().min(1).max(32),
});

const provisionalPlacementResultSchema = z
  .object({
    studentUserId: z.string().trim().min(1).max(64),
    capacityId: z.string().trim().min(1).max(64),
    applicationId: z.string().trim().min(1).max(64).optional(),
    startDate: z.string().datetime(),
    endDate: z.string().datetime(),
    mentorId: z.string().trim().min(1).max(64).optional(),
    supervisorId: z.string().trim().min(1).max(64).optional(),
  })
  .refine(
    (result) => new Date(result.endDate) > new Date(result.startDate),
    {
      message: 'Placement end date must be after its start date.',
      path: ['endDate'],
    }
  );

export const savePlacementRunResultsSchema = z
  .object({
    results: z.array(provisionalPlacementResultSchema).max(1000),
  })
  .superRefine(({ results }, context) => {
    const seenStudentIds = new Set<string>();
    for (const [index, result] of results.entries()) {
      if (seenStudentIds.has(result.studentUserId)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['results', index, 'studentUserId'],
          message: 'A student can appear only once in a placement run.',
        });
      }
      seenStudentIds.add(result.studentUserId);
    }
  });

export const updatePlacementRunStatusSchema = z.object({
  status: z.enum(['RUNNING', 'FAILED']),
});

export const reviewPlacementRunSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  note: z.string().trim().max(2000).optional(),
});

export type PlacementStudentListQueryDTO = z.infer<
  typeof placementStudentListQuerySchema
>;
export type PlacementOpportunityListQueryDTO = z.infer<
  typeof placementOpportunityListQuerySchema
>;
export type PlacementListQueryDTO = z.infer<typeof placementListQuerySchema>;
export type PlacementApplicationListQueryDTO = z.infer<
  typeof placementApplicationListQuerySchema
>;
export type PlacementRunListQueryDTO = z.infer<
  typeof placementRunListQuerySchema
>;
export type CreatePlacementRunDTO = z.infer<typeof createPlacementRunSchema>;
export type SavePlacementRunResultsDTO = z.infer<
  typeof savePlacementRunResultsSchema
>;
export type UpdatePlacementRunStatusDTO = z.infer<
  typeof updatePlacementRunStatusSchema
>;
export type ReviewPlacementRunDTO = z.infer<typeof reviewPlacementRunSchema>;
