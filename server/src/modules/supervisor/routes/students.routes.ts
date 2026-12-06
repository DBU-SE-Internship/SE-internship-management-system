import { Router } from 'express';
import { validate } from '../../../shared/middleware/validate';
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

export default studentsRoutes;
