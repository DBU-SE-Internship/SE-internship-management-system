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

export const completeCompanyProfileSchema = z.object({
  name: z.string().trim().min(2, 'Company name must be at least 2 characters'),
  tinNumber: z
    .string()
    .trim()
    .min(1, 'Commercial registration / TIN number is required')
    .transform((val) => val.toUpperCase()),
  industrySector: z.string().trim().min(2, 'Industry sector is required'),
  city: z.string().trim().min(2, 'City is required'),
  region: z.string().trim().min(2, 'Region is required'),
  address: z.string().trim().min(2, 'Office address is required'),
  website: z
    .string()
    .trim()
    .url('Please provide a valid official website URL (including http:// or https://)'),
  contactEmail: z
    .string()
    .trim()
    .email('Please provide a valid company contact email')
    .transform((val) => val.toLowerCase()),
  contactPhone: z
    .string()
    .trim()
    .min(7, 'Company contact phone number is required'),
  description: optionalTextSchema,
  companySize: optionalTextSchema,
  repPhoneNumber: optionalPhoneSchema,
  repJobTitle: optionalTextSchema,
  repDepartment: optionalTextSchema,
});

const optionalUrlSchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z
    .string()
    .trim()
    .url('Please provide a valid official website URL (including http:// or https://)')
    .optional()
);

const optionalEmailSchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z
    .string()
    .trim()
    .email('Please provide a valid email address')
    .transform((val) => val.toLowerCase())
    .optional()
);

export const updateCompanyProfileSchema = z
  .object({
    name: z.string().trim().min(2, 'Company name must be at least 2 characters').optional(),
    tinNumber: z
      .string()
      .trim()
      .min(1, 'TIN / business registration number cannot be empty')
      .transform((val) => val.toUpperCase())
      .optional(),
    industrySector: z.string().trim().min(2, 'Industry sector is required').optional(),
    city: z.string().trim().min(2, 'City is required').optional(),
    region: z.string().trim().min(2, 'Region is required').optional(),
    address: z.string().trim().min(2, 'Office address is required').optional(),
    website: optionalUrlSchema,
    contactEmail: optionalEmailSchema,
    contactPhone: z
      .string()
      .trim()
      .min(7, 'Contact phone number must be at least 7 characters')
      .optional(),
    description: optionalTextSchema,
    companySize: optionalTextSchema,
    repPhoneNumber: optionalPhoneSchema,
    repJobTitle: optionalTextSchema,
    repDepartment: optionalTextSchema,
  })
  .strict()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'At least one profile field must be provided for update.',
  });

export type CompanyIdParamsDTO = z.infer<typeof companyIdParamsSchema>;
export type CompanyRepParamsDTO = z.infer<typeof companyRepParamsSchema>;
export type ListCompaniesQueryDTO = z.infer<typeof listCompaniesQuerySchema>;
export type RegisterExistingCompanyRepDTO = z.infer<
  typeof registerExistingCompanyRepSchema
>;
export type UpdatePartnershipVerificationDTO = z.infer<
  typeof updatePartnershipVerificationSchema
>;
export type CompleteCompanyProfileDTO = z.infer<typeof completeCompanyProfileSchema>;
export type UpdateCompanyProfileDTO = z.infer<typeof updateCompanyProfileSchema>;
