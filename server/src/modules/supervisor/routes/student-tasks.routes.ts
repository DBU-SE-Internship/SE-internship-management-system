import express, { Router } from 'express';
import { validate } from '../../../shared/middleware/validate';
import {
  listStudentAssignedTasksHandler,
  submitStudentTaskHandler,
  uploadTaskAttachmentHandler,
} from '../controllers/tasks.controller';
import { getStudentOwnAttendanceHandler } from '../controllers/attendance.controller';
import { getStudentEvaluationViewHandler } from '../controllers/evaluations.controller';
import {
  listStudentTasksQuerySchema,
  submitStudentTaskSchema,
  taskIdParamsSchema,
} from '../validations/tasks.validation';

const studentTasksRoutes = Router();

studentTasksRoutes.post(
  '/tasks/attachments',
  express.raw({ type: () => true, limit: '11mb' }),
  uploadTaskAttachmentHandler
);

studentTasksRoutes.get(
  '/tasks',
  validate({ query: listStudentTasksQuerySchema }),
  listStudentAssignedTasksHandler
);

studentTasksRoutes.post(
  '/tasks/:taskId/submissions',
  validate({ params: taskIdParamsSchema, body: submitStudentTaskSchema }),
  submitStudentTaskHandler
);

studentTasksRoutes.get('/evaluation', getStudentEvaluationViewHandler);
studentTasksRoutes.get('/attendance', getStudentOwnAttendanceHandler);

export default studentTasksRoutes;
