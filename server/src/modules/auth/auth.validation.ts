import { z } from 'zod';

export const portalLoginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .email('Please provide a valid email address')
    .transform((value) => value.toLowerCase()),
  password: z
    .string()
    .min(1, 'Password is required'),
});

export type PortalLoginDTO = z.infer<typeof portalLoginSchema>;
