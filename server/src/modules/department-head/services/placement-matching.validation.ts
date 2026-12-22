import { z } from 'zod';

const matchingApplicationSnapshotSchema = z
  .object({
    candidateId: z.string().optional(),
    applicationId: z.string().nullable(),
    student: z
      .object({
        userId: z.string(),
        userUpdatedAt: z.string().datetime(),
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
      .passthrough(),
    opportunity: z
      .object({
        capacityId: z.string(),
        companyId: z.string(),
        title: z.string(),
        companyName: z.string(),
        academicYear: z.string(),
        location: z.string(),
        requiredSkills: z.array(z.string()),
        minimumGpa: z.number().nullable(),
        maleCapacity: z.number().int().nullable(),
        femaleCapacity: z.number().int().nullable(),
        capacityUpdatedAt: z.string().datetime(),
        companyUpdatedAt: z.string().datetime(),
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
    sourceSnapshot: z.object({
      applicationUpdatedAt: z.string().datetime().nullable(),
      studentUserUpdatedAt: z.string().datetime(),
      studentProfileUpdatedAt: z.string().datetime().nullable(),
      capacityUpdatedAt: z.string().datetime(),
      companyUpdatedAt: z.string().datetime(),
    }),
    eligibility: z
      .object({
        status: z.enum(['ELIGIBLE', 'INELIGIBLE', 'MANUAL_REVIEW']),
      })
      .passthrough(),
    score: z
      .object({
        finalScore: z.number().min(0).max(100).nullable(),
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
      })
      .passthrough(),
  })
  .passthrough();

export const placementMatchingStoredResultSchema = z
  .object({
    schemaVersion: z.literal(1),
    academicYear: z.string().min(1),
    generatedAt: z.string().datetime(),
    applications: z.array(matchingApplicationSnapshotSchema),
    opportunities: z.array(z.record(z.unknown())),
  })
  .passthrough();

export type PlacementMatchingStoredResult = z.infer<
  typeof placementMatchingStoredResultSchema
>;
export type PlacementMatchingStoredApplication =
  PlacementMatchingStoredResult['applications'][number];
