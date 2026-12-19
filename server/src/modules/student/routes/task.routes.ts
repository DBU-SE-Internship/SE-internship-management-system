import { Router } from 'express';
import { validate } from '../../../shared/middleware/validate';
import {
  getStudentTaskByIdHandler,
  listStudentTasksHandler,
  updateStudentTaskProgressHandler,
} from '../controllers/task.controller';
import {
  studentTaskFilterQuerySchema,
  taskIdParamSchema,
  updateStudentTaskProgressSchema,
} from '../validations/task.validation';

const studentTaskRoutes = Router();

studentTaskRoutes.get(
  '/tasks',
  validate({ query: studentTaskFilterQuerySchema }),
  listStudentTasksHandler
);
studentTaskRoutes.get(
  '/tasks/:taskId',
  validate({ params: taskIdParamSchema }),
  getStudentTaskByIdHandler
);
studentTaskRoutes.patch(
  '/tasks/:taskId/progress',
  validate({ params: taskIdParamSchema, body: updateStudentTaskProgressSchema }),
  updateStudentTaskProgressHandler
);

export default studentTaskRoutes;
