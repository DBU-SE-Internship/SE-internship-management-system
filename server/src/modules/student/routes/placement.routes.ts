import { Router } from 'express';
import { validate } from '../../../shared/middleware/validate';
import {
  downloadMyAssignmentLetterHandler,
  downloadPlacementAssignmentLetterHandler,
  getMyPlacementHandler,
  getPlacementByIdHandler,
} from '../controllers/placement.controller';
import { placementIdParamSchema } from '../validations/placement.validation';

const placementRoutes = Router();

placementRoutes.get('/placement', getMyPlacementHandler);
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
