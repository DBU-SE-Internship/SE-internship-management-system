import { Router } from 'express';
import { validate } from '../../../shared/middleware/validate';
import {
  getStudentDashboardHandler,
  getStudentScheduleByIdHandler,
  getStudentScheduleHandler,
} from '../controllers/dashboard-schedule.controller';
import { scheduleIdParamSchema } from '../validations/placement.validation';

const dashboardScheduleRoutes = Router();

dashboardScheduleRoutes.get('/dashboard', getStudentDashboardHandler);
dashboardScheduleRoutes.get('/schedule', getStudentScheduleHandler);
dashboardScheduleRoutes.get(
  '/schedule/:scheduleId',
  validate({ params: scheduleIdParamSchema }),
  getStudentScheduleByIdHandler
);

export default dashboardScheduleRoutes;
