import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import { AppError } from '../../../shared/utils/AppError';
import {
  getAssignmentLetterForStudent,
  getMyPlacement,
  getStudentPlacementById,
} from '../services/placement.service';
import type { PlacementIdParamDTO } from '../validations/placement.validation';

function requireAuthenticatedUser(req: Request) {
  if (!req.user) {
    throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
  }
  return req.user;
}

export async function getMyPlacementHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const placement = await getMyPlacement(user);
    ApiResponse.success(
      res,
      placement,
      placement
        ? 'Placement details retrieved successfully.'
        : 'Placement assignment is currently pending.'
    );
  } catch (error) {
    next(error);
  }
}

export async function getPlacementByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const { placementId } = req.params as unknown as PlacementIdParamDTO;
    const placement = await getStudentPlacementById(user, placementId);
    ApiResponse.success(res, placement);
  } catch (error) {
    next(error);
  }
}

async function sendAssignmentLetterResponse(
  req: Request,
  res: Response,
  next: NextFunction,
  placementId?: string
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const letter = await getAssignmentLetterForStudent(user, placementId);
    res.setHeader('Content-Type', letter.mimeType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${letter.fileName}"`
    );
    res.status(200).send(letter.content);
  } catch (error) {
    next(error);
  }
}

export async function downloadMyAssignmentLetterHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  await sendAssignmentLetterResponse(req, res, next);
}

export async function downloadPlacementAssignmentLetterHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const { placementId } = req.params as unknown as PlacementIdParamDTO;
  await sendAssignmentLetterResponse(req, res, next, placementId);
}
