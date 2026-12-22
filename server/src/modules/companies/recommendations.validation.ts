import { z } from 'zod';
import type { RecommendationFieldLayout } from './recommendations.types';
import {
  optionalNoDigitTextNullable,
  optionalPersonNameSchema,
} from './companies.validation.helpers';

export const DEFAULT_RECOMMENDATION_FIELD_LAYOUT: RecommendationFieldLayout = {
  companyLogo: {
    visible: true,
    x: 8,
    y: 6,
    width: 18,
    height: 9,
    fontSize: 12,
  },
  companyName: {
    visible: true,
    x: 28,
    y: 7,
    width: 64,
    fontSize: 18,
    fontWeight: 'bold',
    align: 'left',
  },
  issueDate: {
    visible: true,
    x: 28,
    y: 12,
    width: 64,
    fontSize: 11,
    fontWeight: 'normal',
    align: 'left',
  },
  studentName: {
    visible: true,
    x: 8,
    y: 22,
    width: 84,
    fontSize: 15,
    fontWeight: 'bold',
    align: 'left',
  },
  studentId: {
    visible: true,
    x: 8,
    y: 26,
    width: 84,
    fontSize: 11,
    fontWeight: 'normal',
    align: 'left',
  },
  internshipDetails: {
    visible: true,
    x: 8,
    y: 32,
    width: 84,
    fontSize: 11,
    fontWeight: 'normal',
    align: 'left',
  },
  performanceSummary: {
    visible: true,
    x: 8,
    y: 44,
    width: 84,
    fontSize: 11,
    fontWeight: 'normal',
    align: 'left',
  },
  recommendationStatement: {
    visible: true,
    x: 8,
    y: 57,
    width: 84,
    fontSize: 11,
    fontWeight: 'normal',
    align: 'left',
  },
  authorizedSignature: {
    visible: true,
    x: 8,
    y: 77,
    width: 24,
    height: 8,
    fontSize: 11,
  },
  signerNameTitle: {
    visible: true,
    x: 8,
    y: 86,
    width: 50,
    fontSize: 11,
    fontWeight: 'bold',
    align: 'left',
  },
};

const fieldPositionSchema = z.object({
  visible: z.boolean(),
  x: z.number().min(0).max(95),
  y: z.number().min(0).max(95),
  width: z.number().min(5).max(100),
  height: z.number().min(2).max(100).optional(),
  fontSize: z.number().min(8).max(32),
  fontWeight: z.enum(['normal', 'bold']).optional(),
  align: z.enum(['left', 'center', 'right']).optional(),
});

export const recommendationFieldLayoutSchema = z.object({
  companyLogo: fieldPositionSchema,
  companyName: fieldPositionSchema,
  issueDate: fieldPositionSchema,
  studentName: fieldPositionSchema,
  studentId: fieldPositionSchema,
  internshipDetails: fieldPositionSchema,
  performanceSummary: fieldPositionSchema,
  recommendationStatement: fieldPositionSchema,
  authorizedSignature: fieldPositionSchema,
  signerNameTitle: fieldPositionSchema,
});

export const assetKindParamsSchema = z.object({
  assetKind: z.enum(['template', 'logo', 'signature']),
});

export const studentLetterIdParamsSchema = z.object({
  letterId: z.string().trim().min(1, 'Recommendation letter ID is required'),
});

export const updateRecommendationTemplateSchema = z
  .object({
    signerName: optionalPersonNameSchema('Signer name', 2, 120).nullable().optional(),
    signerTitle: optionalNoDigitTextNullable('Signer title', 120, 2),
    defaultRecommendation: z
      .string()
      .trim()
      .max(3000, 'Default recommendation statement cannot exceed 3000 characters')
      .optional(),
    fieldLayout: recommendationFieldLayoutSchema.optional(),
  })
  .strict();

export const issueRecommendationLetterSchema = z
  .object({
    recommendationStatement: z
      .string({ required_error: 'Recommendation statement is required' })
      .trim()
      .min(10, 'Recommendation statement must be at least 10 characters')
      .max(3500, 'Recommendation statement cannot exceed 3500 characters'),
    performanceSummary: z
      .string()
      .trim()
      .min(2, 'Performance summary must be at least 2 characters')
      .max(1500, 'Performance summary cannot exceed 1500 characters')
      .optional(),
    internshipDetails: z
      .string()
      .trim()
      .min(2, 'Internship details must be at least 2 characters')
      .max(1000, 'Internship details cannot exceed 1000 characters')
      .optional(),
    issueDateText: z
      .string()
      .trim()
      .min(2, 'Issue date must be at least 2 characters')
      .max(60, 'Issue date cannot exceed 60 characters')
      .optional(),
    signerName: optionalPersonNameSchema('Signer name', 2, 120).nullable().optional(),
    signerTitle: optionalNoDigitTextNullable('Signer title', 120, 2),
    fieldLayout: recommendationFieldLayoutSchema.optional(),
  })
  .strict();

export type AssetKindParamsDTO = z.infer<typeof assetKindParamsSchema>;
export type UpdateRecommendationTemplateDTO = z.infer<
  typeof updateRecommendationTemplateSchema
>;
export type IssueRecommendationLetterDTO = z.infer<
  typeof issueRecommendationLetterSchema
>;
