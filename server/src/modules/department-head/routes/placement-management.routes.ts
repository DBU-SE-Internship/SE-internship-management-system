import { Router } from 'express';
import { validate } from '../../../shared/middleware/validate';
import {
  createPlacementRunHandler,
  deletePlacementRunHandler,
  getPlacementApplicationHandler,
  getPlacementApplicationSummaryHandler,
  getPlacementHandler,
  getPlacementOpportunityHandler,
  getPlacementRunHandler,
  getPlacementStudentHandler,
  generatePlacementRunHandler,
  listPlacementAcademicYearsHandler,
  listPlacementApplicationsHandler,
  listPlacementApplicationStudentGroupsHandler,
  listPlacementOpportunitiesHandler,
  listPlacementRunsHandler,
  listPlacementStudentsHandler,
  listPlacementsHandler,
  reviewPlacementRunHandler,
  reverseFinalizedPlacementRunHandler,
  updatePlacementRunStatusHandler,
} from '../controllers/placement-management.controller';
import {
  applicationIdParamSchema,
  capacityIdParamSchema,
  createPlacementRunSchema,
  placementApplicationListQuerySchema,
  placementApplicationStudentGroupsQuerySchema,
  placementApplicationSummaryQuerySchema,
  placementIdParamSchema,
  placementListQuerySchema,
  placementOpportunityListQuerySchema,
  placementRunIdParamSchema,
  placementRunListQuerySchema,
  placementStudentListQuerySchema,
  reviewPlacementRunSchema,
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
  '/application-years',
  listPlacementAcademicYearsHandler
);
placementManagementRoutes.get(
  '/applications/summary',
  validate({ query: placementApplicationSummaryQuerySchema }),
  getPlacementApplicationSummaryHandler
);
placementManagementRoutes.get(
  '/applications/by-student',
  validate({ query: placementApplicationStudentGroupsQuerySchema }),
  listPlacementApplicationStudentGroupsHandler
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
placementManagementRoutes.delete(
  '/runs/:runId',
  validate({ params: placementRunIdParamSchema }),
  deletePlacementRunHandler
);
placementManagementRoutes.post(
  '/runs/:runId/reverse-finalization',
  validate({ params: placementRunIdParamSchema }),
  reverseFinalizedPlacementRunHandler
);
placementManagementRoutes.post(
  '/runs/:runId/match',
  validate({ params: placementRunIdParamSchema }),
  generatePlacementRunHandler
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
export default placementManagementRoutes;
