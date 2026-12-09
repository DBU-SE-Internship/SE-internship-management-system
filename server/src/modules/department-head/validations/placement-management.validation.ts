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

const academicYearSchema = z
  .string()
  .trim()
  .regex(/^\d{4}$/, 'Academic year must be a four-digit year, e.g. 2026.');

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
  academicYear: academicYearSchema.optional(),
  status: z
    .enum(['DRAFT', 'SUBMITTED', 'APPROVED', 'REVISION_REQUESTED', 'CLOSED'])
    .optional(),
});

export const placementListQuerySchema = z.object({
  ...paginationFields,
  academicYear: academicYearSchema.optional(),
  status: z.enum(['ASSIGNED', 'ACTIVE', 'COMPLETED', 'TERMINATED']).optional(),
});

export const placementApplicationListQuerySchema = z.object({
  ...paginationFields,
  academicYear: academicYearSchema.optional(),
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'WITHDRAWN']).optional(),
});

export const placementApplicationStudentGroupsQuerySchema = z.object({
  ...paginationFields,
  academicYear: academicYearSchema,
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'WITHDRAWN']).optional(),
  participation: z.enum(['APPLIED', 'NOT_APPLIED']).default('APPLIED'),
});

export const placementApplicationSummaryQuerySchema = z.object({
  academicYear: academicYearSchema,
});

export const placementRunListQuerySchema = z.object({
  ...paginationFields,
  academicYear: academicYearSchema.optional(),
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
  academicYear: academicYearSchema,
});

const placementFinalizationDateSchema = z
  .object({
    applicationId: z.string().trim().min(1).max(64),
    startDate: z.string().datetime(),
    endDate: z.string().datetime(),
  })
  .refine(
    (placement) => new Date(placement.endDate) > new Date(placement.startDate),
    {
      message: 'Placement end date must be after its start date.',
      path: ['endDate'],
    }
  );

export const finalizePlacementRunSchema = z
  .object({
    placements: z.array(placementFinalizationDateSchema).max(1000),
  })
  .superRefine(({ placements }, context) => {
    const seenApplicationIds = new Set<string>();
    for (const [index, placement] of placements.entries()) {
      if (seenApplicationIds.has(placement.applicationId)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['placements', index, 'applicationId'],
          message: 'Each allocated application can be finalized only once.',
        });
      }
      seenApplicationIds.add(placement.applicationId);
    }
  });

export const updatePlacementRunStatusSchema = z.object({
  status: z.literal('FAILED'),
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
export type PlacementApplicationStudentGroupsQueryDTO = z.infer<
  typeof placementApplicationStudentGroupsQuerySchema
>;
export type PlacementApplicationSummaryQueryDTO = z.infer<
  typeof placementApplicationSummaryQuerySchema
>;
export type PlacementRunListQueryDTO = z.infer<
  typeof placementRunListQuerySchema
>;
export type CreatePlacementRunDTO = z.infer<typeof createPlacementRunSchema>;
export type FinalizePlacementRunDTO = z.infer<
  typeof finalizePlacementRunSchema
>;
export type UpdatePlacementRunStatusDTO = z.infer<
  typeof updatePlacementRunStatusSchema
>;
export type ReviewPlacementRunDTO = z.infer<typeof reviewPlacementRunSchema>;
