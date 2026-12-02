import { Request, Response, NextFunction } from 'express';
import { fromNodeHeaders } from 'better-auth/node';
import { auth } from '../../lib/auth';
import type { MentorAuthenticatedUser, Role } from './mentor.types';

export interface MentorRequest extends Request {
  mentorUser?: MentorAuthenticatedUser;
}

/**
 * Verifies an active Better Auth session and enforces the MENTOR role.
 */
export async function requireMentorAuth(
  req: MentorRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session?.user) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHENTICATED',
          message: 'Authentication required. Please log in to continue.',
          details: [],
        },
      });
      return;
    }

    const userRole = session.user.role as Role | undefined;

    if (userRole !== 'MENTOR') {
      res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Access denied. Academic Advisor (MENTOR) role is required.',
          details: [],
        },
      });
      return;
    }

    req.mentorUser = {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      identifier: session.user.identifier,
      role: userRole,
    };

    next();
  } catch (error) {
    next(error);
  }
}
