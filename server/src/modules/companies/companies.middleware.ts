import type { NextFunction, Request, Response } from 'express';
import { ROLES } from '../../shared/constants/roles';
import { AppError } from '../../shared/utils/AppError';
import { assertCompanyInternshipAccess } from './companies.service';

/**
 * Enforces company-side internship access restrictions (#355).
 * Must be mounted after `authenticateSession`.
 *
 * Blocks company representatives (and workplace supervisors, if applicable)
 * unless the user is ACTIVE, the company profile is completed and verified,
 * and the university-company partnership is ACTIVE and not MoU-expired.
 */
export async function requireVerifiedCompanyAccess(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
    }

    if (
      req.user.role === ROLES.COMPANY_REP ||
      req.user.role === ROLES.SUPERVISOR
    ) {
      await assertCompanyInternshipAccess(req.user);
    }

    next();
  } catch (error) {
    next(error);
  }
}
