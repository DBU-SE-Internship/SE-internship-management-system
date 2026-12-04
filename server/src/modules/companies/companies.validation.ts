import { z } from 'zod';

const optionalPhoneSchema = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val && val.length > 0 ? val : undefined));

const optionalTextSchema = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val && val.length > 0 ? val : undefined));

export const companyIdParamsSchema = z.object({
  companyId: z.string().trim().min(1, 'Company ID is required'),
});

export const companyRepParamsSchema = z.object({
  companyId: z.string().trim().min(1, 'Company ID is required'),
  userId: z.string().trim().min(1, 'Representative user ID is required'),
});

export const listCompaniesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: optionalTextSchema,
  partnershipStatus: z.enum(['PENDING', 'ACTIVE', 'SUSPENDED', 'EXPIRED']).optional(),
  verificationStatus: z
    .enum(['UNVERIFIED', 'PENDING_VERIFICATION', 'VERIFIED', 'REJECTED'])
    .optional(),
});

export const registerExistingCompanyRepSchema = z.object({
  repFirstName: z.string().trim().min(1, "Representative's first name is required"),
  repMiddleName: optionalTextSchema,
  repLastName: z.string().trim().min(1, "Representative's last name is required"),
  repEmail: z
    .string()
    .trim()
    .email('Please provide a valid representative email address')
    .transform((val) => val.toLowerCase()),
  repPhoneNumber: optionalPhoneSchema,
  repJobTitle: optionalTextSchema,
  repDepartment: optionalTextSchema,
});

const optionalDateSchema = z
  .string()
  .trim()
  .datetime({ message: 'Must be a valid ISO-8601 date string' })
  .optional();

export const updatePartnershipVerificationSchema = z
  .object({
    partnershipStatus: z.enum(['PENDING', 'ACTIVE', 'SUSPENDED', 'EXPIRED']).optional(),
    verificationStatus: z
      .enum(['UNVERIFIED', 'PENDING_VERIFICATION', 'VERIFIED', 'REJECTED'])
      .optional(),
    verificationNote: optionalTextSchema,
    mouReferenceNumber: optionalTextSchema,
    mouStartDate: optionalDateSchema,
    mouEndDate: optionalDateSchema,
    mouFileUrl: optionalTextSchema,
  })
  .refine(
    (data) =>
      data.partnershipStatus !== undefined ||
      data.verificationStatus !== undefined ||
      data.mouReferenceNumber !== undefined ||
      data.mouStartDate !== undefined ||
      data.mouEndDate !== undefined ||
      data.mouFileUrl !== undefined,
    { message: 'At least one partnership or verification field must be provided.' }
  )
  .refine(
    (data) => {
      if (data.mouStartDate && data.mouEndDate) {
        return new Date(data.mouEndDate).getTime() > new Date(data.mouStartDate).getTime();
      }
      return true;
    },
    {
      message: 'MoU end date must be after MoU start date.',
      path: ['mouEndDate'],
    }
  );

export type CompanyIdParamsDTO = z.infer<typeof companyIdParamsSchema>;
export type CompanyRepParamsDTO = z.infer<typeof companyRepParamsSchema>;
export type ListCompaniesQueryDTO = z.infer<typeof listCompaniesQuerySchema>;
export type RegisterExistingCompanyRepDTO = z.infer<
  typeof registerExistingCompanyRepSchema
>;
export type UpdatePartnershipVerificationDTO = z.infer<
  typeof updatePartnershipVerificationSchema
>;
