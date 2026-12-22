import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { USER_STATUSES } from '../shared/constants/roles';
import { sendPasswordResetEmail } from './email';

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  trustedOrigins: [env.CLIENT_URL],
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    resetPasswordTokenExpiresIn: 1800,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, token }) => {
      const resetUrl = `${env.CLIENT_URL}/reset-password?token=${encodeURIComponent(token)}`;
      await sendPasswordResetEmail({
        to: user.email,
        name: user.name,
        resetUrl,
      });
    },
  },
  session: {
    expiresIn: 60 * 60 * 24, // 1 day
    updateAge: 60 * 60, // Refresh session hourly while active
  },
  user: {
    additionalFields: {
      identifier: {
        type: 'string',
        required: true,
        input: true,
      },
      role: {
        type: 'string',
        required: true,
        input: true,
      },
      portalType: {
        type: 'string',
        required: true,
        input: true,
      },
      status: {
        type: 'string',
        required: true,
        defaultValue: USER_STATUSES.PENDING_PASSWORD_CHANGE,
        input: true,
      },
      phoneNumber: {
        type: 'string',
        required: false,
        input: true,
      },
      companyId: {
        type: 'string',
        required: false,
        input: true,
      },
      createdById: {
        type: 'string',
        required: false,
        input: true,
      },
      accessExpiresAt: {
        type: 'date',
        required: false,
        input: true,
      },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      // Block external HTTP sign-up requests (zero public self-registration)
      if (ctx.path === '/sign-up/email' && ctx.request) {
        throw new APIError('FORBIDDEN', {
          message:
            'Public self-registration is disabled. Accounts are provisioned by the Department Head or Company Representative.',
        });
      }

      // Enforce INACTIVE account denial even if Better Auth /sign-in/email is called directly (#23)
      if (
        ctx.path === '/sign-in/email' &&
        ctx.body &&
        typeof (ctx.body as { email?: unknown }).email === 'string'
      ) {
        const email = (ctx.body as { email: string }).email.trim().toLowerCase();
        const existingUser = await prisma.user.findUnique({
          where: { email },
          select: { status: true },
        });

        if (existingUser?.status === USER_STATUSES.INACTIVE) {
          throw new APIError('FORBIDDEN', {
            message:
              'Your account is inactive. Please contact the Department Head or Company Representative.',
          });
        }
      }
    }),
  },
  advanced: {
    useSecureCookies: env.NODE_ENV === 'production',
    defaultCookieAttributes: {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.NODE_ENV === 'production',
      path: '/',
    },
  },
  trustedOrigins: [env.CLIENT_URL],
});

export type Session = typeof auth.$Infer.Session;
export type User = typeof auth.$Infer.Session.user;
