import { Router } from 'express';
import { PORTAL_TYPES, ROLES } from '../../shared/constants/roles';
import { authenticateSession } from '../../shared/middleware/auth.middleware';
import { requirePortal, requireRole } from '../../shared/middleware/rbac.middleware';
import {
  getAssignedStudentCountHandler,
  getDashboardSummaryHandler,
  getNextSupervisionVisitHandler,
  getPendingWeeklyReportsCountHandler,
  getUpcomingSupervisionVisitsHandler,
} from './mentor.controller';

const mentorRoutes = Router();

// All Mentor endpoints require authenticated INSIDER session with MENTOR role
mentorRoutes.use(
  authenticateSession,
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.MENTOR])
);

mentorRoutes.get('/dashboard', getDashboardSummaryHandler);
mentorRoutes.get('/dashboard/assigned-students-count', getAssignedStudentCountHandler);
mentorRoutes.get('/dashboard/pending-reports-count', getPendingWeeklyReportsCountHandler);
mentorRoutes.get('/dashboard/next-visit', getNextSupervisionVisitHandler);
mentorRoutes.get('/visits/upcoming', getUpcomingSupervisionVisitsHandler);

export default mentorRoutes;
