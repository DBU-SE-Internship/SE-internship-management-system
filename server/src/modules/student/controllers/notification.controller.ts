import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import {
  clearAllStudentNotifications,
  clearStudentNotification,
  getUnreadNotificationCount,
  listStudentNotifications,
  markAllStudentNotificationsAsRead,
  markStudentNotificationAsRead,
} from '../services/notification.service';
import { requireAuthenticatedUser } from '../utils/request-user';
import {
  notificationListQuerySchema,
  type NotificationIdParamDTO,
} from '../validations/notification.validation';

export async function listStudentNotificationsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const query = notificationListQuerySchema.parse(req.query);
    const feed = await listStudentNotifications(user.id, query);
    ApiResponse.success(res, feed);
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
    const user = requireAuthenticatedUser(req);
    const unreadCount = await getUnreadNotificationCount(user.id);
    ApiResponse.success(res, { unreadCount });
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
    const user = requireAuthenticatedUser(req);
    const { notificationId } = req.params as unknown as NotificationIdParamDTO;
    const result = await markStudentNotificationAsRead(
      user.id,
      notificationId
    );
    ApiResponse.success(res, result, 'Notification marked as read.');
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
    const user = requireAuthenticatedUser(req);
    const result = await markAllStudentNotificationsAsRead(user.id);
    ApiResponse.success(res, result, 'All notifications marked as read.');
  } catch (error) {
    next(error);
  }
}

export async function clearNotificationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const { notificationId } = req.params as unknown as NotificationIdParamDTO;
    const result = await clearStudentNotification(user.id, notificationId);
    ApiResponse.success(res, result, 'Notification cleared.');
  } catch (error) {
    next(error);
  }
}

export async function clearAllNotificationsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const result = await clearAllStudentNotifications(user.id);
    ApiResponse.success(res, result, 'All notifications cleared.');
  } catch (error) {
    next(error);
  }
}
