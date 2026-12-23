import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../shared/utils/apiResponse';
import {
  createDepartmentHeadAccount,
  executeCycleRollover,
  getCycleRolloverPreview,
  getPlatformAnalytics,
  getSystemHealth,
  listActiveAdminSessions,
  listAdminUsers,
  listAuditLogs,
  revokeAdminSession,
  updateAdminUserStatus,
} from './system-admin.service';
import {
  auditLogsQuerySchema,
  rolloverPreviewQuerySchema,
  sessionsQuerySchema,
  usersQuerySchema,
  type CreateDepartmentHeadDTO,
  type ExecuteRolloverDTO,
  type UpdateUserStatusDTO,
} from './system-admin.validation';

export async function getSystemHealthHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const health = await getSystemHealth();
    ApiResponse.success(res, health, 'System health retrieved successfully');
  } catch (error) {
    next(error);
  }
}

export async function getPlatformAnalyticsHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const analytics = await getPlatformAnalytics();
    ApiResponse.success(
      res,
      analytics,
      'Platform analytics retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function listAuditLogsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = auditLogsQuerySchema.parse(req.query);
    const result = await listAuditLogs(query);
    ApiResponse.paginated(res, result.items, result.pagination);
  } catch (error) {
    next(error);
  }
}

export async function listAdminUsersHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = usersQuerySchema.parse(req.query);
    const result = await listAdminUsers(query);
    ApiResponse.paginated(res, result.items, result.pagination);
  } catch (error) {
    next(error);
  }
}

export async function createDepartmentHeadHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await createDepartmentHeadAccount(
      req.user!.id,
      req.body as CreateDepartmentHeadDTO,
      req.headers,
      req.ip || req.socket.remoteAddress || null
    );
    ApiResponse.created(
      res,
      result,
      'Department Head account provisioned successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function updateAdminUserStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = req.params as { userId: string };
    const { status } = req.body as UpdateUserStatusDTO;
    const updated = await updateAdminUserStatus(
      req.user!.id,
      userId,
      status,
      req.headers,
      req.ip || req.socket.remoteAddress || null
    );
    ApiResponse.success(res, updated, 'User account status updated successfully');
  } catch (error) {
    next(error);
  }
}

export async function listActiveSessionsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = sessionsQuerySchema.parse(req.query);
    const result = await listActiveAdminSessions(req.session!.id, query);
    ApiResponse.paginated(res, result.items, result.pagination);
  } catch (error) {
    next(error);
  }
}

export async function revokeAdminSessionHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { sessionId } = req.params as { sessionId: string };
    await revokeAdminSession(
      req.user!.id,
      sessionId,
      req.session!.id,
      req.headers,
      req.ip || req.socket.remoteAddress || null
    );
    ApiResponse.success(res, null, 'Session revoked successfully');
  } catch (error) {
    next(error);
  }
}

export async function getCycleRolloverPreviewHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = rolloverPreviewQuerySchema.parse(req.query);
    const preview = await getCycleRolloverPreview(query);
    ApiResponse.success(
      res,
      preview,
      'Academic cycle rollover preview generated successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function executeCycleRolloverHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await executeCycleRollover(
      req.user!.id,
      req.body as ExecuteRolloverDTO,
      req.headers,
      req.ip || req.socket.remoteAddress || null
    );
    ApiResponse.success(
      res,
      result,
      'Academic cycle rollover completed successfully'
    );
  } catch (error) {
    next(error);
  }
}
