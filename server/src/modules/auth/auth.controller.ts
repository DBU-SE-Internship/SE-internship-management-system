import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../shared/utils/apiResponse';
import { changeUserPassword, login, logoutSession } from './auth.service';
import type { ChangePasswordDTO, PortalLoginDTO } from './auth.validation';

function applyCookies(res: Response, cookies: string[]): void {
  if (cookies.length > 0) {
    res.setHeader('Set-Cookie', cookies);
  }
}

export async function loginHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await login(req.body as PortalLoginDTO, req.headers);
    applyCookies(res, result.cookies);
    ApiResponse.success(
      res,
      { user: result.user, redirectTo: result.redirectTo },
      'Signed in successfully'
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
