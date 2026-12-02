import { Router } from 'express';
import { requireMentorAuth } from './mentor.middleware';
import {
  getAssignedStudentCountHandler,
  getDashboardSummaryHandler,
  getNextSupervisionVisitHandler,
  getPendingWeeklyReportsCountHandler,
} from './mentor.controller';

const mentorRoutes = Router();

// All Mentor endpoints require authenticated MENTOR role
mentorRoutes.use(requireMentorAuth);

mentorRoutes.get('/dashboard', getDashboardSummaryHandler);
mentorRoutes.get('/dashboard/assigned-students-count', getAssignedStudentCountHandler);
mentorRoutes.get('/dashboard/pending-reports-count', getPendingWeeklyReportsCountHandler);
mentorRoutes.get('/dashboard/next-visit', getNextSupervisionVisitHandler);

export default mentorRoutes;
