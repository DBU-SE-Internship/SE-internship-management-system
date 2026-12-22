import { z } from 'zod';
import {
  optionalNoDigitTextField,
  optionalPhoneField,
} from './validation.helpers';

export const repSettingsFormSchema = z
  .object({
    phoneNumber: optionalPhoneField('Phone number'),
    jobTitle: optionalNoDigitTextField('Job title / position', 100, 2),
    department: optionalNoDigitTextField('Department / division', 100, 2),
  })
  .refine(
    (data) =>
      Boolean(
        data.phoneNumber.trim() ||
          data.jobTitle.trim() ||
          data.department.trim()
      ),
    {
      message: 'Provide at least one contact setting to save.',
      path: ['jobTitle'],
    }
  );

export const settingsChangePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters.')
      .refine(
        (val) => /[A-Z]/.test(val),
        'Must contain at least one uppercase letter.'
      )
      .refine(
        (val) => /[a-z]/.test(val),
        'Must contain at least one lowercase letter.'
      )
      .refine((val) => /[0-9]/.test(val), 'Must contain at least one number.'),
    confirmPassword: z.string().min(1, 'Please confirm your new password.'),
  })
  .superRefine((data, ctx) => {
    if (
      data.currentPassword &&
      data.newPassword &&
      data.newPassword === data.currentPassword
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['newPassword'],
        message: 'New password must be different from your current password.',
      });
    }
    if (data.newPassword !== data.confirmPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['confirmPassword'],
        message: 'Passwords do not match.',
      });
    }
  });

export type RepSettingsFormValues = z.infer<typeof repSettingsFormSchema>;
export type SettingsChangePasswordValues = z.infer<
  typeof settingsChangePasswordSchema
>;
