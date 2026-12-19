import type { NextFunction, Request, Response } from 'express';
import type { AuthenticatedUser } from '../../shared/types/express';
import { ApiResponse } from '../../shared/utils/apiResponse';
import { AppError } from '../../shared/utils/AppError';
import {
  deactivateMyCompanySupervisor,
  getMyCompanySupervisorById,
  listMyCompanySupervisors,
  reactivateMyCompanySupervisor,
  registerMyCompanySupervisor,
  resetMyCompanySupervisorPassword,
  updateMyCompanySupervisor,
} from './supervisors.service';
import {
  listSupervisorsQuerySchema,
  type RegisterSupervisorDTO,
  type SupervisorIdParamsDTO,
  type UpdateSupervisorDTO,
} from './supervisors.validation';

function requireUser(req: Request): AuthenticatedUser {
  if (!req.user) {
    throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
  }
  return req.user;
}

export async function registerMyCompanySupervisorHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const dto = req.body as RegisterSupervisorDTO;
    const result = await registerMyCompanySupervisor(requireUser(req), dto);
    ApiResponse.created(
      res,
      result,
      'Industry supervisor registered and account provisioned successfully.'
    );
  } catch (error) {
    next(error);
  }
}

export async function listMyCompanySupervisorsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = listSupervisorsQuerySchema.parse(req.query);
    const result = await listMyCompanySupervisors(requireUser(req), query);
    ApiResponse.success(res, result);
  } catch (error) {
    next(error);
  }
}

export async function getMyCompanySupervisorByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { supervisorId } = req.params as unknown as SupervisorIdParamsDTO;
    const detail = await getMyCompanySupervisorById(
      requireUser(req),
      supervisorId
    );
    ApiResponse.success(res, detail);
  } catch (error) {
    next(error);
  }
}

export async function updateMyCompanySupervisorHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { supervisorId } = req.params as unknown as SupervisorIdParamsDTO;
    const dto = req.body as UpdateSupervisorDTO;
    const detail = await updateMyCompanySupervisor(
      requireUser(req),
      supervisorId,
      dto
    );
    ApiResponse.success(
      res,
      detail,
      'Industry supervisor information updated successfully.'
    );
  } catch (error) {
    next(error);
  }
}

export async function deactivateMyCompanySupervisorHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { supervisorId } = req.params as unknown as SupervisorIdParamsDTO;
    const detail = await deactivateMyCompanySupervisor(
      requireUser(req),
      supervisorId
    );
    ApiResponse.success(
      res,
      detail,
      'Industry supervisor deactivated successfully.'
    );
  } catch (error) {
    next(error);
  }
}

export async function reactivateMyCompanySupervisorHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { supervisorId } = req.params as unknown as SupervisorIdParamsDTO;
    const detail = await reactivateMyCompanySupervisor(
      requireUser(req),
      supervisorId
    );
    ApiResponse.success(
      res,
      detail,
      'Industry supervisor reactivated successfully.'
    );
  } catch (error) {
    next(error);
  }
}

export async function resetMyCompanySupervisorPasswordHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { supervisorId } = req.params as unknown as SupervisorIdParamsDTO;
    const detail = await resetMyCompanySupervisorPassword(
      requireUser(req),
      supervisorId
    );
    ApiResponse.success(
      res,
      detail,
      'Temporary supervisor password generated. The supervisor must change it on next login.'
    );
  } catch (error) {
    next(error);
  }
}
