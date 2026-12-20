import { Router } from 'express';
import { validate } from '../../../shared/middleware/validate';
import {
  downloadSupervisorFinalReportPdfHandler,
  getSupervisorFinalReportDetailHandler,
  listSupervisorFinalReportsHandler,
  saveSupervisorFinalReportDraftHandler,
  submitSupervisorFinalReportHandler,
} from '../controllers/final-reports.controller';
import {
  listFinalReportsQuerySchema,
  saveFinalReportDraftSchema,
  submitFinalReportSchema,
} from '../validations/final-reports.validation';
import { studentIdParamsSchema } from '../validations/students.validation';

const finalReportsRoutes = Router();

finalReportsRoutes.get(
  '/',
  validate({ query: listFinalReportsQuerySchema }),
  listSupervisorFinalReportsHandler
);

finalReportsRoutes.get(
  '/:studentId',
  validate({ params: studentIdParamsSchema }),
  getSupervisorFinalReportDetailHandler
);

finalReportsRoutes.get(
  '/:studentId/pdf',
  validate({ params: studentIdParamsSchema }),
  downloadSupervisorFinalReportPdfHandler
);

finalReportsRoutes.patch(
  '/:studentId/draft',
  validate({
    params: studentIdParamsSchema,
    body: saveFinalReportDraftSchema,
  }),
  saveSupervisorFinalReportDraftHandler
);

finalReportsRoutes.post(
  '/:studentId/submit',
  validate({
    params: studentIdParamsSchema,
    body: submitFinalReportSchema,
  }),
  submitSupervisorFinalReportHandler
);

export default finalReportsRoutes;
