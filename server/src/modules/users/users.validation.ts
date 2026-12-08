import { z } from 'zod';

const optionalPhoneSchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z
    .string()
    .trim()
    .regex(/^\+?[0-9\s-]{7,20}$/, 'Please provide a valid phone number')
    .optional()
);

const optionalEmailSchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z
    .string()
    .trim()
    .max(254, 'Email address is too long')
    .email('Please provide a valid email address')
    .transform((val) => val.toLowerCase())
    .optional()
);

const optionalWebsiteSchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z
    .string()
    .trim()
    .max(255, 'Website URL is too long')
    .url('Please provide a valid website URL')
    .refine(
      (url) => url.startsWith('http://') || url.startsWith('https://'),
      'Website URL must start with http:// or https://'
    )
    .optional()
);

export const registerStudentSchema = z.object({
  studentId: z
    .string()
    .trim()
    .min(1, 'Student ID is required')
    .max(20, 'Student ID is too long')
    .regex(/^DBU\d{7}$/, 'Student ID must be in format DBU1601321 (DBU + 7 digits)')
    .transform((val) => val.toUpperCase()),
  firstName: z
    .string()
    .trim()
    .min(1, 'First name is required')
    .max(100, 'First name is too long'),
  middleName: z
    .string({ required_error: 'Middle name is required' })
    .trim()
    .min(1, 'Middle name is required')
    .max(100, 'Middle name is too long'),
  lastName: z
    .string()
    .trim()
    .min(1, 'Last name is required')
    .max(100, 'Last name is too long'),
  gender: z.enum(['MALE', 'FEMALE'], {
    required_error: 'Gender is required',
  }),
  email: z
    .string()
    .trim()
    .max(254, 'Email address is too long')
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
  cgpa: z
    .number({
      required_error: 'CGPA is required',
      invalid_type_error: 'CGPA must be a number',
    })
    .min(0, 'CGPA must be between 0.00 and 4.00')
    .max(4, 'CGPA must be between 0.00 and 4.00'),
});

export const registerMentorSchema = z.object({
  title: z.enum(['Dr', 'Prof', 'Mr', 'Ms', 'Mrs'], {
    required_error: 'Title is required',
  }),
  firstName: z
    .string()
    .trim()
    .min(1, 'First name is required')
    .max(100, 'First name is too long'),
  middleName: z
    .string({ required_error: 'Middle name is required' })
    .trim()
    .min(1, 'Middle name is required')
    .max(100, 'Middle name is too long'),
  lastName: z
    .string()
    .trim()
    .min(1, 'Last name is required')
    .max(100, 'Last name is too long'),
  email: z
    .string()
    .trim()
    .max(254, 'Email address is too long')
    .email('Please provide a valid email address')
    .transform((val) => val.toLowerCase()),
  phoneNumber: optionalPhoneSchema,
});

export const registerCompanySchema = z.object({
  companyName: z
    .string()
    .trim()
    .min(2, 'Company name is required')
    .max(150, 'Company name is too long'),
  industrySector: z
    .string()
    .trim()
    .min(2, 'Industry sector is required')
    .max(100, 'Industry sector is too long'),
  tinNumber: z
    .string()
    .trim()
    .min(1, 'TIN / business registration number is required')
    .max(50, 'TIN number is too long')
    .transform((val) => val.toUpperCase()),
  city: z
    .string()
    .trim()
    .min(2, 'City is required')
    .max(100, 'City is too long'),
  region: z
    .string()
    .trim()
    .min(2, 'Region is required')
    .max(100, 'Region is too long'),
  specificAddress: z
    .string()
    .trim()
    .min(2, 'Specific address is required')
    .max(255, 'Specific address is too long'),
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
  repFirstName: z
    .string()
    .trim()
    .min(1, "Representative's first name is required")
    .max(100, 'First name is too long'),
  repMiddleName: z
    .string()
    .trim()
    .max(100, 'Middle name is too long')
    .optional()
    .transform((val) => val || undefined),
  repLastName: z
    .string()
    .trim()
    .min(1, "Representative's last name is required")
    .max(100, 'Last name is too long'),
  repEmail: z
    .string()
    .trim()
    .max(254, 'Email address is too long')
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
