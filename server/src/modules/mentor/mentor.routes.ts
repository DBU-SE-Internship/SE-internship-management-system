import { Router } from 'express';
import { PORTAL_TYPES, ROLES } from '../../shared/constants/roles';
import { authenticateSession } from '../../shared/middleware/auth.middleware';
import { requirePortal, requireRole } from '../../shared/middleware/rbac.middleware';
import { validate } from '../../shared/middleware/validate';
import {
  getAssignedStudentCountHandler,
  getDashboardSummaryHandler,
  getNextSupervisionVisitHandler,
  getPendingWeeklyReportsCountHandler,
  getStudentProgressDetailHandler,
  getStudentProgressOverviewHandler,
  getUpcomingSupervisionVisitsHandler,
  requestAdditionalProgressInfoHandler,
  submitProgressFeedbackHandler,
} from './mentor.controller';
import {
  createInfoRequestSchema,
  createProgressFeedbackSchema,
  progressListQuerySchema,
  studentIdParamSchema,
} from './mentor.validation';

const mentorRoutes = Router();

// All Mentor endpoints require authenticated INSIDER session with MENTOR role
mentorRoutes.use(
  authenticateSession,
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.MENTOR])
);

// Dashboard (#64)
mentorRoutes.get('/dashboard', getDashboardSummaryHandler);
mentorRoutes.get('/dashboard/assigned-students-count', getAssignedStudentCountHandler);
mentorRoutes.get('/dashboard/pending-reports-count', getPendingWeeklyReportsCountHandler);
mentorRoutes.get('/dashboard/next-visit', getNextSupervisionVisitHandler);
mentorRoutes.get('/visits/upcoming', getUpcomingSupervisionVisitsHandler);

// Progress Monitoring (#74: #75-#80)
mentorRoutes.get(
  '/progress',
  validate({ query: progressListQuerySchema }),
  getStudentProgressOverviewHandler
);
mentorRoutes.get(
  '/progress/:studentId',
  validate({ params: studentIdParamSchema }),
  getStudentProgressDetailHandler
);
mentorRoutes.post(
  '/progress/:studentId/feedback',
  validate({ params: studentIdParamSchema, body: createProgressFeedbackSchema }),
  submitProgressFeedbackHandler
);
mentorRoutes.post(
  '/progress/:studentId/info-request',
  validate({ params: studentIdParamSchema, body: createInfoRequestSchema }),
  requestAdditionalProgressInfoHandler
);

export default mentorRoutes;
