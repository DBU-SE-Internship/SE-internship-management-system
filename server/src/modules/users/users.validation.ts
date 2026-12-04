import { z } from 'zod';

const optionalPhoneSchema = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val && val.length > 0 ? val : undefined));

const optionalEmailSchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z
    .string()
    .trim()
    .email('Please provide a valid email address')
    .transform((val) => val.toLowerCase())
    .optional()
);

const optionalWebsiteSchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().trim().url('Please provide a valid website URL').optional()
);

export const registerStudentSchema = z.object({
  studentId: z
    .string()
    .trim()
    .min(1, 'Student ID is required')
    .regex(/^DBU\d{7}$/, 'Student ID must be in format DBU1601321 (DBU + 7 digits)')
    .transform((val) => val.toUpperCase()),
  firstName: z.string().trim().min(1, 'First name is required'),
  middleName: z.string().trim().optional().transform((val) => val || undefined),
  lastName: z.string().trim().min(1, 'Last name is required'),
  gender: z.enum(['MALE', 'FEMALE']).optional(),
  email: z
    .string()
    .trim()
    .email('Please provide a valid email address')
    .transform((val) => val.toLowerCase()),
  phoneNumber: optionalPhoneSchema,
  department: z.enum(['SE', 'CS', 'DS', 'IS', 'IT'], {
    required_error: 'Department is required',
  }),
  program: z.enum(['REGULAR', 'EXTENSION'], {
    required_error: 'Program is required',
  }),
  batch: z
    .string()
    .trim()
    .regex(/^\d{4}$/, 'Batch must be a 4-digit year, e.g. 2015'),
  enrollmentStatus: z.enum(
    ['ACTIVE', 'INACTIVE', 'GRADUATED', 'SUSPENDED', 'WITHDRAWN'],
    { required_error: 'Enrollment status is required' }
  ),
});

export const registerMentorSchema = z.object({
  title: z.enum(['Dr', 'Prof', 'Mr', 'Ms', 'Mrs'], {
    required_error: 'Title is required',
  }),
  firstName: z.string().trim().min(1, 'First name is required'),
  middleName: z.string().trim().optional().transform((val) => val || undefined),
  lastName: z.string().trim().min(1, 'Last name is required'),
  email: z
    .string()
    .trim()
    .email('Please provide a valid email address')
    .transform((val) => val.toLowerCase()),
  phoneNumber: optionalPhoneSchema,
});

export const registerCompanySchema = z.object({
  companyName: z.string().trim().min(2, 'Company name is required'),
  industrySector: z.string().trim().min(2, 'Industry sector is required'),
  tinNumber: z
    .string()
    .trim()
    .min(1, 'TIN / business registration number is required')
    .transform((val) => val.toUpperCase()),
  city: z.string().trim().min(2, 'City is required'),
  region: z.string().trim().min(2, 'Region is required'),
  specificAddress: z.string().trim().min(2, 'Specific address is required'),
  website: optionalWebsiteSchema,
  companyEmail: optionalEmailSchema,
  mouReferenceNumber: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  partnershipStatus: z.enum(['PENDING', 'ACTIVE']).optional(),
  mouStartDate: z
    .string()
    .trim()
    .datetime({ message: 'MoU start date must be a valid ISO-8601 date' })
    .optional(),
  mouEndDate: z
    .string()
    .trim()
    .datetime({ message: 'MoU end date must be a valid ISO-8601 date' })
    .optional(),
  repFirstName: z.string().trim().min(1, "Representative's first name is required"),
  repMiddleName: z.string().trim().optional().transform((val) => val || undefined),
  repLastName: z.string().trim().min(1, "Representative's last name is required"),
  repEmail: z
    .string()
    .trim()
    .email('Please provide a valid representative email address')
    .transform((val) => val.toLowerCase()),
  repPhoneNumber: optionalPhoneSchema,
  repJobTitle: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  repDepartment: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});

export type RegisterStudentDTO = z.infer<typeof registerStudentSchema>;
export type RegisterMentorDTO  = z.infer<typeof registerMentorSchema>;
export type RegisterCompanyDTO = z.infer<typeof registerCompanySchema>;
