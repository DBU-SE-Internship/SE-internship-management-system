import { z } from 'zod';

const companyIdParamSchema = z.object({
  companyId: z.string().trim().min(1, 'Company ID is required'),
});

export const companyParamsSchema = companyIdParamSchema;

export const mentorParamsSchema = z.object({
  mentorId: z.string().trim().min(1, 'Mentor ID is required'),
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
  status: z.enum(['ASSIGNED', 'ACTIVE', 'COMPLETED', 'TERMINATED']).optional(),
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

export const createCompanyCapacitySchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(10000),
  specialization: z.string().trim().min(1).max(120),
  academicYear: z.string().trim().min(1).max(32),
  capacity: z.number().int().positive(),
  applicationDeadline: z
    .string()
    .date()
    .refine((date) => date >= new Date().toISOString().slice(0, 10), {
      message: 'Application deadline must be today or later.',
    }),
  duration: z.string().trim().min(1).max(80),
  location: z.string().trim().min(1).max(240),
  action: z.enum(['SAVE_DRAFT', 'PUBLISH']),
});

export const updateCompanyCapacitySchema = createCompanyCapacitySchema.omit({
  action: true,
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
export type OpportunityParamsDTO = z.infer<typeof opportunityParamsSchema>;
export type CompanyListQueryDTO = z.infer<typeof companyListQuerySchema>;
export type UpdateMentorCapacityInputDTO = z.infer<typeof updateMentorCapacitySchema>;
export type UpdateCompanyStatusDTO = z.infer<typeof updateCompanyStatusSchema>;
export type UpdateCompanyProfileDTO = z.infer<typeof updateCompanyProfileSchema>;
export type CreateCompanyCapacityDTO = z.infer<typeof createCompanyCapacitySchema>;
export type UpdateCompanyCapacityDTO = z.infer<typeof updateCompanyCapacitySchema>;
export type CompanyCapacityListQueryDTO = z.infer<typeof companyCapacityListQuerySchema>;
export type UpdateCapacityStatusDTO = z.infer<typeof updateCapacityStatusSchema>;
