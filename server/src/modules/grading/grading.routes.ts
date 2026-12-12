import { Router } from 'express';
import { PORTAL_TYPES, ROLES } from '../../shared/constants/roles';
import {
  authenticateSession,
  requireActiveAccount,
} from '../../shared/middleware/auth.middleware';
import { requirePortal, requireRole } from '../../shared/middleware/rbac.middleware';
import { validate } from '../../shared/middleware/validate';
import {
  calculateDepartmentalGradeHandler,
  getGradingWeightsHandler,
  listDepartmentalConsolidationHandler,
  listMentorEvaluationsHandler,
  publishDepartmentalGradeHandler,
  unpublishDepartmentalGradeHandler,
  updateGradingWeightsHandler,
  upsertMentorEvaluationHandler,
} from './grading.controller';
import {
  calculateDepartmentalGradeSchema,
  gradeParamsSchema,
  placementParamsSchema,
  updateGradingWeightsSchema,
  upsertMentorEvaluationSchema,
  weightsQuerySchema,
} from './grading.validation';

const gradingRoutes = Router();

gradingRoutes.use(
  authenticateSession,
  requireActiveAccount,
  requirePortal(PORTAL_TYPES.INSIDER)
);

gradingRoutes.get(
  '/weights',
  requireRole([ROLES.DEPARTMENT_HEAD, ROLES.MENTOR]),
  validate({ query: weightsQuerySchema }),
  getGradingWeightsHandler
);

gradingRoutes.put(
  '/weights',
  requireRole([ROLES.DEPARTMENT_HEAD]),
  validate({ body: updateGradingWeightsSchema }),
  updateGradingWeightsHandler
);

gradingRoutes.get(
  '/mentor/evaluations',
  requireRole([ROLES.MENTOR]),
  listMentorEvaluationsHandler
);

gradingRoutes.put(
  '/mentor/evaluations/:placementId',
  requireRole([ROLES.MENTOR]),
  validate({ params: placementParamsSchema, body: upsertMentorEvaluationSchema }),
  upsertMentorEvaluationHandler
);

gradingRoutes.get(
  '/departmental',
  requireRole([ROLES.DEPARTMENT_HEAD]),
  listDepartmentalConsolidationHandler
);

gradingRoutes.post(
  '/departmental/:placementId/calculate',
  requireRole([ROLES.DEPARTMENT_HEAD]),
  validate({
    params: placementParamsSchema,
    body: calculateDepartmentalGradeSchema,
  }),
  calculateDepartmentalGradeHandler
);

gradingRoutes.patch(
  '/departmental/:gradeId/publish',
  requireRole([ROLES.DEPARTMENT_HEAD]),
  validate({ params: gradeParamsSchema }),
  publishDepartmentalGradeHandler
);

gradingRoutes.patch(
  '/departmental/:gradeId/unpublish',
  requireRole([ROLES.DEPARTMENT_HEAD]),
  validate({ params: gradeParamsSchema }),
  unpublishDepartmentalGradeHandler
);

export default gradingRoutes;
