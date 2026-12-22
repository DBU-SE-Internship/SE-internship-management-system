import { z } from 'zod';
import {
  hasNoDigits,
  isValidPersonName,
  meaningfulTextField,
  optionalMeaningfulTextField,
  optionalNoDigitTextField,
} from './validation.helpers';

export const updateRecommendationTemplateSchema = z.object({
  signerName: z
    .string()
    .trim()
    .max(120, 'Signer name cannot exceed 120 characters.')
    .superRefine((value, ctx) => {
      if (!value) return;
      if (!hasNoDigits(value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Signer name cannot contain numbers.',
        });
        return;
      }
      if (!isValidPersonName(value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            'Signer name must contain only valid letters, spaces, hyphens, or apostrophes.',
        });
      }
    }),
  signerTitle: optionalNoDigitTextField('Signer title', 120),
  defaultRecommendation: optionalMeaningfulTextField(
    'Default recommendation statement',
    2500
  ),
});

export type UpdateRecommendationTemplateFormValues = z.infer<
  typeof updateRecommendationTemplateSchema
>;

export const issueRecommendationLetterSchema = z.object({
  issueDateText: z
    .string()
    .trim()
    .min(3, 'Issue date text is required.')
    .max(80, 'Issue date cannot exceed 80 characters.'),
  signerName: z
    .string()
    .trim()
    .max(120, 'Signer name cannot exceed 120 characters.')
    .superRefine((value, ctx) => {
      if (!value) return;
      if (!hasNoDigits(value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Signer name cannot contain numbers.',
        });
        return;
      }
      if (!isValidPersonName(value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            'Signer name must contain only valid letters, spaces, hyphens, or apostrophes.',
        });
      }
    }),
  signerTitle: optionalNoDigitTextField('Signer title', 120),
  internshipDetails: meaningfulTextField('Internship details', 5, 1000),
  performanceSummary: optionalMeaningfulTextField('Performance summary', 1500),
  recommendationStatement: meaningfulTextField(
    'Recommendation statement',
    10,
    2500
  ),
});

export type IssueRecommendationLetterFormValues = z.infer<
  typeof issueRecommendationLetterSchema
>;
