import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import { AppError } from '../../../shared/utils/AppError';
import { supervisorTasksService } from '../services/tasks.service';
import {
  attachmentIdParamsSchema,
  cancelTaskSchema,
  createTaskSchema,
  listStudentTasksQuerySchema,
  listTasksQuerySchema,
  reviewTaskSchema,
  submitStudentTaskSchema,
  taskIdParamsSchema,
  updateTaskSchema,
  updateTaskScoreSchema,
} from '../validations/tasks.validation';

function getAuthenticatedUserId(req: Request): string {
  if (!req.user?.id) {
    throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
  }
  return req.user.id;
}

export async function listSupervisorProjectsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const projects = await supervisorTasksService.listSupervisorProjects(
      supervisorId
    );

    ApiResponse.success(
      res,
      projects,
      'Supervisor projects retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function listSupervisorTasksHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const query = listTasksQuerySchema.parse(req.query);
    const result = await supervisorTasksService.listSupervisorTasks(
      supervisorId,
      query
    );

    ApiResponse.paginated(res, result.items, result.pagination);
  } catch (error) {
    next(error);
  }
}

export async function getSupervisorTaskDetailsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { taskId } = taskIdParamsSchema.parse(req.params);
    const task = await supervisorTasksService.getSupervisorTaskDetails(
      supervisorId,
      taskId
    );

    ApiResponse.success(res, task, 'Task details retrieved successfully');
  } catch (error) {
    next(error);
  }
}

export async function createTaskHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const body = createTaskSchema.parse(req.body);
    const created = await supervisorTasksService.createTask(supervisorId, body);

    const message =
      created.createdCount === 1
        ? 'Task created successfully'
        : `Task assigned to ${created.createdCount} students successfully`;

    ApiResponse.success(res, created, message, 201);
  } catch (error) {
    next(error);
  }
}

export async function updateTaskHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { taskId } = taskIdParamsSchema.parse(req.params);
    const body = updateTaskSchema.parse(req.body);
    const updated = await supervisorTasksService.updateTask(
      supervisorId,
      taskId,
      body
    );

    ApiResponse.success(res, updated, 'Task updated successfully');
  } catch (error) {
    next(error);
  }
}

export async function deleteTaskHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { taskId } = taskIdParamsSchema.parse(req.params);
    const deleted = await supervisorTasksService.deleteTask(
      supervisorId,
      taskId
    );

    ApiResponse.success(res, deleted, 'Task deleted permanently');
  } catch (error) {
    next(error);
  }
}

export async function cancelTaskHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { taskId } = taskIdParamsSchema.parse(req.params);
    const body = cancelTaskSchema.parse(req.body ?? {});
    const cancelled = await supervisorTasksService.cancelTask(
      supervisorId,
      taskId,
      body
    );

    ApiResponse.success(res, cancelled, 'Task cancelled successfully');
  } catch (error) {
    next(error);
  }
}

export async function reviewTaskSubmissionHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { taskId } = taskIdParamsSchema.parse(req.params);
    const body = reviewTaskSchema.parse(req.body);
    const reviewed = await supervisorTasksService.reviewTaskSubmission(
      supervisorId,
      taskId,
      body
    );

    ApiResponse.success(res, reviewed, 'Task submission reviewed successfully');
  } catch (error) {
    next(error);
  }
}

export async function updateTaskScoreHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { taskId } = taskIdParamsSchema.parse(req.params);
    const body = updateTaskScoreSchema.parse(req.body);
    const updated = await supervisorTasksService.updateTaskScore(
      supervisorId,
      taskId,
      body
    );

    ApiResponse.success(res, updated, 'Task score updated successfully');
  } catch (error) {
    next(error);
  }
}

export async function uploadTaskAttachmentHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = getAuthenticatedUserId(req);
    const rawHeaderName = req.header('x-file-name');
    if (!rawHeaderName) {
      throw new AppError(
        'X-File-Name header is required for document upload.',
        422,
        'VALIDATION_ERROR'
      );
    }

    let decodedName = rawHeaderName;
    try {
      decodedName = decodeURIComponent(rawHeaderName);
    } catch {
      decodedName = rawHeaderName;
    }

    const mimeType = req.header('content-type') || 'application/octet-stream';
    const content = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);

    const saved = await supervisorTasksService.saveUploadedAttachment(
      userId,
      decodedName,
      mimeType,
      content
    );

    ApiResponse.success(res, saved, 'Document uploaded successfully', 201);
  } catch (error) {
    next(error);
  }
}

export async function downloadTaskAttachmentHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    getAuthenticatedUserId(req);
    const { attachmentId } = attachmentIdParamsSchema.parse(req.params);
    const record = await supervisorTasksService.getAttachmentForDownload(
      attachmentId
    );

    const safeDownloadName = record.attachmentName.replace(/["\r\n]/g, '_');
    res.setHeader('Content-Type', record.attachmentMimeType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${safeDownloadName}"`
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.status(200).send(record.content);
  } catch (error) {
    next(error);
  }
}

export async function listStudentAssignedTasksHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const studentId = getAuthenticatedUserId(req);
    const query = listStudentTasksQuerySchema.parse(req.query);
    const tasks = await supervisorTasksService.listStudentAssignedTasks(
      studentId,
      query
    );

    ApiResponse.success(
      res,
      tasks,
      'Student supervisor tasks retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function submitStudentTaskHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const studentId = getAuthenticatedUserId(req);
    const { taskId } = taskIdParamsSchema.parse(req.params);
    const body = submitStudentTaskSchema.parse(req.body);
    const result = await supervisorTasksService.submitTaskByStudent(
      studentId,
      taskId,
      body
    );

    ApiResponse.success(res, result, 'Task submission recorded successfully', 201);
  } catch (error) {
    next(error);
  }
}
