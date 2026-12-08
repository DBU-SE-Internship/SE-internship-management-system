import { z } from 'zod';

export const createPlacementRunSchema = z.object({
  academicYear: z
    .string()
    .trim()
    .min(1, 'Academic year is required.')
    .max(32, 'Academic year must be 32 characters or fewer.'),
});

const placementDateSchema = z
  .string()
  .min(1, 'Placement date is required.')
  .refine((value) => !Number.isNaN(Date.parse(value)), 'Enter a valid date.');

export const finalizePlacementRunSchema = z
  .object({
    placements: z
      .array(
        z.object({
          applicationId: z.string().min(1),
          startDate: placementDateSchema,
          endDate: placementDateSchema,
        })
      )
      .max(1000),
  })
  .superRefine(({ placements }, context) => {
    const seenApplicationIds = new Set<string>();
    for (const [index, placement] of placements.entries()) {
      if (new Date(placement.endDate) <= new Date(placement.startDate)) {
        context.addIssue({
          code: 'custom',
          path: ['placements', index, 'endDate'],
          message: 'End date must be after start date.',
        });
      }
      if (seenApplicationIds.has(placement.applicationId)) {
        context.addIssue({
          code: 'custom',
          path: ['placements', index, 'applicationId'],
          message: 'An allocation can only be finalized once.',
        });
      }
      seenApplicationIds.add(placement.applicationId);
    }
  });

const studentSchema = z
  .object({
    userId: z.string(),
    studentId: z.string().nullable(),
    fullName: z.string(),
    email: z.string(),
    role: z.string(),
    portalType: z.string(),
    accountStatus: z.string(),
    profileAvailable: z.boolean(),
    profileUpdatedAt: z.string().datetime().nullable(),
    gender: z.enum(['MALE', 'FEMALE']).nullable(),
    enrollmentStatus: z.string().nullable(),
    cgpa: z.number().nullable(),
    department: z.string().nullable(),
    program: z.string().nullable(),
    batch: z.string().nullable(),
  })
  .passthrough();

const matchingApplicationSchema = z
  .object({
    applicationId: z.string(),
    student: studentSchema,
    opportunity: z
      .object({
        capacityId: z.string(),
        title: z.string(),
        companyId: z.string(),
        companyName: z.string(),
        academicYear: z.string(),
        location: z.string(),
        requiredSkills: z.array(z.string()),
        minimumGpa: z.number().nullable(),
        maleCapacity: z.number().int().nullable(),
        femaleCapacity: z.number().int().nullable(),
        capacityUpdatedAt: z.string(),
        companyUpdatedAt: z.string(),
      })
      .passthrough()
      .nullable(),
    preferenceRank: z.number().int(),
    preferredPosition: z.string().nullable(),
    preferredLocation: z.string(),
    skills: z.array(z.string()),
    applicationStatus: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'WITHDRAWN']),
    sourceSnapshot: z
      .object({
        applicationUpdatedAt: z.string().datetime(),
        studentUserUpdatedAt: z.string().datetime(),
        studentProfileUpdatedAt: z.string().datetime().nullable(),
        capacityUpdatedAt: z.string(),
        companyUpdatedAt: z.string(),
      })
      .passthrough(),
    eligibility: z
      .object({
        status: z.enum(['ELIGIBLE', 'INELIGIBLE', 'MANUAL_REVIEW']),
        reasons: z.array(z.string()),
      })
      .passthrough(),
    score: z
      .object({
        gpaScore: z.number().min(0).max(100).nullable(),
        skillMatchScore: z.number().min(0).max(100).nullable(),
        locationMatchScore: z.number().min(0).max(100).nullable(),
        finalScore: z.number().min(0).max(100).nullable(),
        unavailableCriteria: z.array(z.string()),
      })
      .passthrough(),
    allocation: z
      .object({
        status: z.enum([
          'ALLOCATED',
          'NOT_ALLOCATED',
          'MANUAL_REVIEW',
          'INELIGIBLE',
        ]),
        selected: z.boolean(),
        reasons: z.array(z.string()),
      })
      .passthrough(),
  })
  .passthrough();

const matchingOpportunitySchema = z
  .object({
    capacityId: z.string(),
    title: z.string(),
    companyId: z.string(),
    companyName: z.string(),
    totalSlots: z.number().int().nonnegative(),
    remainingSlots: z.number().int().nonnegative(),
    genderCapacityConfigured: z.boolean(),
    genderUsageKnown: z.boolean(),
    maleCapacity: z.number().int().nullable(),
    femaleCapacity: z.number().int().nullable(),
    maleUsedBeforeRun: z.number().int().nonnegative(),
    femaleUsedBeforeRun: z.number().int().nonnegative(),
    remainingMaleSlots: z.number().int().nullable(),
    remainingFemaleSlots: z.number().int().nullable(),
    requiredSkills: z.array(z.string()),
    minimumGpa: z.number().nullable(),
    allocatedTotal: z.number().int().nonnegative(),
    allocatedMale: z.number().int().nonnegative(),
    allocatedFemale: z.number().int().nonnegative(),
    manualReviewReasons: z.array(z.string()),
  })
  .passthrough();

export const placementMatchingResultSchema = z
  .object({
    schemaVersion: z.literal(1),
    academicYear: z.string().min(1),
    generatedAt: z.string().datetime(),
    scoring: z
      .object({
        formula: z.string(),
        gpaScaleMaximum: z.number().positive(),
        weights: z.object({
          gpa: z.number(),
          skills: z.number(),
          location: z.number(),
        }),
        locationPolicy: z.string(),
        missingSkillsPolicy: z.string(),
        excludedCriteria: z.array(z.string()),
      })
      .passthrough(),
    allocationObjective: z.array(z.string()),
    summary: z
      .object({
        applicationCount: z.number().int().nonnegative(),
        eligibleApplicationCount: z.number().int().nonnegative(),
        ineligibleApplicationCount: z.number().int().nonnegative(),
        manualReviewApplicationCount: z.number().int().nonnegative(),
        allocatedStudentCount: z.number().int().nonnegative(),
        unallocatedEligibleStudentCount: z.number().int().nonnegative(),
      })
      .passthrough(),
    applications: z.array(matchingApplicationSchema),
    opportunities: z.array(matchingOpportunitySchema),
  })
  .passthrough();

export type CreatePlacementRunValues = z.infer<
  typeof createPlacementRunSchema
>;
export type FinalizePlacementRunValues = z.infer<
  typeof finalizePlacementRunSchema
>;
