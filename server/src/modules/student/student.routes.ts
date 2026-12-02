import { Router } from 'express';
import { PORTAL_TYPES, ROLES } from '../../shared/constants/roles';
import { authenticateSession } from '../../shared/middleware/auth.middleware';
import { requirePortal, requireRole } from '../../shared/middleware/rbac.middleware';
import companyApplicationRoutes from './routes/company-application.routes';

const studentRoutes = Router();

// All Student endpoints enforce active session, University Insider portal, and STUDENT role
studentRoutes.use(
  authenticateSession,
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.STUDENT])
);

studentRoutes.use(companyApplicationRoutes);

export default studentRoutes;
