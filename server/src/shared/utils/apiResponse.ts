import type { Response } from 'express';
import type {
  ApiErrorDetail,
  ApiErrorResponse,
  ApiPaginatedResponse,
  ApiSuccessResponse,
  PaginationMeta,
} from '../types/common.types';

export class ApiResponse {
  static success<T>(
    res: Response,
    data: T,
    message?: string,
    statusCode = 200
  ): Response<ApiSuccessResponse<T>> {
    return res.status(statusCode).json({
      success: true,
      ...(message ? { message } : {}),
      data,
    });
  }

  static created<T>(
    res: Response,
    data: T,
    message = 'Resource created successfully'
  ): Response<ApiSuccessResponse<T>> {
    return ApiResponse.success(res, data, message, 201);
  }

  static paginated<T>(
    res: Response,
    data: T[],
    pagination: PaginationMeta,
    statusCode = 200
  ): Response<ApiPaginatedResponse<T>> {
    return res.status(statusCode).json({
      success: true,
      data,
      pagination,
    });
  }

  static error(
    res: Response,
    statusCode: number,
    code: string,
    message: string,
    details: ApiErrorDetail[] = []
  ): Response<ApiErrorResponse> {
    return res.status(statusCode).json({
      success: false,
      error: {
        code,
        message,
        details,
      },
    });
  }
}
