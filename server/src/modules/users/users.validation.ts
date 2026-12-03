import { z } from 'zod';

const optionalPhoneSchema = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val && val.length > 0 ? val : undefined));

export const registerStudentSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters'),
  email: z
    .string()
    .trim()
    .email('Please provide a valid email address')
    .transform((val) => val.toLowerCase()),
  identifier: z
    .string()
    .trim()
    .min(3, 'Student ID is required')
    .transform((val) => val.toUpperCase()),
  phoneNumber: optionalPhoneSchema,
  academicYear: z.string().trim().min(1, 'Academic year is required'),
  batch: z.string().trim().min(1, 'Batch is required'),
  cgpa: z.coerce
    .number()
    .min(0, 'CGPA must be at least 0.00')
    .max(4, 'CGPA cannot exceed 4.00'),
});

export const registerMentorSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters'),
  email: z
    .string()
    .trim()
    .email('Please provide a valid email address')
    .transform((val) => val.toLowerCase()),
  identifier: z
    .string()
    .trim()
    .min(3, 'Staff ID is required')
    .transform((val) => val.toUpperCase()),
  phoneNumber: optionalPhoneSchema,
});

export const registerCompanySchema = z.object({
  companyName: z.string().trim().min(2, 'Company name is required'),
  industrySector: z.string().trim().min(2, 'Industry sector is required'),
  address: z.string().trim().min(2, 'Address is required'),
  repName: z.string().trim().min(2, 'Representative full name is required'),
  repEmail: z
    .string()
    .trim()
    .email('Please provide a valid representative email address')
    .transform((val) => val.toLowerCase()),
  repIdentifier: z
    .string()
    .trim()
    .min(3, 'Representative Corporate ID is required')
    .transform((val) => val.toUpperCase()),
  repPhoneNumber: optionalPhoneSchema,
});

export type RegisterStudentDTO = z.infer<typeof registerStudentSchema>;
export type RegisterMentorDTO = z.infer<typeof registerMentorSchema>;
export type RegisterCompanyDTO = z.infer<typeof registerCompanySchema>;
