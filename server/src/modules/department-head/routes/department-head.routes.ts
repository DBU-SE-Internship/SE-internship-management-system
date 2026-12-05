import { Router } from 'express';
import { ROLES } from '../../../shared/constants/roles';
import { authenticateSession } from '../../../shared/middleware/auth.middleware';
import { requireRole } from '../../../shared/middleware/rbac.middleware';
import { validate } from '../../../shared/middleware/validate';
import {
  getManagedCompanyHandler,
  listManagedCompaniesHandler,
  updateManagedCompanyProfileHandler,
  updateManagedCompanyStatusHandler,
} from '../controllers/companies.controller';
import {
  companyListQuerySchema,
  companyParamsSchema,
  updateCompanyProfileSchema,
  updateCompanyStatusSchema,
} from '../validations/department-head.validation';

const departmentHeadRoutes = Router();

departmentHeadRoutes.use(
  authenticateSession,
  requireRole([ROLES.DEPARTMENT_HEAD])
);

departmentHeadRoutes.get(
  '/companies',
  validate({ query: companyListQuerySchema }),
  listManagedCompaniesHandler
);
departmentHeadRoutes.get(
  '/companies/:companyId',
  validate({ params: companyParamsSchema }),
  getManagedCompanyHandler
);
departmentHeadRoutes.patch(
  '/companies/:companyId',
  validate({ params: companyParamsSchema, body: updateCompanyProfileSchema }),
  updateManagedCompanyProfileHandler
);
departmentHeadRoutes.patch(
  '/companies/:companyId/status',
  validate({ params: companyParamsSchema, body: updateCompanyStatusSchema }),
  updateManagedCompanyStatusHandler
);

export default departmentHeadRoutes;