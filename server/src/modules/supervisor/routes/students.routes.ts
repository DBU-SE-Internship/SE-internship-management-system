import { Router } from 'express';
import { validate } from '../../../shared/middleware/validate';
import { getStudentAttendanceSummaryHandler } from '../controllers/attendance.controller';
import {
  getAssignedStudentDetailsHandler,
  listAssignedStudentsHandler,
} from '../controllers/students.controller';
import {
  listAssignedStudentsQuerySchema,
  studentIdParamsSchema,
} from '../validations/students.validation';

const studentsRoutes = Router();

studentsRoutes.get(
  '/',
  validate({ query: listAssignedStudentsQuerySchema }),
  listAssignedStudentsHandler
);

studentsRoutes.get(
  '/:studentId',
  validate({ params: studentIdParamsSchema }),
  getAssignedStudentDetailsHandler
);

studentsRoutes.get(
  '/:studentId/attendance-summary',
  validate({ params: studentIdParamsSchema }),
  getStudentAttendanceSummaryHandler
);

export default studentsRoutes;
