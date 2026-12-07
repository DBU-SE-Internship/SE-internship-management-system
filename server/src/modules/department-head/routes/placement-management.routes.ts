import { Router } from 'express';
import { validate } from '../../../shared/middleware/validate';
import {
  createPlacementRunHandler,
  finalizePlacementRunHandler,
  getPlacementApplicationHandler,
  getPlacementHandler,
  getPlacementOpportunityHandler,
  getPlacementRunHandler,
  getPlacementStudentHandler,
  listPlacementApplicationsHandler,
  listPlacementOpportunitiesHandler,
  listPlacementRunsHandler,
  listPlacementStudentsHandler,
  listPlacementsHandler,
  reviewPlacementRunHandler,
  savePlacementRunResultsHandler,
  updatePlacementRunStatusHandler,
} from '../controllers/placement-management.controller';
import {
  applicationIdParamSchema,
  capacityIdParamSchema,
  createPlacementRunSchema,
  placementApplicationListQuerySchema,
  placementIdParamSchema,
  placementListQuerySchema,
  placementOpportunityListQuerySchema,
  placementRunIdParamSchema,
  placementRunListQuerySchema,
  placementStudentListQuerySchema,
  reviewPlacementRunSchema,
  savePlacementRunResultsSchema,
  studentIdentifierParamSchema,
  updatePlacementRunStatusSchema,
} from '../validations/placement-management.validation';

const placementManagementRoutes = Router();

placementManagementRoutes.get(
  '/students',
  validate({ query: placementStudentListQuerySchema }),
  listPlacementStudentsHandler
);
placementManagementRoutes.get(
  '/students/:studentIdentifier',
  validate({
    params: studentIdentifierParamSchema,
  }),
  getPlacementStudentHandler
);

placementManagementRoutes.get(
  '/opportunities',
  validate({ query: placementOpportunityListQuerySchema }),
  listPlacementOpportunitiesHandler
);
placementManagementRoutes.get(
  '/opportunities/:capacityId',
  validate({ params: capacityIdParamSchema }),
  getPlacementOpportunityHandler
);

placementManagementRoutes.get(
  '/records',
  validate({ query: placementListQuerySchema }),
  listPlacementsHandler
);
placementManagementRoutes.get(
  '/records/:placementId',
  validate({ params: placementIdParamSchema }),
  getPlacementHandler
);

placementManagementRoutes.get(
  '/applications',
  validate({ query: placementApplicationListQuerySchema }),
  listPlacementApplicationsHandler
);
placementManagementRoutes.get(
  '/applications/:applicationId',
  validate({ params: applicationIdParamSchema }),
  getPlacementApplicationHandler
);

placementManagementRoutes.get(
  '/runs',
  validate({ query: placementRunListQuerySchema }),
  listPlacementRunsHandler
);
placementManagementRoutes.post(
  '/runs',
  validate({ body: createPlacementRunSchema }),
  createPlacementRunHandler
);
placementManagementRoutes.get(
  '/runs/:runId',
  validate({ params: placementRunIdParamSchema }),
  getPlacementRunHandler
);
placementManagementRoutes.put(
  '/runs/:runId/results',
  validate({
    params: placementRunIdParamSchema,
    body: savePlacementRunResultsSchema,
  }),
  savePlacementRunResultsHandler
);
placementManagementRoutes.patch(
  '/runs/:runId/status',
  validate({
    params: placementRunIdParamSchema,
    body: updatePlacementRunStatusSchema,
  }),
  updatePlacementRunStatusHandler
);
placementManagementRoutes.patch(
  '/runs/:runId/review',
  validate({
    params: placementRunIdParamSchema,
    body: reviewPlacementRunSchema,
  }),
  reviewPlacementRunHandler
);
placementManagementRoutes.post(
  '/runs/:runId/finalize',
  validate({ params: placementRunIdParamSchema }),
  finalizePlacementRunHandler
);

export default placementManagementRoutes;
