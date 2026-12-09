import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import {
  getPlacement,
  getPlacementApplication,
  getPlacementApplicationSummary,
  getPlacementOpportunity,
  getPlacementStudent,
  listPlacementApplications,
  listPlacementApplicationStudentGroups,
  listPlacementOpportunities,
  listPlacementStudents,
  listPlacements,
} from '../services/placement-data.service';
import {
  createPlacementRun,
  deleteRejectedPlacementRun,
  finalizePlacementRun,
  generatePlacementRun,
  getPlacementRun,
  listPlacementRuns,
  reviewPlacementRun,
  updatePlacementRunStatus,
} from '../services/placement-runs.service';
import {
  applicationIdParamSchema,
  capacityIdParamSchema,
  createPlacementRunSchema,
  finalizePlacementRunSchema,
  placementApplicationListQuerySchema,
  placementApplicationStudentGroupsQuerySchema,
  placementApplicationSummaryQuerySchema,
  placementListQuerySchema,
  placementOpportunityListQuerySchema,
  placementRunIdParamSchema,
  placementRunListQuerySchema,
  placementStudentListQuerySchema,
  placementIdParamSchema,
  reviewPlacementRunSchema,
  updatePlacementRunStatusSchema,
  studentIdentifierParamSchema,
} from '../validations/placement-management.validation';

export async function listPlacementStudentsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = placementStudentListQuerySchema.parse(req.query);
    const result = await listPlacementStudents(query);
    ApiResponse.paginated(res, result.items, result.pagination);
  } catch (error) {
    next(error);
  }
}

export async function getPlacementStudentHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { studentIdentifier } = studentIdentifierParamSchema.parse(req.params);
    const student = await getPlacementStudent(studentIdentifier);
    ApiResponse.success(res, student);
  } catch (error) {
    next(error);
  }
}

export async function listPlacementOpportunitiesHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = placementOpportunityListQuerySchema.parse(req.query);
    const result = await listPlacementOpportunities(query);
    ApiResponse.paginated(res, result.items, result.pagination);
  } catch (error) {
    next(error);
  }
}

export async function getPlacementOpportunityHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { capacityId } = capacityIdParamSchema.parse(req.params);
    const opportunity = await getPlacementOpportunity(capacityId);
    ApiResponse.success(res, opportunity);
  } catch (error) {
    next(error);
  }
}

export async function listPlacementsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = placementListQuerySchema.parse(req.query);
    const result = await listPlacements(query);
    ApiResponse.paginated(res, result.items, result.pagination);
  } catch (error) {
    next(error);
  }
}

export async function getPlacementHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { placementId } = placementIdParamSchema.parse(req.params);
    const placement = await getPlacement(placementId);
    ApiResponse.success(res, placement);
  } catch (error) {
    next(error);
  }
}

export async function listPlacementApplicationsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = placementApplicationListQuerySchema.parse(req.query);
    const result = await listPlacementApplications(query);
    ApiResponse.paginated(res, result.items, result.pagination);
  } catch (error) {
    next(error);
  }
}

export async function listPlacementApplicationStudentGroupsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = placementApplicationStudentGroupsQuerySchema.parse(req.query);
    const result = await listPlacementApplicationStudentGroups(query);
    ApiResponse.paginated(res, result.items, result.pagination);
  } catch (error) {
    next(error);
  }
}

export async function getPlacementApplicationSummaryHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = placementApplicationSummaryQuerySchema.parse(req.query);
    const summary = await getPlacementApplicationSummary(query);
    ApiResponse.success(res, summary);
  } catch (error) {
    next(error);
  }
}

export async function getPlacementApplicationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { applicationId } = applicationIdParamSchema.parse(req.params);
    const application = await getPlacementApplication(applicationId);
    ApiResponse.success(res, application);
  } catch (error) {
    next(error);
  }
}

export async function listPlacementRunsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = placementRunListQuerySchema.parse(req.query);
    const result = await listPlacementRuns(query);
    ApiResponse.paginated(res, result.items, result.pagination);
  } catch (error) {
    next(error);
  }
}

export async function createPlacementRunHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const dto = createPlacementRunSchema.parse(req.body);
    const run = await createPlacementRun(dto, req.user!.id);
    ApiResponse.created(res, run, 'Placement run created.');
  } catch (error) {
    next(error);
  }
}

export async function getPlacementRunHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { runId } = placementRunIdParamSchema.parse(req.params);
    const run = await getPlacementRun(runId);
    ApiResponse.success(res, run);
  } catch (error) {
    next(error);
  }
}

export async function deleteRejectedPlacementRunHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { runId } = placementRunIdParamSchema.parse(req.params);
    const result = await deleteRejectedPlacementRun(runId);
    ApiResponse.success(res, result, 'Rejected placement run deleted.');
  } catch (error) {
    next(error);
  }
}

export async function generatePlacementRunHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { runId } = placementRunIdParamSchema.parse(req.params);
    const run = await generatePlacementRun(runId);
    ApiResponse.success(res, run, 'Provisional placement results generated.');
  } catch (error) {
    next(error);
  }
}

export async function updatePlacementRunStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { runId } = placementRunIdParamSchema.parse(req.params);
    const dto = updatePlacementRunStatusSchema.parse(req.body);
    const run = await updatePlacementRunStatus(runId, dto);
    ApiResponse.success(res, run, 'Placement run status updated.');
  } catch (error) {
    next(error);
  }
}

export async function reviewPlacementRunHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { runId } = placementRunIdParamSchema.parse(req.params);
    const dto = reviewPlacementRunSchema.parse(req.body);
    const run = await reviewPlacementRun(runId, dto, req.user!.id);
    ApiResponse.success(res, run, 'Placement run review saved.');
  } catch (error) {
    next(error);
  }
}

export async function finalizePlacementRunHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { runId } = placementRunIdParamSchema.parse(req.params);
    const dto = finalizePlacementRunSchema.parse(req.body);
    const run = await finalizePlacementRun(runId, req.user!.id, dto);
    ApiResponse.success(res, run, 'Placement run finalized.');
  } catch (error) {
    next(error);
  }
}
