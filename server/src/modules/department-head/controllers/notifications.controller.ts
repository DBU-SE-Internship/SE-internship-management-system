import type { NextFunction, Request, Response } from 'express';
import type { AuthenticatedUser } from '../../../shared/types/express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import { AppError } from '../../../shared/utils/AppError';
import {
  listDepartmentHeadNotifications,
  markAllDepartmentHeadNotificationsAsRead,
  markDepartmentHeadNotificationAsRead,
} from '../services/notifications.service';
import { departmentHeadNotificationIdParamSchema } from '../validations/notifications.validation';

function getAuthenticatedUser(req: Request): AuthenticatedUser {
  if (!req.user) {
    throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
  }
  return req.user;
}

export async function listDepartmentHeadNotificationsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await listDepartmentHeadNotifications(
      getAuthenticatedUser(req).id
    );
    ApiResponse.success(res, result);
  } catch (error) {
    next(error);
  }
}

export async function markDepartmentHeadNotificationAsReadHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { notificationId } = departmentHeadNotificationIdParamSchema.parse(
      req.params
    );
    const result = await markDepartmentHeadNotificationAsRead(
      getAuthenticatedUser(req).id,
      notificationId
    );
    ApiResponse.success(res, result, 'Notification marked as read.');
  } catch (error) {
    next(error);
  }
}

export async function markAllDepartmentHeadNotificationsAsReadHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await markAllDepartmentHeadNotificationsAsRead(
      getAuthenticatedUser(req).id
    );
    ApiResponse.success(res, result, 'All notifications marked as read.');
  } catch (error) {
    next(error);
  }
}
