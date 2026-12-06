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
  updateTaskScoreHandler,
  uploadTaskAttachmentHandler,
} from '../controllers/tasks.controller';
import {
  cancelTaskSchema,
  createTaskSchema,
  listTasksQuerySchema,
  reviewTaskSchema,
  taskIdParamsSchema,
  updateTaskSchema,
  updateTaskScoreSchema,
} from '../validations/tasks.validation';

const tasksRoutes = Router();

tasksRoutes.post(
  '/attachments',
  express.raw({ type: () => true, limit: '6mb' }),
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

tasksRoutes.patch(
  '/:taskId/score',
  validate({ params: taskIdParamsSchema, body: updateTaskScoreSchema }),
  updateTaskScoreHandler
);

export default tasksRoutes;
