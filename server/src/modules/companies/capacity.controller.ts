import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../shared/utils/apiResponse';
import {
  createCapacityAnnouncement,
  deleteMyCapacityDraft,
  getMyCapacityAnnouncementById,
  getMyCapacityStatusAndHistory,
  listApprovedCapacityAnnouncements,
  listCapacitiesForDepartmentHeadReview,
  listMyCapacityAnnouncements,
  resubmitMyCapacityAnnouncement,
  reviewCapacityAnnouncement,
  submitMyCapacityAnnouncement,
  updateMyCapacityDraft,
} from './capacity.service';
import {
  listApprovedCapacitiesQuerySchema,
  listCapacitiesQuerySchema,
  listReviewCapacitiesQuerySchema,
  type CapacityIdParamsDTO,
  type CreateCapacityDTO,
  type ResubmitCapacityDTO,
  type ReviewCapacityDTO,
  type UpdateCapacityDraftDTO,
} from './capacity.validation';

export async function createCapacityHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await createCapacityAnnouncement(
      req.user!,
      req.body as CreateCapacityDTO
    );
    ApiResponse.created(
      res,
      result,
      result.status === 'SUBMITTED'
        ? 'Capacity announcement created and submitted for review'
        : 'Capacity announcement saved as draft'
    );
  } catch (error) {
    next(error);
  }
}

export async function listMyCapacitiesHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = listCapacitiesQuerySchema.parse(req.query);
    const { items, pagination } = await listMyCapacityAnnouncements(req.user!, query);
    ApiResponse.paginated(res, items, pagination);
  } catch (error) {
    next(error);
  }
}

export async function getMyCapacityByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { capacityId } = req.params as unknown as CapacityIdParamsDTO;
    const result = await getMyCapacityAnnouncementById(req.user!, capacityId);
    ApiResponse.success(
      res,
      result,
      'Capacity announcement retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function updateMyCapacityDraftHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { capacityId } = req.params as unknown as CapacityIdParamsDTO;
    const result = await updateMyCapacityDraft(
      req.user!,
      capacityId,
      req.body as UpdateCapacityDraftDTO
    );
    ApiResponse.success(res, result, 'Capacity announcement updated successfully');
  } catch (error) {
    next(error);
  }
}

export async function deleteMyCapacityDraftHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { capacityId } = req.params as unknown as CapacityIdParamsDTO;
    const result = await deleteMyCapacityDraft(req.user!, capacityId);
    ApiResponse.success(res, result, 'Capacity draft deleted successfully');
  } catch (error) {
    next(error);
  }
}

export async function submitMyCapacityHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { capacityId } = req.params as unknown as CapacityIdParamsDTO;
    const result = await submitMyCapacityAnnouncement(req.user!, capacityId);
    ApiResponse.success(
      res,
      result,
      'Capacity announcement submitted to Department Head for review'
    );
  } catch (error) {
    next(error);
  }
}

export async function resubmitMyCapacityHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { capacityId } = req.params as unknown as CapacityIdParamsDTO;
    const body = req.body as ResubmitCapacityDTO;
    const result = await resubmitMyCapacityAnnouncement(
      req.user!,
      capacityId,
      body?.note
    );
    ApiResponse.success(
      res,
      result,
      'Revised capacity announcement resubmitted to Department Head for review'
    );
  } catch (error) {
    next(error);
  }
}

export async function getMyCapacityHistoryHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { capacityId } = req.params as unknown as CapacityIdParamsDTO;
    const result = await getMyCapacityStatusAndHistory(req.user!, capacityId);
    ApiResponse.success(
      res,
      result,
      'Capacity announcement status and history retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function listDepartmentHeadReviewCapacitiesHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = listReviewCapacitiesQuerySchema.parse(req.query);
    const { items, pagination } = await listCapacitiesForDepartmentHeadReview(query);
    ApiResponse.paginated(res, items, pagination);
  } catch (error) {
    next(error);
  }
}

export async function listPendingReviewCapacitiesHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = listReviewCapacitiesQuerySchema.parse(req.query);
    const { items, pagination } = await listCapacitiesForDepartmentHeadReview({
      ...parsed,
      status: 'SUBMITTED',
    });
    ApiResponse.paginated(res, items, pagination);
  } catch (error) {
    next(error);
  }
}

export async function reviewCapacityHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { capacityId } = req.params as unknown as CapacityIdParamsDTO;
    const result = await reviewCapacityAnnouncement(
      capacityId,
      req.body as ReviewCapacityDTO,
      req.user!.id
    );
    ApiResponse.success(
      res,
      result,
      result.status === 'APPROVED'
        ? 'Capacity announcement approved successfully'
        : 'Revision requested on capacity announcement'
    );
  } catch (error) {
    next(error);
  }
}

export async function listApprovedCapacitiesHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = listApprovedCapacitiesQuerySchema.parse(req.query);
    const { items, pagination } = await listApprovedCapacityAnnouncements(query);
    ApiResponse.paginated(res, items, pagination);
  } catch (error) {
    next(error);
  }
}
