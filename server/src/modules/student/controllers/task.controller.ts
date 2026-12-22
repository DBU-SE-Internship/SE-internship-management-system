import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import { requireAuthenticatedUser } from '../utils/request-user';
import {
  getStudentTaskById,
  listStudentTasks,
  updateStudentTaskProgress,
} from '../services/student-task.service';
import {
  studentTaskFilterQuerySchema,
  updateStudentTaskProgressSchema,
  type TaskIdParamDTO,
} from '../validations/task.validation';

export async function listStudentTasksHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const filters = studentTaskFilterQuerySchema.parse(req.query);
    const tasks = await listStudentTasks(user.id, filters);
    ApiResponse.success(res, tasks);
  } catch (error) {
    next(error);
  }
}

export async function getStudentTaskByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const { taskId } = req.params as unknown as TaskIdParamDTO;
    const task = await getStudentTaskById(user.id, taskId);
    ApiResponse.success(res, task);
  } catch (error) {
    next(error);
  }
}

export async function updateStudentTaskProgressHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const { taskId } = req.params as unknown as TaskIdParamDTO;
    const payload = updateStudentTaskProgressSchema.parse(req.body);
    const updated = await updateStudentTaskProgress(user.id, taskId, payload);
    ApiResponse.success(res, updated, 'Task progress updated successfully.');
  } catch (error) {
    next(error);
  }
}
