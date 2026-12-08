import { Router } from 'express';
import { validate } from '../../../shared/middleware/validate';
import {
  getAttendanceSummariesHandler,
  getDailyAttendanceSheetHandler,
  listAttendanceHistoryHandler,
  recordAttendanceHandler,
  updateAttendanceHandler,
} from '../controllers/attendance.controller';
import {
  attendanceIdParamsSchema,
  attendanceSheetQuerySchema,
  listAttendanceQuerySchema,
  recordAttendanceSchema,
  updateAttendanceSchema,
} from '../validations/attendance.validation';

const attendanceRoutes = Router();

attendanceRoutes.get(
  '/',
  validate({ query: listAttendanceQuerySchema }),
  listAttendanceHistoryHandler
);

attendanceRoutes.get(
  '/sheet',
  validate({ query: attendanceSheetQuerySchema }),
  getDailyAttendanceSheetHandler
);

attendanceRoutes.get('/summaries', getAttendanceSummariesHandler);

attendanceRoutes.post(
  '/',
  validate({ body: recordAttendanceSchema }),
  recordAttendanceHandler
);

attendanceRoutes.patch(
  '/:attendanceId',
  validate({ params: attendanceIdParamsSchema, body: updateAttendanceSchema }),
  updateAttendanceHandler
);

export default attendanceRoutes;
