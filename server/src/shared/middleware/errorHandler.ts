import type { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError';
import { ApiResponse } from '../utils/apiResponse';
import type { ApiErrorDetail } from '../types/common.types';

export function notFoundHandler(req: Request, res: Response): Response {
  return ApiResponse.error(
    res,
    404,
    'NOT_FOUND',
    `Route ${req.method} ${req.originalUrl} not found`
  );
}

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): Response {
  if (err instanceof AppError) {
    return ApiResponse.error(res, err.statusCode, err.code, err.message, err.details);
  }

  if (err instanceof ZodError) {
    const details: ApiErrorDetail[] = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));

    return ApiResponse.error(
      res,
      422,
      'VALIDATION_ERROR',
      'Input validation failed. Please check the submitted fields.',
      details
    );
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const target = Array.isArray(err.meta?.target)
        ? err.meta.target.join(', ')
        : 'field';
      return ApiResponse.error(
        res,
        409,
        'CONFLICT',
        `A record with this ${target} already exists.`
      );
    }

    if (err.code === 'P2025') {
      return ApiResponse.error(
        res,
        404,
        'NOT_FOUND',
        'The requested record was not found.'
      );
    }
  }

  console.error('[Unhandled Error]:', err);

  const message =
    process.env.NODE_ENV === 'production'
      ? 'An unexpected internal server error occurred.'
      : err.message || 'Internal server error';

  return ApiResponse.error(res, 500, 'INTERNAL_SERVER_ERROR', message);
}
