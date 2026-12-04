import type { NextFunction, Request, Response } from 'express';
import { PORTAL_TYPES } from '../../shared/constants/roles';
import { ApiResponse } from '../../shared/utils/apiResponse';
import { changeUserPassword, loginWithPortal, logoutSession } from './auth.service';
import type { ChangePasswordDTO, PortalLoginDTO } from './auth.validation';

function applyCookies(res: Response, cookies: string[]): void {
  if (cookies.length > 0) {
    res.setHeader('Set-Cookie', cookies);
  }
}

export async function loginInsiderHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await loginWithPortal(
      req.body as PortalLoginDTO,
      PORTAL_TYPES.INSIDER,
      req.headers
    );
    applyCookies(res, result.cookies);
    ApiResponse.success(
      res,
      { user: result.user, redirectTo: result.redirectTo },
      'Signed in to University Portal successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function loginPartnerHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await loginWithPortal(
      req.body as PortalLoginDTO,
      PORTAL_TYPES.OUTSIDER,
      req.headers
    );
    applyCookies(res, result.cookies);
    ApiResponse.success(
      res,
      { user: result.user, redirectTo: result.redirectTo },
      'Signed in to Industry Partner Portal successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function logoutHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const cookies = await logoutSession(req.headers);
    applyCookies(res, cookies);
    ApiResponse.success(res, null, 'Signed out successfully');
  } catch (error) {
    next(error);
  }
}

export function getMeHandler(req: Request, res: Response): void {
  ApiResponse.success(res, { user: req.user }, 'Session retrieved successfully');
}

export async function changePasswordHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await changeUserPassword(
      req.user!.id,
      req.user!.role,
      req.body as ChangePasswordDTO,
      req.headers
    );
    applyCookies(res, result.cookies);
    ApiResponse.success(
      res,
      { redirectTo: result.redirectTo },
      'Password updated successfully'
    );
  } catch (error) {
    next(error);
  }
}
