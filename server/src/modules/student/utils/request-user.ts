import type { Request } from 'express';
import { AppError } from '../../../shared/utils/AppError';

export function requireAuthenticatedUser(req: Request) {
  if (!req.user) {
    throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
  }
  return req.user;
}
