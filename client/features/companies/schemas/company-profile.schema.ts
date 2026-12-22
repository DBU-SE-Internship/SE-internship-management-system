import { z } from 'zod';
import {
  meaningfulTextField,
  noDigitTextField,
  optionalMeaningfulTextField,
  optionalNoDigitTextField,
  optionalPhoneField,
  optionalWebsiteUrlField,
  phoneField,
  tinNumberField,
  websiteUrlField,
} from './validation.helpers';

const companyProfileFields = {
  name: noDigitTextField('Company name', 2, 150),
  tinNumber: tinNumberField(),
  industrySector: noDigitTextField('Industry sector', 2, 100),
  city: noDigitTextField('City', 2, 100),
  region: noDigitTextField('Region', 2, 100),
  address: meaningfulTextField('Office address', 2, 255),
  description: optionalMeaningfulTextField('Company overview', 2000),
  companySize: z.string().trim().max(40),
  repPhoneNumber: optionalPhoneField('Representative phone number'),
  repJobTitle: optionalNoDigitTextField('Job title / position', 100, 2),
  repDepartment: optionalNoDigitTextField('Department / division', 100, 2),
};

export const companyProfileCompletionSchema = z.object({
  ...companyProfileFields,
  website: websiteUrlField(),
  contactEmail: z
    .string()
    .trim()
    .min(1, 'Company contact email is required.')
    .max(254, 'Company contact email cannot exceed 254 characters.')
    .email('Enter a valid company contact email.'),
  contactPhone: phoneField('Company contact phone number'),
});

export const companyProfileUpdateSchema = z.object({
  ...companyProfileFields,
  website: optionalWebsiteUrlField(),
  contactEmail: z
    .string()
    .trim()
    .max(254, 'Contact email cannot exceed 254 characters.')
    .refine(
      (value) =>
        value === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
      'Enter a valid contact email.'
    ),
  contactPhone: optionalPhoneField('Contact phone number'),
});

export type CompanyProfileCompletionFormValues = z.infer<
  typeof companyProfileCompletionSchema
>;
export type CompanyProfileUpdateFormValues = z.infer<
  typeof companyProfileUpdateSchema
>;
