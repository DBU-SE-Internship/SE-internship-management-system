import { Router } from 'express';
import { validate } from '../../../shared/middleware/validate';
import {
  downloadMyAssignmentLetterHandler,
  downloadPlacementAssignmentLetterHandler,
  getMyAssignedMentorHandler,
  getMyAssignedSupervisorHandler,
  getMyPlacementHandler,
  getMyPlacementRunStatusHandler,
  getPlacementByIdHandler,
} from '../controllers/placement.controller';
import { placementIdParamSchema } from '../validations/placement.validation';

const placementRoutes = Router();

placementRoutes.get('/placement', getMyPlacementHandler);
placementRoutes.get('/placement/mentor', getMyAssignedMentorHandler);
placementRoutes.get('/placement/supervisor', getMyAssignedSupervisorHandler);
placementRoutes.get('/placement/run-status', getMyPlacementRunStatusHandler);
placementRoutes.get(
  '/placement/assignment-letter',
  downloadMyAssignmentLetterHandler
);
placementRoutes.get(
  '/placements/:placementId',
  validate({ params: placementIdParamSchema }),
  getPlacementByIdHandler
);
placementRoutes.get(
  '/placements/:placementId/assignment-letter',
  validate({ params: placementIdParamSchema }),
  downloadPlacementAssignmentLetterHandler
);

export default placementRoutes;
