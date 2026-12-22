import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import { AppError } from '../../../shared/utils/AppError';
import { registerNotificationSseClient } from '../domain/notifications.events';
import { supervisorNotificationsService } from '../services/notifications.service';
import {
  type ListNotificationsQueryInput,
  notificationIdParamsSchema,
} from '../validations/notifications.validation';

function getAuthenticatedUserId(req: Request): string {
  if (!req.user?.id) {
    throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
  }
  return req.user.id;
}

export function streamSupervisorNotificationsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    const supervisorId = getAuthenticatedUserId(req);

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    res.write(
      `event: connected\ndata: ${JSON.stringify({ userId: supervisorId })}\n\n`
    );

    const cleanup = registerNotificationSseClient(supervisorId, res);
    req.on('close', () => {
      cleanup();
    });
  } catch (error) {
    next(error);
  }
}

export async function listSupervisorNotificationsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const query = req.query as unknown as ListNotificationsQueryInput;
    const feed = await supervisorNotificationsService.listNotifications(
      supervisorId,
      query
    );

    ApiResponse.success(
      res,
      feed,
      'Supervisor notifications retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function getUnreadNotificationCountHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const result =
      await supervisorNotificationsService.getUnreadCount(supervisorId);

    ApiResponse.success(
      res,
      result,
      'Unread notification count retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function markNotificationReadHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { notificationId } = notificationIdParamsSchema.parse(req.params);
    const result = await supervisorNotificationsService.markAsRead(
      supervisorId,
      notificationId
    );

    ApiResponse.success(res, result, 'Notification marked as read');
  } catch (error) {
    next(error);
  }
}

export async function markAllNotificationsReadHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const result =
      await supervisorNotificationsService.markAllAsRead(supervisorId);

    ApiResponse.success(res, result, 'All notifications marked as read');
  } catch (error) {
    next(error);
  }
}
