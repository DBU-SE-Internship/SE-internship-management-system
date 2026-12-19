import { z } from 'zod';

const optionalTrimmedText = (maxLength: number, fieldLabel: string) =>
  z
    .string()
    .trim()
    .max(maxLength, `${fieldLabel} must not exceed ${maxLength} characters.`)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined));

const optionalDateString = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined))
  .refine(
    (value) => !value || !Number.isNaN(new Date(value).getTime()),
    'Invalid date format.'
  );

const reportBodyBaseSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Report title must be at least 3 characters.')
    .max(180, 'Report title must not exceed 180 characters.'),
  summary: z
    .string()
    .trim()
    .min(10, 'Abstract / summary must be at least 10 characters.')
    .max(4000, 'Abstract / summary must not exceed 4000 characters.'),
  fileUrl: z
    .string()
    .trim()
    .min(1, 'Uploaded report document (fileUrl) is required.')
    .max(300, 'File URL is too long.')
    .refine(
      (value) => value.startsWith('/api/student/report-files/'),
      'Invalid report document URL.'
    ),
  fileName: optionalTrimmedText(180, 'File name'),
  weekStartDate: optionalDateString,
  weekEndDate: optionalDateString,
  mondayActivity: optionalTrimmedText(1500, 'Monday activity'),
  tuesdayActivity: optionalTrimmedText(1500, 'Tuesday activity'),
  wednesdayActivity: optionalTrimmedText(1500, 'Wednesday activity'),
  thursdayActivity: optionalTrimmedText(1500, 'Thursday activity'),
  fridayActivity: optionalTrimmedText(1500, 'Friday activity'),
  saturdayActivity: optionalTrimmedText(1500, 'Saturday activity'),
  sundayActivity: optionalTrimmedText(1500, 'Sunday activity'),
});

export const reportIdParamSchema = z.object({
  reportId: z.string().trim().min(1, 'Report ID is required.'),
});

export const reportFileIdParamSchema = z.object({
  fileId: z.string().trim().min(1, 'File ID is required.'),
});

export const reportFilterQuerySchema = z.object({
  reportType: z.enum(['WEEKLY', 'FINAL']).optional(),
  status: z.enum(['SUBMITTED', 'REVISION_REQUESTED', 'APPROVED']).optional(),
});

export const submitReportSchema = reportBodyBaseSchema
  .extend({
    reportType: z.enum(['WEEKLY', 'FINAL']),
    weekNumber: z.coerce
      .number()
      .int('Week number must be a whole number.')
      .min(1, 'Week number must be at least 1.')
      .max(52, 'Week number cannot exceed 52.')
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.reportType === 'WEEKLY' && data.weekNumber === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['weekNumber'],
        message: 'Week number is required for weekly internship reports.',
      });
    }
    if (
      data.weekStartDate &&
      data.weekEndDate &&
      new Date(data.weekEndDate).getTime() < new Date(data.weekStartDate).getTime()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['weekEndDate'],
        message: 'Week end date cannot be earlier than week start date.',
      });
    }
  });

export const updateReportSchema = reportBodyBaseSchema
  .extend({
    fileUrl: z
      .string()
      .trim()
      .min(1, 'Uploaded report document (fileUrl) is required.')
      .max(300, 'File URL is too long.')
      .refine(
        (value) => value.startsWith('/api/student/report-files/'),
        'Invalid report document URL.'
      )
      .optional(),
    weekNumber: z.coerce
      .number()
      .int('Week number must be a whole number.')
      .min(1, 'Week number must be at least 1.')
      .max(52, 'Week number cannot exceed 52.')
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.weekStartDate &&
      data.weekEndDate &&
      new Date(data.weekEndDate).getTime() < new Date(data.weekStartDate).getTime()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['weekEndDate'],
        message: 'Week end date cannot be earlier than week start date.',
      });
    }
  });

export const resubmitReportSchema = reportBodyBaseSchema.superRefine(
  (data, ctx) => {
    if (
      data.weekStartDate &&
      data.weekEndDate &&
      new Date(data.weekEndDate).getTime() < new Date(data.weekStartDate).getTime()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['weekEndDate'],
        message: 'Week end date cannot be earlier than week start date.',
      });
    }
  }
);

export const weeklyTemplatePdfSchema = z.object({
  weekNumber: z.coerce.number().int().min(1).max(52).optional(),
  title: optionalTrimmedText(180, 'Report title'),
  summary: optionalTrimmedText(4000, 'Abstract'),
  weekStartDate: optionalDateString,
  weekEndDate: optionalDateString,
  mondayActivity: optionalTrimmedText(1500, 'Monday activity'),
  tuesdayActivity: optionalTrimmedText(1500, 'Tuesday activity'),
  wednesdayActivity: optionalTrimmedText(1500, 'Wednesday activity'),
  thursdayActivity: optionalTrimmedText(1500, 'Thursday activity'),
  fridayActivity: optionalTrimmedText(1500, 'Friday activity'),
  saturdayActivity: optionalTrimmedText(1500, 'Saturday activity'),
  sundayActivity: optionalTrimmedText(1500, 'Sunday activity'),
});

export type ReportIdParamDTO = z.infer<typeof reportIdParamSchema>;
export type ReportFileIdParamDTO = z.infer<typeof reportFileIdParamSchema>;
export type ReportFilterQueryDTO = z.infer<typeof reportFilterQuerySchema>;
export type SubmitReportDTO = z.infer<typeof submitReportSchema>;
export type UpdateReportDTO = z.infer<typeof updateReportSchema>;
export type ResubmitReportDTO = z.infer<typeof resubmitReportSchema>;
export type WeeklyTemplatePdfDTO = z.infer<typeof weeklyTemplatePdfSchema>;
