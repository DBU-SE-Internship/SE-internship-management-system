import { Router } from 'express';
import { validate } from '../../../shared/middleware/validate';
import {
  getSupervisorEvaluationDetailHandler,
  listSupervisorEvaluationsHandler,
  saveSupervisorEvaluationDraftHandler,
  submitSupervisorEvaluationHandler,
} from '../controllers/evaluations.controller';
import {
  saveEvaluationDraftSchema,
  submitEvaluationSchema,
} from '../validations/evaluations.validation';
import { studentIdParamsSchema } from '../validations/students.validation';

const evaluationsRoutes = Router();

evaluationsRoutes.get('/', listSupervisorEvaluationsHandler);

evaluationsRoutes.get(
  '/:studentId',
  validate({ params: studentIdParamsSchema }),
  getSupervisorEvaluationDetailHandler
);

evaluationsRoutes.patch(
  '/:studentId/draft',
  validate({ params: studentIdParamsSchema, body: saveEvaluationDraftSchema }),
  saveSupervisorEvaluationDraftHandler
);

evaluationsRoutes.post(
  '/:studentId/submit',
  validate({ params: studentIdParamsSchema, body: submitEvaluationSchema }),
  submitSupervisorEvaluationHandler
);

export default evaluationsRoutes;
