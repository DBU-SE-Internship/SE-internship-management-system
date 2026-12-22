import { z } from 'zod';
import {
  optionalMeaningfulTextUndefined,
  optionalNoDigitTextUndefined,
  optionalPersonNameSchema,
  optionalPhoneUndefined,
  requiredMeaningfulTextSchema,
  requiredNoDigitTextSchema,
  requiredPersonNameSchema,
  requiredPhoneSchema,
  requiredTinNumberSchema,
  requiredWebsiteUrlSchema,
  isValidHttpUrl,
} from './companies.validation.helpers';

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
  repFirstName: requiredPersonNameSchema("Representative's first name", 1, 100),
  repMiddleName: optionalPersonNameSchema("Representative's middle name", 1, 100),
  repLastName: requiredPersonNameSchema("Representative's last name", 1, 100),
  repEmail: z
    .string()
    .trim()
    .max(254, 'Representative email cannot exceed 254 characters')
    .email('Please provide a valid representative email address')
    .transform((val) => val.toLowerCase()),
  repPhoneNumber: optionalPhoneUndefined('Representative phone number'),
  repJobTitle: optionalNoDigitTextUndefined('Job title', 100),
  repDepartment: optionalNoDigitTextUndefined('Department', 100),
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
  name: requiredNoDigitTextSchema('Company name', 2, 150),
  tinNumber: requiredTinNumberSchema(),
  industrySector: requiredNoDigitTextSchema('Industry sector', 2, 100),
  city: requiredNoDigitTextSchema('City', 2, 100),
  region: requiredNoDigitTextSchema('Region', 2, 100),
  address: requiredMeaningfulTextSchema('Office address', 2, 255),
  website: requiredWebsiteUrlSchema(),
  contactEmail: z
    .string()
    .trim()
    .max(254, 'Company contact email cannot exceed 254 characters')
    .email('Please provide a valid company contact email')
    .transform((val) => val.toLowerCase()),
  contactPhone: requiredPhoneSchema('Company contact phone number'),
  description: optionalMeaningfulTextUndefined('Company overview', 2000),
  companySize: optionalTextSchema,
  repPhoneNumber: optionalPhoneUndefined('Representative phone number'),
  repJobTitle: optionalNoDigitTextUndefined('Job title', 100),
  repDepartment: optionalNoDigitTextUndefined('Department', 100),
});

const optionalUrlSchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z
    .string()
    .trim()
    .refine(
      isValidHttpUrl,
      'Please provide a valid official website URL (including http:// or https://)'
    )
    .optional()
);

const optionalEmailSchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z
    .string()
    .trim()
    .max(254, 'Email address cannot exceed 254 characters')
    .email('Please provide a valid email address')
    .transform((val) => val.toLowerCase())
    .optional()
);

export const updateCompanyProfileSchema = z
  .object({
    name: requiredNoDigitTextSchema('Company name', 2, 150).optional(),
    tinNumber: requiredTinNumberSchema().optional(),
    industrySector: requiredNoDigitTextSchema('Industry sector', 2, 100).optional(),
    city: requiredNoDigitTextSchema('City', 2, 100).optional(),
    region: requiredNoDigitTextSchema('Region', 2, 100).optional(),
    address: requiredMeaningfulTextSchema('Office address', 2, 255).optional(),
    website: optionalUrlSchema,
    contactEmail: optionalEmailSchema,
    contactPhone: requiredPhoneSchema('Contact phone number').optional(),
    description: optionalMeaningfulTextUndefined('Company overview', 2000),
    companySize: optionalTextSchema,
    repPhoneNumber: optionalPhoneUndefined('Representative phone number'),
    repJobTitle: optionalNoDigitTextUndefined('Job title', 100),
    repDepartment: optionalNoDigitTextUndefined('Department', 100),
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
