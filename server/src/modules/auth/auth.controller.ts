import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../shared/utils/apiResponse';
import {
  changeUserPassword,
  getUserProfile,
  listUserSessions,
  login,
  logoutSession,
  requestPasswordReset,
  resetUserPassword,
  revokeOtherUserSessions,
  updateUserProfile,
} from './auth.service';
import type {
  ChangePasswordDTO,
  ForgotPasswordDTO,
  PortalLoginDTO,
  ResetPasswordDTO,
  UpdateProfileDTO,
} from './auth.validation';

function applyCookies(res: Response, cookies: string[]): void {
  if (cookies.length > 0) {
    res.setHeader('Set-Cookie', cookies);
  }
}

function getRequestIp(req: Request): string | null {
  return req.ip || req.socket.remoteAddress || null;
}

export async function loginHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await login(
      req.body as PortalLoginDTO,
      req.headers,
      getRequestIp(req)
    );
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
    const cookies = await logoutSession(
      req.headers,
      req.user?.id,
      getRequestIp(req)
    );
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
      req.headers,
      getRequestIp(req)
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
    await requestPasswordReset(
      req.body as ForgotPasswordDTO,
      req.headers,
      getRequestIp(req)
    );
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
    await resetUserPassword(
      req.body as ResetPasswordDTO,
      req.headers,
      getRequestIp(req)
    );
    ApiResponse.success(
      res,
      null,
      'Your password has been reset successfully. You can now sign in.'
    );
  } catch (error) {
    next(error);
  }
}

export async function getProfileHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const profile = await getUserProfile(req.user!.id);
    ApiResponse.success(res, profile, 'Profile retrieved successfully');
  } catch (error) {
    next(error);
  }
}

export async function updateProfileHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const profile = await updateUserProfile(
      req.user!.id,
      req.body as UpdateProfileDTO
    );
    ApiResponse.success(res, profile, 'Profile updated successfully');
  } catch (error) {
    next(error);
  }
}

export async function listSessionsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const sessions = await listUserSessions(req.session!.id, req.headers);
    ApiResponse.success(res, sessions, 'Active sessions retrieved successfully');
  } catch (error) {
    next(error);
  }
}

export async function revokeOtherSessionsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await revokeOtherUserSessions(req.headers, req.user?.id, getRequestIp(req));
    ApiResponse.success(
      res,
      null,
      'Signed out of all other active sessions successfully'
    );
  } catch (error) {
    next(error);
  }
}
