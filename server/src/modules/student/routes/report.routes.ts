import express, { Router } from 'express';
import { validate } from '../../../shared/middleware/validate';
import {
  downloadReportFileHandler,
  downloadWeeklyTemplatePdfHandler,
  getReportByIdHandler,
  getStudentFeedbackOverviewHandler,
  getStudentReportContextHandler,
  listReportsHandler,
  resubmitReportHandler,
  submitReportHandler,
  updateReportHandler,
  uploadReportFileHandler,
} from '../controllers/report.controller';
import {
  reportFileIdParamSchema,
  reportFilterQuerySchema,
  reportIdParamSchema,
  resubmitReportSchema,
  submitReportSchema,
  updateReportSchema,
  weeklyTemplatePdfSchema,
} from '../validations/report.validation';

const reportRoutes = Router();

// Allow payloads slightly over 10 MB through raw parser so service returns structured 413 FILE_TOO_LARGE
const rawReportFileParser = express.raw({
  type: '*/*',
  limit: '12mb',
});

reportRoutes.get('/reports/context', getStudentReportContextHandler);
reportRoutes.post(
  '/reports/weekly-template-pdf',
  validate({ body: weeklyTemplatePdfSchema }),
  downloadWeeklyTemplatePdfHandler
);
reportRoutes.post('/report-files', rawReportFileParser, uploadReportFileHandler);
reportRoutes.get(
  '/report-files/:fileId',
  validate({ params: reportFileIdParamSchema }),
  downloadReportFileHandler
);

reportRoutes.get(
  '/reports',
  validate({ query: reportFilterQuerySchema }),
  listReportsHandler
);
reportRoutes.get(
  '/reports/:reportId',
  validate({ params: reportIdParamSchema }),
  getReportByIdHandler
);
reportRoutes.post(
  '/reports',
  validate({ body: submitReportSchema }),
  submitReportHandler
);
reportRoutes.patch(
  '/reports/:reportId',
  validate({ params: reportIdParamSchema, body: updateReportSchema }),
  updateReportHandler
);
reportRoutes.patch(
  '/reports/:reportId/resubmit',
  validate({ params: reportIdParamSchema, body: resubmitReportSchema }),
  resubmitReportHandler
);

reportRoutes.get('/feedback', getStudentFeedbackOverviewHandler);

export default reportRoutes;
