import { z } from 'zod';

export const createPlacementRunSchema = z.object({
  academicYear: z
    .string()
    .trim()
    .regex(/^\d{4}$/, 'Enter a four-digit calendar year, such as 2026.'),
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
    candidateId: z.string().optional(),
    applicationId: z.string().nullable(),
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
    applicationStatus: z.enum([
      'PENDING',
      'APPROVED',
      'REJECTED',
      'WITHDRAWN',
      'NOT_SUBMITTED',
    ]),
    sourceSnapshot: z
      .object({
        applicationUpdatedAt: z.string().datetime().nullable(),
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
        totalStudentsProcessed: z.number().int().nonnegative().optional(),
        studentsWithApplications: z.number().int().nonnegative().optional(),
        studentsWithoutApplications: z.number().int().nonnegative().optional(),
        manualReviewStudentCount: z.number().int().nonnegative().optional(),
        unallocatedStudentCount: z.number().int().nonnegative().optional(),
      })
      .passthrough(),
    applications: z.array(matchingApplicationSchema),
    opportunities: z.array(matchingOpportunitySchema),
  })
  .passthrough();

export type CreatePlacementRunValues = z.infer<
  typeof createPlacementRunSchema
>;
