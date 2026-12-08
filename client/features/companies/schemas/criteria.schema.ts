import { z } from 'zod';

export const UNIVERSITY_GRADING_SCALE_MAX = 4.0;

export const createCapacityFormSchema = z.object({
  academicYear: z
    .string()
    .trim()
    .regex(
      /^\d{4}(\/\d{2,4})?$/,
      'Academic year must be in format YYYY or YYYY/YY (e.g. 2026/27)'
    ),
  semester: z.enum(['FIRST', 'SECOND', 'SUMMER'], {
    message: 'Semester is required',
  }),
  totalCapacity: z
    .string()
    .trim()
    .min(1, 'Total capacity is required')
    .refine((val) => /^\d+$/.test(val), 'Total capacity must be a whole integer')
    .refine(
      (val) => {
        const parsed = Number(val);
        return parsed >= 1 && parsed <= 1000;
      },
      'Total capacity must be between 1 and 1000 students'
    ),
});

export type CreateCapacityFormValues = z.infer<typeof createCapacityFormSchema>;

export const academicEligibilityFormSchema = z
  .object({
    noMinimumCgpa: z.boolean(),
    minimumCgpa: z.string().trim(),
    academicEligibilityNote: z
      .string()
      .trim()
      .max(500, 'Academic eligibility note cannot exceed 500 characters'),
  })
  .superRefine((data, ctx) => {
    if (!data.noMinimumCgpa) {
      if (!data.minimumCgpa) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['minimumCgpa'],
          message:
            'Enter a minimum CGPA or select "No minimum CGPA required".',
        });
        return;
      }

      if (!/^\d(\.\d{1,2})?$/.test(data.minimumCgpa)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['minimumCgpa'],
          message: 'Enter a valid CGPA with up to 2 decimal places (e.g. 2.75).',
        });
        return;
      }

      const num = Number(data.minimumCgpa);
      if (Number.isNaN(num) || num < 0 || num > UNIVERSITY_GRADING_SCALE_MAX) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['minimumCgpa'],
          message: `CGPA must be between 0.00 and ${UNIVERSITY_GRADING_SCALE_MAX.toFixed(2)}.`,
        });
      }
    }
  });

export type AcademicEligibilityFormValues = z.infer<
  typeof academicEligibilityFormSchema
>;

export const technicalSkillFormSchema = z.object({
  skillName: z
    .string()
    .trim()
    .min(1, 'Skill name is required')
    .max(100, 'Skill name cannot exceed 100 characters'),
  category: z
    .string()
    .trim()
    .max(60, 'Category cannot exceed 60 characters'),
  requirementType: z.enum(['MANDATORY', 'PREFERRED'], {
    message: 'Requirement classification is required',
  }),
});

export type TechnicalSkillFormValues = z.infer<typeof technicalSkillFormSchema>;

export const certificationFormSchema = z.object({
  certificationName: z
    .string()
    .trim()
    .min(2, 'Certification name must be at least 2 characters')
    .max(150, 'Certification name cannot exceed 150 characters'),
  issuingOrganization: z
    .string()
    .trim()
    .max(120, 'Issuing organization cannot exceed 120 characters'),
  requirementType: z.enum(['MANDATORY', 'PREFERRED'], {
    message: 'Requirement classification is required',
  }),
});

export type CertificationFormValues = z.infer<typeof certificationFormSchema>;

export const prerequisiteCourseFormSchema = z.object({
  courseCode: z
    .string()
    .trim()
    .max(24, 'Course code cannot exceed 24 characters'),
  courseName: z
    .string()
    .trim()
    .min(2, 'Course name must be at least 2 characters')
    .max(150, 'Course name cannot exceed 150 characters'),
  requirementType: z.enum(['MANDATORY', 'PREFERRED'], {
    message: 'Requirement classification is required',
  }),
});

export type PrerequisiteCourseFormValues = z.infer<
  typeof prerequisiteCourseFormSchema
>;

export const workModalityFormSchema = z.object({
  workModality: z.enum(['ON_SITE', 'HYBRID', 'REMOTE'], {
    message: 'Select a work modality',
  }),
});

export type WorkModalityFormValues = z.infer<typeof workModalityFormSchema>;

export function createAllocationPreferenceFormSchema(maxSlots: number) {
  return z
    .object({
      allocationPreferenceType: z.enum(['NONE', 'FEMALE_RESERVED_SLOTS'], {
        message: 'Select an allocation preference',
      }),
      reservedSlotsCount: z.string().trim(),
      allocationPolicyCode: z
        .string()
        .trim()
        .max(64, 'Policy code cannot exceed 64 characters'),
      allocationPolicyJustification: z
        .string()
        .trim()
        .max(500, 'Policy justification cannot exceed 500 characters'),
    })
    .superRefine((data, ctx) => {
      if (data.allocationPreferenceType === 'FEMALE_RESERVED_SLOTS') {
        if (!/^\d+$/.test(data.reservedSlotsCount)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['reservedSlotsCount'],
            message: 'Reserved slots count must be a whole integer of at least 1.',
          });
        } else {
          const count = Number(data.reservedSlotsCount);
          if (count < 1 || count > maxSlots) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['reservedSlotsCount'],
              message: `Reserved slots must be between 1 and ${maxSlots} (announcement capacity).`,
            });
          }
        }

        if (!data.allocationPolicyCode) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['allocationPolicyCode'],
            message: 'A university policy code is required.',
          });
        }

        if (data.allocationPolicyJustification.length < 10) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['allocationPolicyJustification'],
            message:
              'Provide a policy justification of at least 10 characters for university authorization.',
          });
        }
      }
    });
}

export type AllocationPreferenceFormValues = {
  allocationPreferenceType: 'NONE' | 'FEMALE_RESERVED_SLOTS';
  reservedSlotsCount: string;
  allocationPolicyCode: string;
  allocationPolicyJustification: string;
};
