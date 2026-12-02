import { Router } from 'express';
import { PORTAL_TYPES, ROLES } from '../../shared/constants/roles';
import { authenticateSession } from '../../shared/middleware/auth.middleware';
import { requirePortal, requireRole } from '../../shared/middleware/rbac.middleware';
import dashboardRoutes from './routes/dashboard.routes';
import studentsRoutes from './routes/students.routes';

const supervisorRoutes = Router();

// Enforce Better Auth session, OUTSIDER portal boundary, and SUPERVISOR role
supervisorRoutes.use(authenticateSession);
supervisorRoutes.use(requirePortal(PORTAL_TYPES.OUTSIDER));
supervisorRoutes.use(requireRole([ROLES.SUPERVISOR]));

supervisorRoutes.use('/dashboard', dashboardRoutes);
supervisorRoutes.use('/students', studentsRoutes);

export default supervisorRoutes;
