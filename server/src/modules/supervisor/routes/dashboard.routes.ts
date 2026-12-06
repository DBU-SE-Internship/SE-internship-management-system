import { Router } from 'express';
import { validate } from '../../../shared/middleware/validate';
import {
  getAbsenceWarningsHandler,
  getAssignedStudentCountHandler,
  getDashboardSummaryHandler,
  getPendingTaskReviewsCountHandler,
  getUnreadMessagesCountHandler,
  getUpcomingVisitsHandler,
} from '../controllers/dashboard.controller';
import { dashboardQuerySchema } from '../validations/dashboard.validation';

const dashboardRoutes = Router();

dashboardRoutes.use(validate({ query: dashboardQuerySchema }));

dashboardRoutes.get('/', getDashboardSummaryHandler);
dashboardRoutes.get('/assigned-students-count', getAssignedStudentCountHandler);
dashboardRoutes.get('/pending-task-reviews-count', getPendingTaskReviewsCountHandler);
dashboardRoutes.get('/absence-warnings', getAbsenceWarningsHandler);
dashboardRoutes.get('/upcoming-visits', getUpcomingVisitsHandler);
dashboardRoutes.get('/unread-messages-count', getUnreadMessagesCountHandler);

export default dashboardRoutes;
