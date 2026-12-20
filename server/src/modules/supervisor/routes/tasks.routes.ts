import express, { Router } from 'express';
import { validate } from '../../../shared/middleware/validate';
import {
  cancelTaskHandler,
  createTaskHandler,
  deleteTaskHandler,
  getSupervisorTaskDetailsHandler,
  listSupervisorProjectsHandler,
  listSupervisorTasksHandler,
  reviewTaskSubmissionHandler,
  updateTaskHandler,
  uploadTaskAttachmentHandler,
} from '../controllers/tasks.controller';
import {
  cancelTaskSchema,
  createTaskSchema,
  listTasksQuerySchema,
  reviewTaskSchema,
  taskIdParamsSchema,
  updateTaskSchema,
} from '../validations/tasks.validation';

const tasksRoutes = Router();

tasksRoutes.post(
  '/attachments',
  express.raw({ type: () => true, limit: '11mb' }),
  uploadTaskAttachmentHandler
);

tasksRoutes.get('/projects', listSupervisorProjectsHandler);

tasksRoutes.get(
  '/',
  validate({ query: listTasksQuerySchema }),
  listSupervisorTasksHandler
);

tasksRoutes.post(
  '/',
  validate({ body: createTaskSchema }),
  createTaskHandler
);

tasksRoutes.get(
  '/:taskId',
  validate({ params: taskIdParamsSchema }),
  getSupervisorTaskDetailsHandler
);

tasksRoutes.patch(
  '/:taskId',
  validate({ params: taskIdParamsSchema, body: updateTaskSchema }),
  updateTaskHandler
);

tasksRoutes.patch(
  '/:taskId/cancel',
  validate({ params: taskIdParamsSchema, body: cancelTaskSchema }),
  cancelTaskHandler
);

tasksRoutes.delete(
  '/:taskId',
  validate({ params: taskIdParamsSchema }),
  deleteTaskHandler
);

tasksRoutes.patch(
  '/:taskId/review',
  validate({ params: taskIdParamsSchema, body: reviewTaskSchema }),
  reviewTaskSubmissionHandler
);

export default tasksRoutes;
