import { z } from 'zod';

const companyIdParamSchema = z.object({
  companyId: z.string().trim().min(1, 'Company ID is required'),
});

export const companyParamsSchema = companyIdParamSchema;

export const mentorParamsSchema = z.object({
  mentorId: z.string().trim().min(1, 'Mentor ID is required'),
});

export const studentParamsSchema = z.object({
  studentId: z.string().trim().min(1, 'Student ID is required').max(64),
});

export const studentListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional(),
  academicYear: z.string().trim().min(1).max(32).optional(),
  mentorAssignmentStatus: z
    .enum(['ALL', 'ASSIGNED', 'NOT_ASSIGNED'])
    .default('ALL'),
});

export const availableMentorListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional(),
});

export const createStudentMentorAssignmentSchema = z.object({
  mentorId: z.string().trim().min(1, 'Mentor ID is required').max(64),
});

export const assignStudentPlacementSchema = z.object({
  capacityId: z.string().trim().min(1, 'Internship capacity is required').max(64),
});

export const opportunityParamsSchema = companyIdParamSchema.extend({
  opportunityId: z.string().trim().min(1, 'Opportunity ID is required'),
});

export const mentorListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'PENDING_PASSWORD_CHANGE']).optional(),
});

export const mentorAssignedStudentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional(),
  academicYear: z.string().trim().min(1).max(32).optional(),
  status: z.enum(['ACTIVE', 'ENDED']).optional(),
  currentOnly: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
});

export const mentorWorkloadQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional(),
  accountStatus: z.enum(['ACTIVE', 'INACTIVE', 'PENDING_PASSWORD_CHANGE']).optional(),
});

export const updateMentorCapacitySchema = z.object({
  capacityEnabled: z.boolean(),
  maximumStudents: z.number().int().positive().max(2_147_483_647).optional(),
});

export const companyListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional(),
  status: z.enum(['PENDING', 'ACTIVE', 'SUSPENDED', 'EXPIRED']).optional(),
});

export const updateCompanyStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED']),
});

export const updateUserAccountStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE']),
});

export const updateCompanyProfileSchema = z.object({
  name: z.string().trim().min(2).max(160),
  industrySector: z.string().trim().min(2).max(120),
  tinNumber: z.string().trim().max(64).nullable(),
  address: z.string().trim().min(2).max(300),
  city: z.string().trim().max(100).nullable(),
  region: z.string().trim().max(100).nullable(),
  website: z.string().trim().url().max(255).nullable(),
  contactEmail: z.string().trim().email().max(255).nullable(),
  contactPhone: z.string().trim().max(32).nullable(),
});

const companyCapacityFields = {
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(10000),
  specialization: z.string().trim().max(120).optional(),
  internshipType: z.enum(['ACADEMIC', 'PAID']).default('ACADEMIC'),
  availablePositions: z
    .array(z.string().trim().min(1).max(120))
    .max(30)
    .default([]),
  academicYear: z.string().trim().min(1).max(32),
  capacity: z.number().int().positive().max(2_147_483_647),
  maleCapacity: z.number().int().nonnegative().optional(),
  femaleCapacity: z.number().int().nonnegative().optional(),
  minimumGpa: z.number().finite().min(0).max(4).nullable().optional(),
  requiredSkills: z
    .array(z.string().trim().min(1).max(100))
    .max(50)
    .default([]),
  applicationDeadline: z
    .string()
    .date()
    .refine((date) => date >= new Date().toISOString().slice(0, 10), {
      message: 'Application deadline must be today or later.',
    }),
  duration: z.string().trim().min(1).max(80),
  location: z.string().trim().min(1).max(240),
  action: z.enum(['SAVE_DRAFT', 'PUBLISH']),
};

export const createCompanyCapacitySchema = z
  .object(companyCapacityFields)
  .superRefine((capacity, context) => {
    if (
      (capacity.maleCapacity === undefined) !==
      (capacity.femaleCapacity === undefined)
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: [
          capacity.maleCapacity === undefined ? 'maleCapacity' : 'femaleCapacity',
        ],
        message: 'Enter both male and female capacity values.',
      });
    } else if (
      capacity.maleCapacity !== undefined &&
      capacity.femaleCapacity !== undefined &&
      capacity.maleCapacity + capacity.femaleCapacity !== capacity.capacity
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['capacity'],
        message: 'Total capacity must equal male capacity plus female capacity.',
      });
    }
  });

