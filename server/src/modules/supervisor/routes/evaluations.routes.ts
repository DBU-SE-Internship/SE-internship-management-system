import { Router } from 'express';
import { validate } from '../../../shared/middleware/validate';
import {
  downloadSupervisorMonthlyReportPdfHandler,
  getSupervisorEvaluationDetailHandler,
  listSupervisorEvaluationsHandler,
  saveMonthlyEvaluationDraftHandler,
  saveSupervisorEvaluationDraftHandler,
  submitMonthlyEvaluationHandler,
  submitSupervisorEvaluationHandler,
} from '../controllers/evaluations.controller';
import {
  monthlyEvaluationActionSchema,
  monthlyEvaluationParamsSchema,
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

evaluationsRoutes.patch(
  '/:studentId/monthly/:monthNumber/draft',
  validate({
    params: monthlyEvaluationParamsSchema,
    body: monthlyEvaluationActionSchema,
  }),
  saveMonthlyEvaluationDraftHandler
);

evaluationsRoutes.post(
  '/:studentId/monthly/:monthNumber/submit',
  validate({
    params: monthlyEvaluationParamsSchema,
    body: monthlyEvaluationActionSchema,
  }),
  submitMonthlyEvaluationHandler
);

evaluationsRoutes.get(
  '/:studentId/monthly/:monthNumber/pdf',
  validate({ params: monthlyEvaluationParamsSchema }),
  downloadSupervisorMonthlyReportPdfHandler
);

export default evaluationsRoutes;
