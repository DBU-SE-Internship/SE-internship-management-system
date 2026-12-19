import { z } from 'zod';

export const portalLoginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .max(254, 'Email address is too long')
    .email('Please provide a valid email address')
    .transform((value) => value.toLowerCase()),
  password: z
    .string()
    .min(1, 'Password is required')
    .max(128, 'Password cannot exceed 128 characters'),
});

export type PortalLoginDTO = z.infer<typeof portalLoginSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, 'Current password is required')
      .max(128, 'Password cannot exceed 128 characters'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .max(128, 'New password cannot exceed 128 characters')
      .regex(/[A-Z]/, 'New password must contain at least one uppercase letter')
      .regex(/[a-z]/, 'New password must contain at least one lowercase letter')
      .regex(/[0-9]/, 'New password must contain at least one number'),
    confirmPassword: z
      .string()
      .min(1, 'Please confirm your new password')
      .max(128, 'Password cannot exceed 128 characters'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from your current password',
    path: ['newPassword'],
  });

export type ChangePasswordDTO = z.infer<typeof changePasswordSchema>;

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .max(254, 'Email address is too long')
    .email('Please provide a valid email address')
    .transform((value) => value.toLowerCase()),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(1, 'Reset token is required'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .max(128, 'New password cannot exceed 128 characters')
      .regex(/[A-Z]/, 'New password must contain at least one uppercase letter')
      .regex(/[a-z]/, 'New password must contain at least one lowercase letter')
      .regex(/[0-9]/, 'New password must contain at least one number'),
    confirmPassword: z
      .string()
      .min(1, 'Please confirm your new password')
      .max(128, 'Password cannot exceed 128 characters'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type ForgotPasswordDTO = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordDTO = z.infer<typeof resetPasswordSchema>;

const ETHIOPIAN_PHONE_REGEX = /^(?:\+251|0)[79]\d{8}$/;

export const updateProfileSchema = z.object({
  phoneNumber: z
    .union([
      z.literal(''),
      z
        .string()
        .trim()
        .regex(
          ETHIOPIAN_PHONE_REGEX,
          'Phone number must start with +2519, +2517, 09, or 07 followed by 8 digits'
        ),
    ])
    .nullable()
    .optional()
    .transform((value) =>
      value && value.trim().length > 0 ? value.trim() : null
    ),
});

export type UpdateProfileDTO = z.infer<typeof updateProfileSchema>;