export const updateCompanyCapacitySchema = z.object({
  title: companyCapacityFields.title,
  description: companyCapacityFields.description,
  specialization: z.string().trim().max(120).optional(),
  internshipType: z.enum(['ACADEMIC', 'PAID']).optional(),
  availablePositions: companyCapacityFields.availablePositions.optional(),
  academicYear: companyCapacityFields.academicYear,
  capacity: companyCapacityFields.capacity,
  maleCapacity: z.number().int().nonnegative().nullable().optional(),
  femaleCapacity: z.number().int().nonnegative().nullable().optional(),
  minimumGpa: z.number().finite().min(0).max(4).nullable().optional(),
  requiredSkills: companyCapacityFields.requiredSkills.optional(),
  applicationDeadline: companyCapacityFields.applicationDeadline,
  duration: companyCapacityFields.duration,
  location: companyCapacityFields.location,
}).superRefine((capacity, context) => {
  const maleCapacity = capacity.maleCapacity;
  const femaleCapacity = capacity.femaleCapacity;
  if ((maleCapacity === undefined) !== (femaleCapacity === undefined)) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: [maleCapacity === undefined ? 'maleCapacity' : 'femaleCapacity'],
      message: 'Enter both male and female capacity values.',
    });
  } else if (maleCapacity !== undefined && femaleCapacity !== undefined) {
    if ((maleCapacity === null) !== (femaleCapacity === null)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: [maleCapacity === null ? 'maleCapacity' : 'femaleCapacity'],
        message: 'Enter both male and female capacity values.',
      });
    } else if (
      maleCapacity !== null &&
      femaleCapacity !== null &&
      maleCapacity + femaleCapacity !== capacity.capacity
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['capacity'],
        message: 'Total capacity must equal male capacity plus female capacity.',
      });
    }
  }
});

export const companyCapacityListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  academicYear: z.string().trim().min(1).max(32).optional(),
  status: z
    .enum(['DRAFT', 'SUBMITTED', 'APPROVED', 'REVISION_REQUESTED', 'CLOSED'])
    .optional(),
  search: z.string().trim().max(100).optional(),
});

export const updateCapacityStatusSchema = z.object({
  status: z.enum(['DRAFT', 'SUBMITTED', 'APPROVED', 'REVISION_REQUESTED', 'CLOSED']),
});

export type CompanyIdParamDTO = z.infer<typeof companyParamsSchema>;
export type StudentParamsDTO = z.infer<typeof studentParamsSchema>;
export type OpportunityParamsDTO = z.infer<typeof opportunityParamsSchema>;
export type StudentListQueryDTO = z.infer<typeof studentListQuerySchema>;
export type AvailableMentorListQueryDTO = z.infer<
  typeof availableMentorListQuerySchema
>;
export type CreateStudentMentorAssignmentInputDTO = z.infer<
  typeof createStudentMentorAssignmentSchema
>;
export type CompanyListQueryDTO = z.infer<typeof companyListQuerySchema>;
export type UpdateMentorCapacityInputDTO = z.infer<typeof updateMentorCapacitySchema>;
export type UpdateCompanyStatusDTO = z.infer<typeof updateCompanyStatusSchema>;
export type UpdateUserAccountStatusDTO = z.infer<
  typeof updateUserAccountStatusSchema
>;
export type UpdateCompanyProfileDTO = z.infer<typeof updateCompanyProfileSchema>;
export type CreateCompanyCapacityDTO = z.infer<typeof createCompanyCapacitySchema>;
export type UpdateCompanyCapacityDTO = z.infer<typeof updateCompanyCapacitySchema>;
export type CompanyCapacityListQueryDTO = z.infer<typeof companyCapacityListQuerySchema>;
export type UpdateCapacityStatusDTO = z.infer<typeof updateCapacityStatusSchema>;
