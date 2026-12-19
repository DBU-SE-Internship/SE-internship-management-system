import type { NextFunction, Request, Response } from 'express';
import type { AuthenticatedUser } from '../../shared/types/express';
import { ApiResponse } from '../../shared/utils/apiResponse';
import { AppError } from '../../shared/utils/AppError';
import {
  downloadMyCompanyPlacementLetter,
  getMyCompanyPlacementById,
  getMyCompanyPlacementFilterOptions,
  getMyCompanyPlacementHistory,
  getMyCompanyPlacementLetterMeta,
  listMyCompanyPlacementNotifications,
  listMyCompanyPlacements,
  markAllCompanyPlacementNotificationsRead,
  markCompanyPlacementNotificationRead,
} from './placements.service';
import type {
  NotificationIdParamsDTO,
  PlacementIdParamsDTO,
} from './placements.validation';
import {
  listCompanyNotificationsQuerySchema,
  listCompanyPlacementsQuerySchema,
} from './placements.validation';

function requireUser(req: Request): AuthenticatedUser {
  if (!req.user) {
    throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
  }
  return req.user;
}

export async function listMyCompanyPlacementsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = listCompanyPlacementsQuerySchema.parse(req.query);
    const result = await listMyCompanyPlacements(requireUser(req), query);
    ApiResponse.paginated(res, result.items, result.pagination);
  } catch (error) {
    next(error);
  }
}

export async function getMyCompanyPlacementFilterOptionsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const options = await getMyCompanyPlacementFilterOptions(requireUser(req));
    ApiResponse.success(res, options);
  } catch (error) {
    next(error);
  }
}

export async function getMyCompanyPlacementByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { placementId } = req.params as unknown as PlacementIdParamsDTO;
    const detail = await getMyCompanyPlacementById(
      requireUser(req),
      placementId
    );
    ApiResponse.success(res, detail);
  } catch (error) {
    next(error);
  }
}

export async function getMyCompanyPlacementHistoryHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { placementId } = req.params as unknown as PlacementIdParamsDTO;
    const histories = await getMyCompanyPlacementHistory(
      requireUser(req),
      placementId
    );
    ApiResponse.success(res, histories);
  } catch (error) {
    next(error);
  }
}

export async function getMyCompanyPlacementLetterMetaHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { placementId } = req.params as unknown as PlacementIdParamsDTO;
    const meta = await getMyCompanyPlacementLetterMeta(
      requireUser(req),
      placementId
    );
    ApiResponse.success(res, meta);
  } catch (error) {
    next(error);
  }
}

export async function downloadMyCompanyPlacementLetterHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { placementId } = req.params as unknown as PlacementIdParamsDTO;
    const disposition =
      req.query.disposition === 'inline' ? 'inline' : 'attachment';
    const letter = await downloadMyCompanyPlacementLetter(
      requireUser(req),
      placementId
    );
    res.setHeader('Content-Type', letter.mimeType);
    res.setHeader(
      'Content-Disposition',
      `${disposition}; filename="${letter.fileName}"`
    );
    res.status(200).send(letter.content);
  } catch (error) {
    next(error);
  }
}

export async function listMyCompanyPlacementNotificationsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = listCompanyNotificationsQuerySchema.parse(req.query);
    const result = await listMyCompanyPlacementNotifications(
      requireUser(req),
      query
    );
    ApiResponse.success(res, result);
  } catch (error) {
    next(error);
  }
}

export async function markCompanyPlacementNotificationReadHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { notificationId } = req.params as unknown as NotificationIdParamsDTO;
    const item = await markCompanyPlacementNotificationRead(
      requireUser(req),
      notificationId
    );
    ApiResponse.success(res, item, 'Notification marked as read.');
  } catch (error) {
    next(error);
  }
}

export async function markAllCompanyPlacementNotificationsReadHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await markAllCompanyPlacementNotificationsRead(
      requireUser(req)
    );
    ApiResponse.success(
      res,
      result,
      'All placement notifications marked as read.'
    );
  } catch (error) {
    next(error);
  }
}
