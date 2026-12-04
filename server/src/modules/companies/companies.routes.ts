import { Router } from 'express';
import { PORTAL_TYPES, ROLES } from '../../shared/constants/roles';
import { authenticateSession } from '../../shared/middleware/auth.middleware';
import { requirePortal, requireRole } from '../../shared/middleware/rbac.middleware';
import { validate } from '../../shared/middleware/validate';
import {
  getCompanyOnboardingStatusHandler,
  listCompaniesHandler,
  registerExistingCompanyRepHandler,
  resendCompanyRepInvitationHandler,
  updatePartnershipVerificationHandler,
} from './companies.controller';
import {
  companyIdParamsSchema,
  companyRepParamsSchema,
  listCompaniesQuerySchema,
  registerExistingCompanyRepSchema,
  updatePartnershipVerificationSchema,
} from './companies.validation';

const router = Router();

// Company Representative endpoints (OUTSIDER portal)
router.get(
  '/me/onboarding-status',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  getCompanyOnboardingStatusHandler
);

// Department Head endpoints (INSIDER portal)
router.get(
  '/',
  authenticateSession,
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.DEPARTMENT_HEAD]),
  validate({ query: listCompaniesQuerySchema }),
  listCompaniesHandler
);

router.post(
  '/:companyId/representatives',
  authenticateSession,
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.DEPARTMENT_HEAD]),
  validate({
    params: companyIdParamsSchema,
    body: registerExistingCompanyRepSchema,
  }),
  registerExistingCompanyRepHandler
);

router.post(
  '/:companyId/representatives/:userId/resend-invitation',
  authenticateSession,
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.DEPARTMENT_HEAD]),
  validate({ params: companyRepParamsSchema }),
  resendCompanyRepInvitationHandler
);

router.patch(
  '/:companyId/partnership',
  authenticateSession,
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.DEPARTMENT_HEAD]),
  validate({
    params: companyIdParamsSchema,
    body: updatePartnershipVerificationSchema,
  }),
  updatePartnershipVerificationHandler
);

export default router;
