import { z } from 'zod';

export const UNIVERSITY_GRADING_SCALE_MIN = 0.0;
export const UNIVERSITY_GRADING_SCALE_MAX = 4.0;

const requirementTypeSchema = z.enum(['MANDATORY', 'PREFERRED'], {
  required_error: 'Requirement type must be MANDATORY or PREFERRED',
});

const workModalitySchema = z.enum(['ON_SITE', 'HYBRID', 'REMOTE'], {
  required_error: 'Work modality must be ON_SITE, HYBRID, or REMOTE',
});

const optionalTrimmedString = (maxLength: number, fieldLabel: string) =>
  z
    .string()
    .trim()
    .max(maxLength, `${fieldLabel} cannot exceed ${maxLength} characters`)
    .nullable()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null));

export const skillIdParamsSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity announcement ID is required'),
  skillId: z.string().trim().min(1, 'Skill ID is required'),
});

export const certificationIdParamsSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity announcement ID is required'),
  certificationId: z.string().trim().min(1, 'Certification ID is required'),
});

export const courseIdParamsSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity announcement ID is required'),
  courseId: z.string().trim().min(1, 'Prerequisite course ID is required'),
});

/**
 * #376: Academic eligibility validation against university 4.00 CGPA grading scale.
 */
export const updateAcademicEligibilitySchema = z
  .object({
    minimumCgpa: z
      .number({
        invalid_type_error: 'Minimum CGPA must be a number or null',
      })
      .min(
        UNIVERSITY_GRADING_SCALE_MIN,
        `Minimum CGPA cannot be less than ${UNIVERSITY_GRADING_SCALE_MIN.toFixed(2)}`
      )
      .max(
        UNIVERSITY_GRADING_SCALE_MAX,
        `Minimum CGPA cannot exceed the university grading scale maximum of ${UNIVERSITY_GRADING_SCALE_MAX.toFixed(2)}`
      )
      .refine(
        (value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6,
        'Minimum CGPA may have at most 2 decimal places'
      )
      .nullable(),
    academicEligibilityNote: optionalTrimmedString(
      500,
      'Academic eligibility note'
    ),
  })
  .strict();

/**
 * #377: Technical skills validation (single item or batch).
 */
export const skillInputSchema = z
  .object({
    skillName: z
      .string({ required_error: 'Skill name is required' })
      .trim()
      .min(1, 'Skill name is required')
      .max(100, 'Skill name cannot exceed 100 characters'),
    category: optionalTrimmedString(60, 'Skill category'),
    requirementType: requirementTypeSchema.default('MANDATORY'),
  })
  .strict();

export const addSkillsSchema = z.union([
  skillInputSchema,
  z
    .object({
      skills: z
        .array(skillInputSchema)
        .min(1, 'At least one technical skill is required')
        .max(30, 'Cannot add more than 30 skills in a single request'),
    })
    .strict(),
]);

export const updateSkillSchema = z
  .object({
    skillName: z
      .string()
      .trim()
      .min(1, 'Skill name cannot be empty')
      .max(100, 'Skill name cannot exceed 100 characters')
      .optional(),
    category: optionalTrimmedString(60, 'Skill category'),
    requirementType: requirementTypeSchema.optional(),
  })
  .strict()
  .refine((data) => Object.values(data).some((val) => val !== undefined), {
    message: 'At least one skill field must be provided for update.',
  });

/**
 * #378: Certification requirements validation (single item or batch).
 */
export const certificationInputSchema = z
  .object({
    certificationName: z
      .string({ required_error: 'Certification name is required' })
      .trim()
      .min(2, 'Certification name must be at least 2 characters')
      .max(150, 'Certification name cannot exceed 150 characters'),
    issuingOrganization: optionalTrimmedString(120, 'Issuing organization'),
    requirementType: requirementTypeSchema.default('PREFERRED'),
  })
  .strict();

export const addCertificationsSchema = z.union([
  certificationInputSchema,
  z
    .object({
      certifications: z
        .array(certificationInputSchema)
        .min(1, 'At least one certification is required')
        .max(20, 'Cannot add more than 20 certifications in a single request'),
    })
    .strict(),
]);

export const updateCertificationSchema = z
  .object({
    certificationName: z
      .string()
      .trim()
      .min(2, 'Certification name must be at least 2 characters')
      .max(150, 'Certification name cannot exceed 150 characters')
      .optional(),
    issuingOrganization: optionalTrimmedString(120, 'Issuing organization'),
    requirementType: requirementTypeSchema.optional(),
  })
  .strict()
  .refine((data) => Object.values(data).some((val) => val !== undefined), {
    message: 'At least one certification field must be provided for update.',
  });

/**
 * #379: Prerequisite courses validation (single item or batch).
 */
export const prerequisiteCourseInputSchema = z
  .object({
    courseCode: optionalTrimmedString(24, 'Course code'),
    courseName: z
      .string({ required_error: 'Course name is required' })
      .trim()
      .min(2, 'Course name must be at least 2 characters')
      .max(150, 'Course name cannot exceed 150 characters'),
    requirementType: requirementTypeSchema.default('MANDATORY'),
  })
  .strict();

export const addPrerequisiteCoursesSchema = z.union([
  prerequisiteCourseInputSchema,
  z
    .object({
      courses: z
        .array(prerequisiteCourseInputSchema)
        .min(1, 'At least one prerequisite course is required')
        .max(25, 'Cannot add more than 25 courses in a single request'),
    })
    .strict(),
]);

export const updatePrerequisiteCourseSchema = z
  .object({
    courseCode: optionalTrimmedString(24, 'Course code'),
    courseName: z
      .string()
      .trim()
      .min(2, 'Course name must be at least 2 characters')
      .max(150, 'Course name cannot exceed 150 characters')
      .optional(),
    requirementType: requirementTypeSchema.optional(),
  })
  .strict()
  .refine((data) => Object.values(data).some((val) => val !== undefined), {
    message: 'At least one prerequisite course field must be provided for update.',
  });

/**
 * #380: Work modality validation.
 */
export const updateWorkModalitySchema = z
  .object({
    workModality: workModalitySchema,
  })
  .strict();

/**
 * #381: University-policy-compliant gender-related allocation preferences.
 * Rejects unsupported or discriminatory allocation fields via strict schema & enum.
 */
export const updateAllocationPreferenceSchema = z
  .object({
    allocationPreferenceType: z.enum(['NONE', 'FEMALE_RESERVED_SLOTS'], {
      required_error:
        'Allocation preference type must be NONE or FEMALE_RESERVED_SLOTS',
    }),
    reservedSlotsCount: z
      .number({
        invalid_type_error: 'Reserved slots count must be a whole integer',
      })
      .int('Reserved slots count must be a whole integer')
      .min(1, 'Reserved slots count must be at least 1')
      .nullable()
      .optional(),
    allocationPolicyCode: optionalTrimmedString(64, 'Allocation policy code'),
    allocationPolicyJustification: optionalTrimmedString(
      500,
      'Allocation policy justification'
    ),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.allocationPreferenceType === 'FEMALE_RESERVED_SLOTS') {
      if (data.reservedSlotsCount === undefined || data.reservedSlotsCount === null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['reservedSlotsCount'],
          message:
            'Reserved slots count is required when requesting female reserved slots.',
        });
      }
      if (!data.allocationPolicyCode) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['allocationPolicyCode'],
          message:
            'A university policy code is required to request gender-related allocation preferences.',
        });
      }
      if (
        !data.allocationPolicyJustification ||
        data.allocationPolicyJustification.length < 10
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['allocationPolicyJustification'],
          message:
            'Please provide a policy justification of at least 10 characters for university review.',
        });
      }
    } else if (
      data.reservedSlotsCount !== undefined &&
      data.reservedSlotsCount !== null
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['reservedSlotsCount'],
        message: 'Reserved slots count must be omitted or null when preference is NONE.',
      });
    }
  });

