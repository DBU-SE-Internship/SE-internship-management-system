import { z } from 'zod';
import { DEPARTMENT_HEAD_REPORT_TYPES } from '../types/reports.types';

const reportStatusOptions: Record<string, readonly string[]> = {
  PLACEMENTS: ['ASSIGNED', 'ACTIVE', 'COMPLETED', 'TERMINATED'],
  COMPANIES: ['PENDING', 'ACTIVE', 'SUSPENDED', 'EXPIRED'],
  MENTOR_WORKLOAD: ['ACTIVE', 'INACTIVE', 'PENDING_PASSWORD_CHANGE'],
  ATTENDANCE: ['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'],
  APPLICATIONS: ['PENDING', 'APPROVED', 'REJECTED', 'WITHDRAWN'],
  DEFENSES: ['SCHEDULED', 'IN_PROGRESS', 'EVALUATED', 'ABSENT', 'RESCHEDULED'],
  ACADEMIC_RESULTS: [],
};

function validateDateRange(
  filters: { from?: string; to?: string },
  context: z.RefinementCtx
): void {
  if (filters.from && filters.to && filters.from > filters.to) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['from'],
      message: 'Start date cannot be after end date.',
    });
  }
}

export const departmentHeadReportQuerySchema = z
  .object({
    reportType: z.enum(DEPARTMENT_HEAD_REPORT_TYPES),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    academicYear: z.string().trim().min(1).max(32).optional(),
    student: z.string().trim().min(1).max(120).optional(),
    company: z.string().trim().min(1).max(160).optional(),
    mentor: z.string().trim().min(1).max(120).optional(),
    status: z.string().trim().min(1).max(32).optional(),
    from: z.string().date().optional(),
    to: z.string().date().optional(),
  })
  .superRefine((filters, context) => {
    validateDateRange(filters, context);
    if (
      filters.status &&
      !reportStatusOptions[filters.reportType].includes(filters.status)
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['status'],
        message: `Status is not supported for the ${filters.reportType.toLowerCase()} report.`,
      });
    }
  });

export const departmentHeadReportsOverviewQuerySchema = z.object({
  academicYear: z.string().trim().min(1).max(32).optional(),
});

export type DepartmentHeadReportQueryDTO = z.infer<
  typeof departmentHeadReportQuerySchema
>;
export type DepartmentHeadReportsOverviewQueryDTO = z.infer<
  typeof departmentHeadReportsOverviewQuerySchema
>;
