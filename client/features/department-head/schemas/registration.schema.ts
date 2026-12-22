import { z } from 'zod';

const ETHIOPIAN_PHONE_REGEX = /^(\+251|0)[79]\d{8}$/;

const optionalEthiopianPhoneSchema = z
  .string()
  .trim()
  .refine(
    (val) => val === '' || ETHIOPIAN_PHONE_REGEX.test(val),
    'Enter a valid Ethiopian phone number starting with +2519, +2517, 09, or 07'
  )
  .optional();

const optionalEmailSchema = z
  .string()
  .trim()
  .max(254, 'Email address is too long')
  .refine(
    (val) => val === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
    'Enter a valid email address'
  )
  .optional();

const optionalWebsiteSchema = z
  .string()
  .trim()
  .max(255, 'Website URL is too long')
  .refine((val) => {
    if (val === '') return true;
    try {
      const parsed = new URL(val);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }, 'Enter a valid website URL starting with http:// or https://')
  .optional();

export const registerStudentSchema = z.object({
  studentId: z
    .string()
    .trim()
    .min(1, 'Student ID is required')
    .max(20, 'Student ID is too long')
    .regex(
      /^DBU\d{7}$/i,
      'Student ID must be in format DBU1601321 (DBU + 7 digits)'
    ),
  firstName: z
    .string()
    .trim()
    .min(1, 'First name is required')
    .max(100, 'First name is too long'),
  middleName: z
    .string()
    .trim()
    .min(1, 'Middle name is required')
    .max(100, 'Middle name is too long'),
  lastName: z
    .string()
    .trim()
    .min(1, 'Last name is required')
    .max(100, 'Last name is too long'),
  gender: z.enum(['MALE', 'FEMALE'], {
    message: 'Gender is required',
  }),
  email: z
    .string()
    .trim()
    .min(1, 'Email address is required')
    .max(254, 'Email address is too long')
    .email('Enter a valid email address'),
  phoneNumber: optionalEthiopianPhoneSchema,
  department: z.enum(['SE', 'CS', 'DS', 'IS', 'IT'], {
    message: 'Department is required',
  }),
  program: z.enum(['REGULAR', 'EXTENSION'], {
    message: 'Program is required',
  }),
  batch: z
    .string()
    .trim()
    .regex(/^\d{4}$/, 'Batch must be a 4-digit year, e.g. 2015'),
  enrollmentStatus: z.enum(
    ['ACTIVE', 'INACTIVE', 'GRADUATED', 'SUSPENDED', 'WITHDRAWN'],
    { message: 'Enrollment status is required' }
  ),
  cgpa: z
    .string()
    .trim()
    .min(1, 'CGPA is required')
    .refine((val) => /^\d(\.\d{1,2})?$/.test(val), {
      message: 'Enter a valid CGPA with up to 2 decimal places',
    })
    .refine(
      (val) => {
        const num = Number(val);
        return !Number.isNaN(num) && num >= 0 && num <= 4;
      },
      { message: 'CGPA must be between 0.00 and 4.00' }
    ),
});

export const registerMentorSchema = z.object({
  title: z.enum(['Dr', 'Prof', 'Mr', 'Ms', 'Mrs'], {
    message: 'Title is required',
  }),
  firstName: z
    .string()
    .trim()
    .min(1, 'First name is required')
    .max(100, 'First name is too long'),
  middleName: z
    .string()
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
    .min(1, 'Email address is required')
    .max(254, 'Email address is too long')
    .email('Enter a valid email address'),
  phoneNumber: optionalEthiopianPhoneSchema,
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
    .max(50, 'TIN number is too long'),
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
    .max(100, 'MoU reference number is too long')
    .optional(),
  repFirstName: z
    .string()
    .trim()
    .min(1, "Representative's first name is required")
    .max(100, 'First name is too long'),
  repMiddleName: z
    .string()
    .trim()
    .min(1, "Representative's middle name is required")
    .max(100, 'Middle name is too long'),
  repLastName: z
    .string()
    .trim()
    .min(1, "Representative's last name is required")
    .max(100, 'Last name is too long'),
  repEmail: z
    .string()
    .trim()
    .min(1, "Representative's email is required")
    .max(254, 'Email address is too long')
    .email('Enter a valid representative email address'),
  repPhoneNumber: optionalEthiopianPhoneSchema,
  repJobTitle: z
    .string()
    .trim()
    .max(100, 'Job title is too long')
    .optional(),
  repDepartment: z
    .string()
    .trim()
    .max(100, 'Department is too long')
    .optional(),
});

export type StudentFormValues = z.infer<typeof registerStudentSchema>;
export type MentorFormValues = z.infer<typeof registerMentorSchema>;
export type CompanyFormValues = z.infer<typeof registerCompanySchema>;
