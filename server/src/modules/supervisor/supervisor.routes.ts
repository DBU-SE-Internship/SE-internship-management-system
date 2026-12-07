import { Router } from 'express';
import { PORTAL_TYPES, ROLES } from '../../shared/constants/roles';
import {
  authenticateSession,
  requireActiveAccount,
} from '../../shared/middleware/auth.middleware';
import { requirePortal, requireRole } from '../../shared/middleware/rbac.middleware';
import { validate } from '../../shared/middleware/validate';
import { downloadTaskAttachmentHandler } from './controllers/tasks.controller';
import dashboardRoutes from './routes/dashboard.routes';
import evaluationsRoutes from './routes/evaluations.routes';
import studentTasksRoutes from './routes/student-tasks.routes';
import studentsRoutes from './routes/students.routes';
import tasksRoutes from './routes/tasks.routes';
import { attachmentIdParamsSchema } from './validations/tasks.validation';

const supervisorRoutes = Router();

// All /api/supervisor endpoints require an authenticated, ACTIVE session
supervisorRoutes.use(authenticateSession);
supervisorRoutes.use(requireActiveAccount);

// Download task brief or student submission documents
supervisorRoutes.get(
  '/attachments/:attachmentId',
  requireRole([
    ROLES.SUPERVISOR,
    ROLES.STUDENT,
    ROLES.MENTOR,
    ROLES.DEPARTMENT_HEAD,
  ]),
  validate({ params: attachmentIdParamsSchema }),
  downloadTaskAttachmentHandler
);

// FR-3.5 (#120, #121): Student-facing supervisor task retrieval & submissions
supervisorRoutes.use(
  '/student',
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.STUDENT]),
  studentTasksRoutes
);

// Workplace Supervisor portal routes
const supervisorPortalRoutes = Router();
supervisorPortalRoutes.use(requirePortal(PORTAL_TYPES.OUTSIDER));
supervisorPortalRoutes.use(requireRole([ROLES.SUPERVISOR]));

supervisorPortalRoutes.use('/dashboard', dashboardRoutes);
supervisorPortalRoutes.use('/students', studentsRoutes);
supervisorPortalRoutes.use('/tasks', tasksRoutes);
supervisorPortalRoutes.use('/evaluations', evaluationsRoutes);

supervisorRoutes.use('/', supervisorPortalRoutes);

export default supervisorRoutes;
