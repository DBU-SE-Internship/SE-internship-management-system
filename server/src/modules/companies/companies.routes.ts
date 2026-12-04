import { Router } from 'express';
import { PORTAL_TYPES, ROLES } from '../../shared/constants/roles';
import { authenticateSession } from '../../shared/middleware/auth.middleware';
import { requirePortal, requireRole } from '../../shared/middleware/rbac.middleware';
import { validate } from '../../shared/middleware/validate';
import {
  checkInternshipAccessHandler,
  completeMyCompanyProfileHandler,
  getCompanyOnboardingStatusHandler,
  getCompanyProfileByIdHandler,
  getMyCompanyProfileHandler,
  getMyCompanyVerificationStatusHandler,
  listCompaniesHandler,
  registerExistingCompanyRepHandler,
  resendCompanyRepInvitationHandler,
  updateMyCompanyProfileHandler,
  updatePartnershipVerificationHandler,
} from './companies.controller';
import { requireVerifiedCompanyAccess } from './companies.middleware';
import {
  companyIdParamsSchema,
  companyRepParamsSchema,
  completeCompanyProfileSchema,
  listCompaniesQuerySchema,
  registerExistingCompanyRepSchema,
  updateCompanyProfileSchema,
  updatePartnershipVerificationSchema,
} from './companies.validation';

const router = Router();

// ---------------------------------------------------------------------------
// Company Representative Self-Service Endpoints (OUTSIDER Portal)
// ---------------------------------------------------------------------------

router.get(
  '/me/onboarding-status',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  getCompanyOnboardingStatusHandler
);

router.get(
  '/me',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  getMyCompanyProfileHandler
);

router.post(
  '/me/complete-profile',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  validate({ body: completeCompanyProfileSchema }),
  completeMyCompanyProfileHandler
);

router.patch(
  '/me',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  validate({ body: updateCompanyProfileSchema }),
  updateMyCompanyProfileHandler
);

router.get(
  '/me/verification-status',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  getMyCompanyVerificationStatusHandler
);

router.get(
  '/me/internship-access',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  checkInternshipAccessHandler
);

// ---------------------------------------------------------------------------
// Department Head Partnership & Provisioning Endpoints (INSIDER Portal)
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Scoped Company Detail Retrieval (Department Head or Owning Company Rep)
// ---------------------------------------------------------------------------

router.get(
  '/:companyId',
  authenticateSession,
  requireRole([ROLES.DEPARTMENT_HEAD, ROLES.COMPANY_REP]),
  validate({ params: companyIdParamsSchema }),
  getCompanyProfileByIdHandler
);

export default router;
