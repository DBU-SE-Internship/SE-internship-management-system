import { Router } from 'express';
import { PORTAL_TYPES, ROLES } from '../../../shared/constants/roles';
import { authenticateSession } from '../../../shared/middleware/auth.middleware';
import { requirePortal, requireRole } from '../../../shared/middleware/rbac.middleware';
import { requireCompanyAccess } from '../../../shared/middleware/company-access.middleware';
import { validate } from '../../../shared/middleware/validate';
import {
  createCompanyCapacityHandler,
  getCompanyCapacityHandler,
  listCompanyCapacitiesHandler,
  updateCompanyCapacityHandler,
  updateCompanyCapacityStatusHandler,
} from '../controllers/company-capacities.controller';
import {
  companyCapacityListQuerySchema,
  companyParamsSchema,
  createCompanyCapacitySchema,
  opportunityParamsSchema,
  updateCompanyCapacitySchema,
  updateCapacityStatusSchema,
} from '../validations/department-head.validation';

const companyCapacityRoutes = Router();
const capacityRoles = [ROLES.DEPARTMENT_HEAD, ROLES.COMPANY_REP] as const;

companyCapacityRoutes.use(
  authenticateSession,
  requireRole(capacityRoles)
);

companyCapacityRoutes.get(
  '/:companyId/opportunities',
  validate({ params: companyParamsSchema, query: companyCapacityListQuerySchema }),
  requireCompanyAccess,
  listCompanyCapacitiesHandler
);
companyCapacityRoutes.post(
  '/:companyId/opportunities',
  validate({ params: companyParamsSchema, body: createCompanyCapacitySchema }),
  requireCompanyAccess,
  createCompanyCapacityHandler
);
companyCapacityRoutes.get(
  '/:companyId/opportunities/:opportunityId',
  validate({ params: opportunityParamsSchema }),
  requireCompanyAccess,
  getCompanyCapacityHandler
);
companyCapacityRoutes.patch(
  '/:companyId/opportunities/:opportunityId',
  requireRole([ROLES.DEPARTMENT_HEAD]),
  requirePortal(PORTAL_TYPES.INSIDER),
  validate({
    params: opportunityParamsSchema,
    body: updateCompanyCapacitySchema,
  }),
  requireCompanyAccess,
  updateCompanyCapacityHandler
);
companyCapacityRoutes.patch(
  '/:companyId/opportunities/:opportunityId/status',
  requireRole([ROLES.DEPARTMENT_HEAD]),
  requirePortal(PORTAL_TYPES.INSIDER),
  validate({
    params: opportunityParamsSchema,
    body: updateCapacityStatusSchema,
  }),
  requireCompanyAccess,
  updateCompanyCapacityStatusHandler
);

export default companyCapacityRoutes;
