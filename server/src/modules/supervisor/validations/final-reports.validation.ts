import { z } from 'zod';
import type { DbuFinalReportAssessmentDTO } from '../types/final-reports.types';

const EMPTY_DBU_ASSESSMENT_DEFAULTS: DbuFinalReportAssessmentDTO = {
  organizationBenefit: '',
  functionalArea: '',
  functionalAreaStrengths: '',
  overallExperienceRating: null,
  observedDevelopment: '',
  completedProjectsSummary: '',
  projectRating: null,
  wouldEmployAgain: null,
  employAgainReason: '',
};

const overallExperienceRatingSchema = z.enum([
  'EXCELLENT',
  'GOOD',
  'AVERAGE',
  'UNSATISFACTORY',
]);

const projectRatingSchema = z.enum([
  'EXCELLENT',
  'VERY_GOOD',
  'GOOD',
  'SATISFACTORY',
  'FAIL',
]);

const employAgainSchema = z.enum(['YES', 'NO', 'MAYBE']);

export const dbuAssessmentDraftSchema = z
  .object({
    organizationBenefit: z.string().trim().max(3000).default(''),
    functionalArea: z.string().trim().max(250).default(''),
    functionalAreaStrengths: z.string().trim().max(3000).default(''),
    overallExperienceRating: overallExperienceRatingSchema.nullable().default(null),
    observedDevelopment: z.string().trim().max(3000).default(''),
    completedProjectsSummary: z.string().trim().max(4000).default(''),
    projectRating: projectRatingSchema.nullable().default(null),
    wouldEmployAgain: employAgainSchema.nullable().default(null),
    employAgainReason: z.string().trim().max(2000).default(''),
  })
  .partial();

const dbuAssessmentSubmitSchema = z.object({
  organizationBenefit: z
    .string()
    .trim()
    .min(10, 'Describe how the intern benefited your organization (min 10 characters).')
    .max(3000),
  functionalArea: z
    .string()
    .trim()
    .min(2, 'Specify the functional area where the intern was occupied.')
    .max(250),
  functionalAreaStrengths: z
    .string()
    .trim()
    .min(10, 'Comment on the intern’s strengths for this functional area (min 10 characters).')
    .max(3000),
  overallExperienceRating: overallExperienceRatingSchema,
  observedDevelopment: z
    .string()
    .trim()
    .min(10, 'Describe observed skill and professional development (min 10 characters).')
    .max(3000),
  completedProjectsSummary: z
    .string()
    .trim()
    .min(10, 'Describe the project(s) completed by the intern (min 10 characters).')
    .max(4000),
  projectRating: projectRatingSchema,
  wouldEmployAgain: employAgainSchema,
  employAgainReason: z.string().trim().max(2000).optional(),
});

export const listFinalReportsQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z.enum(['NOT_STARTED', 'DRAFT', 'SUBMITTED']).optional(),
});

export const saveFinalReportDraftSchema = z.object({
  completionSummary: z.string().trim().max(5000).default(''),
  tasksOverview: z.string().trim().max(4000).optional(),
  attendanceOverview: z.string().trim().max(4000).optional(),
  strengths: z.string().trim().max(3000).optional(),
  areasForImprovement: z.string().trim().max(3000).optional(),
  recommendation: z.string().trim().max(3000).optional(),
  dbuAssessment: dbuAssessmentDraftSchema.optional(),
});

export const submitFinalReportSchema = z.object({
  completionSummary: z
    .string()
    .trim()
    .min(20, 'Completion summary must be at least 20 characters.')
    .max(5000),
  tasksOverview: z
    .string()
    .trim()
    .min(10, 'Tasks overview must be at least 10 characters.')
    .max(4000),
  attendanceOverview: z
    .string()
    .trim()
    .min(10, 'Attendance overview must be at least 10 characters.')
    .max(4000),
  strengths: z
    .string()
    .trim()
    .min(10, 'Strengths must be at least 10 characters.')
    .max(3000),
  areasForImprovement: z.string().trim().max(3000).optional(),
  recommendation: z
    .string()
    .trim()
    .min(10, 'Recommendation must be at least 10 characters.')
    .max(3000),
  dbuAssessment: dbuAssessmentSubmitSchema,
});

export const listSubmittedReportsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  search: z.string().trim().max(120).optional(),
});

export function parseStoredDbuAssessment(
  raw: unknown
): DbuFinalReportAssessmentDTO | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }

  const parsed = dbuAssessmentDraftSchema.safeParse(raw);
  if (!parsed.success) {
    return null;
  }

  return {
    ...EMPTY_DBU_ASSESSMENT_DEFAULTS,
    ...parsed.data,
  };
}