export const authorizeAllocationPolicySchema = z
  .object({
    decision: z.enum(['APPROVED', 'REJECTED'], {
      required_error: 'Authorization decision must be APPROVED or REJECTED',
    }),
    note: optionalTrimmedString(500, 'Authorization note'),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.decision === 'REJECTED' && (!data.note || data.note.length < 5)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['note'],
        message:
          'A clear note of at least 5 characters is required when rejecting an allocation preference.',
      });
    }
  });

export type SkillIdParamsDTO = z.infer<typeof skillIdParamsSchema>;
export type CertificationIdParamsDTO = z.infer<typeof certificationIdParamsSchema>;
export type CourseIdParamsDTO = z.infer<typeof courseIdParamsSchema>;
export type UpdateAcademicEligibilityDTO = z.infer<typeof updateAcademicEligibilitySchema>;
export type SkillInputDTO = z.infer<typeof skillInputSchema>;
export type AddSkillsDTO = z.infer<typeof addSkillsSchema>;
export type UpdateSkillDTO = z.infer<typeof updateSkillSchema>;
export type CertificationInputDTO = z.infer<typeof certificationInputSchema>;
export type AddCertificationsDTO = z.infer<typeof addCertificationsSchema>;
export type UpdateCertificationDTO = z.infer<typeof updateCertificationSchema>;
export type PrerequisiteCourseInputDTO = z.infer<typeof prerequisiteCourseInputSchema>;
export type AddPrerequisiteCoursesDTO = z.infer<typeof addPrerequisiteCoursesSchema>;
export type UpdatePrerequisiteCourseDTO = z.infer<typeof updatePrerequisiteCourseSchema>;
export type UpdateWorkModalityDTO = z.infer<typeof updateWorkModalitySchema>;
export type UpdateAllocationPreferenceDTO = z.infer<
  typeof updateAllocationPreferenceSchema
>;
export type AuthorizeAllocationPolicyDTO = z.infer<
  typeof authorizeAllocationPolicySchema
>;
