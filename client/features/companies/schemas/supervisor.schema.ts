import { z } from 'zod';
import {
  noDigitTextField,
  optionalEthiopianPhoneField,
  personNameField,
} from './validation.helpers';

export const supervisorFormSchema = z.object({
  fullName: personNameField('Full name', 2, 120),
  corporateEmail: z
    .string()
    .trim()
    .min(1, 'Corporate email is required.')
    .max(254, 'Corporate email cannot exceed 254 characters.')
    .email('Enter a valid corporate email address.'),
  technicalPosition: noDigitTextField('Technical position', 2, 100),
  department: noDigitTextField('Department or team', 2, 100),
  phoneNumber: optionalEthiopianPhoneField('Phone number'),
});

export type SupervisorFormValues = z.infer<typeof supervisorFormSchema>;
