import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../shared/utils/apiResponse';
import {
  changeUserPassword,
  login,
  logoutSession,
  requestPasswordReset,
  resetUserPassword,
} from './auth.service';
import type {
  ChangePasswordDTO,
  ForgotPasswordDTO,
  PortalLoginDTO,
  ResetPasswordDTO,
} from './auth.validation';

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

export async function forgotPasswordHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await requestPasswordReset(req.body as ForgotPasswordDTO, req.headers);
    ApiResponse.success(
      res,
      null,
      'If an account with that email exists, password reset instructions have been sent.'
    );
  } catch (error) {
    next(error);
  }
}

export async function resetPasswordHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await resetUserPassword(req.body as ResetPasswordDTO, req.headers);
    ApiResponse.success(
      res,
      null,
      'Your password has been reset successfully. You can now sign in.'
    );
  } catch (error) {
    next(error);
  }
}
