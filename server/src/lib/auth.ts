import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { USER_STATUSES } from '../shared/constants/roles';

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // Refresh session daily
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
