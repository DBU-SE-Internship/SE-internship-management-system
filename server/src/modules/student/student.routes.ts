import { Router } from 'express';
import { PORTAL_TYPES, ROLES } from '../../shared/constants/roles';
import {
  authenticateSession,
  requireActiveAccount,
} from '../../shared/middleware/auth.middleware';
import { requirePortal, requireRole } from '../../shared/middleware/rbac.middleware';
import appealRoutes from './routes/appeal.routes';
import companyApplicationRoutes from './routes/company-application.routes';
import dashboardScheduleRoutes from './routes/dashboard-schedule.routes';
import gradesRoutes from './routes/grades.routes';
import messagesRoutes from './routes/messages.routes';
import notificationRoutes from './routes/notification.routes';
import placementRoutes from './routes/placement.routes';
import reportRoutes from './routes/report.routes';
import studentTaskRoutes from './routes/task.routes';

const studentRoutes = Router();

// All Student endpoints enforce active session, ACTIVE account status,
// University Insider portal, and STUDENT role on the server (#18, #20, #23).
studentRoutes.use(
  authenticateSession,
  requireActiveAccount,
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.STUDENT])
);

studentRoutes.use(dashboardScheduleRoutes);
studentRoutes.use(companyApplicationRoutes);
studentRoutes.use(placementRoutes);
studentRoutes.use(reportRoutes);
studentRoutes.use(studentTaskRoutes);
studentRoutes.use(appealRoutes);
studentRoutes.use(gradesRoutes);
studentRoutes.use(messagesRoutes);
studentRoutes.use(notificationRoutes);

export default studentRoutes;
