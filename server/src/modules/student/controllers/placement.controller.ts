import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import { requireAuthenticatedUser } from '../utils/request-user';
import {
  getAssignmentLetterForStudent,
  getMyPlacement,
  getStudentAssignedMentorDetails,
  getStudentAssignedSupervisorDetails,
  getStudentPlacementById,
  getStudentPlacementRunStatus,
} from '../services/placement.service';
import type { PlacementIdParamDTO } from '../validations/placement.validation';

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

export async function getMyAssignedMentorHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const mentorDetails = await getStudentAssignedMentorDetails(user);
    ApiResponse.success(
      res,
      mentorDetails,
      'Assigned academic mentor retrieved successfully.'
    );
  } catch (error) {
    next(error);
  }
}

export async function getMyAssignedSupervisorHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const supervisorDetails = await getStudentAssignedSupervisorDetails(user);
    ApiResponse.success(
      res,
      supervisorDetails,
      'Assigned industry supervisor retrieved successfully.'
    );
  } catch (error) {
    next(error);
  }
}

export async function getMyPlacementRunStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const runStatus = await getStudentPlacementRunStatus(user);
    ApiResponse.success(
      res,
      runStatus,
      'Placement run status retrieved successfully.'
    );
  } catch (error) {
    next(error);
  }
}
