import { Router } from 'express';
import { ROLES } from '../../shared/constants/roles';
import { authenticateSession } from '../../shared/middleware/auth.middleware';
import { requireRole } from '../../shared/middleware/rbac.middleware';
import { validate } from '../../shared/middleware/validate';
import {
  registerCompanyHandler,
  registerMentorHandler,
  registerStudentHandler,
} from './users.controller';
import {
  registerCompanySchema,
  registerMentorSchema,
  registerStudentSchema,
} from './users.validation';

const router = Router();

// All stakeholder provisioning routes require an active DEPARTMENT_HEAD session
router.use(authenticateSession, requireRole([ROLES.DEPARTMENT_HEAD]));

router.post(
  '/students',
  validate({ body: registerStudentSchema }),
  registerStudentHandler
);

router.post(
  '/mentors',
  validate({ body: registerMentorSchema }),
  registerMentorHandler
);

router.post(
  '/companies',
  validate({ body: registerCompanySchema }),
  registerCompanyHandler
);

export default router;
