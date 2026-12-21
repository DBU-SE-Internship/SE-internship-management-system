import { Router } from 'express';
import { ROLES } from '../../shared/constants/roles';
import { authenticateSession } from '../../shared/middleware/auth.middleware';
import { requireRole } from '../../shared/middleware/rbac.middleware';
import { validate } from '../../shared/middleware/validate';
import {
  createDepartmentHeadHandler,
  getPlatformAnalyticsHandler,
  getSystemHealthHandler,
  listActiveSessionsHandler,
  listAdminUsersHandler,
  listAuditLogsHandler,
  revokeAdminSessionHandler,
  updateAdminUserStatusHandler,
} from './system-admin.controller';
import {
  auditLogsQuerySchema,
  createDepartmentHeadSchema,
  sessionIdParamSchema,
  sessionsQuerySchema,
  updateUserStatusSchema,
  userIdParamSchema,
  usersQuerySchema,
} from './system-admin.validation';

const router = Router();

router.use(authenticateSession, requireRole([ROLES.SYSTEM_ADMIN]));

router.get('/health', getSystemHealthHandler);
router.get('/analytics', getPlatformAnalyticsHandler);
router.get(
  '/audit-logs',
  validate({ query: auditLogsQuerySchema }),
  listAuditLogsHandler
);
router.get(
  '/users',
  validate({ query: usersQuerySchema }),
  listAdminUsersHandler
);
router.post(
  '/department-heads',
  validate({ body: createDepartmentHeadSchema }),
  createDepartmentHeadHandler
);
router.patch(
  '/users/:userId/status',
  validate({ params: userIdParamSchema, body: updateUserStatusSchema }),
  updateAdminUserStatusHandler
);
router.get(
  '/sessions',
  validate({ query: sessionsQuerySchema }),
  listActiveSessionsHandler
);
router.post(
  '/sessions/:sessionId/revoke',
  validate({ params: sessionIdParamSchema }),
  revokeAdminSessionHandler
);

export default router;
