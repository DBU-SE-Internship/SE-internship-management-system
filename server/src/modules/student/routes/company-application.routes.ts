import express, { Router } from 'express';
import { validate } from '../../../shared/middleware/validate';
import {
  downloadStudentResumeHandler,
  getAvailableCompanyByIdHandler,
  getAvailableCompanyCriteriaHandler,
  getCompanyFiltersHandler,
  getStudentApplicationByIdHandler,
  getStudentEligibilityHandler,
  listAvailableCompaniesHandler,
  listStudentApplicationsHandler,
  submitApplicationHandler,
  uploadStudentDocumentHandler,
  uploadStudentResumeHandler,
  withdrawApplicationHandler,
} from '../controllers/company-application.controller';
import {
  applicationFilterQuerySchema,
  applicationIdParamSchema,
  capacityIdParamSchema,
  companySearchQuerySchema,
  documentIdParamSchema,
  resumeIdParamSchema,
  submitApplicationSchema,
} from '../validations/company-application.validation';

const companyApplicationRoutes = Router();

// Available approved company capacities (#26, #27)
companyApplicationRoutes.get('/companies/filters', getCompanyFiltersHandler);
companyApplicationRoutes.get(
  '/companies',
  validate({ query: companySearchQuerySchema }),
  listAvailableCompaniesHandler
);
companyApplicationRoutes.get(
  '/companies/:capacityId',
  validate({ params: capacityIdParamSchema }),
  getAvailableCompanyByIdHandler
);
companyApplicationRoutes.get(
  '/companies/:capacityId/criteria',
  validate({ params: capacityIdParamSchema }),
  getAvailableCompanyCriteriaHandler
);

const rawDocumentParser = express.raw({
  type: [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/octet-stream',
  ],
  limit: '6mb',
});

// Optional resume & certificate uploads (PDF/DOCX up to 5MB)
companyApplicationRoutes.post('/resumes', rawDocumentParser, uploadStudentResumeHandler);
companyApplicationRoutes.get(
  '/resumes/:resumeId',
  validate({ params: resumeIdParamSchema }),
  downloadStudentResumeHandler
);
companyApplicationRoutes.post('/documents', rawDocumentParser, uploadStudentDocumentHandler);
companyApplicationRoutes.get(
  '/documents/:documentId',
  validate({ params: documentIdParamSchema }),
  downloadStudentResumeHandler
);

// Student eligibility, application submission, tracking & withdrawal (#29, #30, #31, #32)
companyApplicationRoutes.get('/eligibility', getStudentEligibilityHandler);
companyApplicationRoutes.get(
  '/applications',
  validate({ query: applicationFilterQuerySchema }),
  listStudentApplicationsHandler
);
companyApplicationRoutes.get(
  '/applications/:applicationId',
  validate({ params: applicationIdParamSchema }),
  getStudentApplicationByIdHandler
);
companyApplicationRoutes.post(
  '/applications',
  validate({ body: submitApplicationSchema }),
  submitApplicationHandler
);
companyApplicationRoutes.patch(
  '/applications/:applicationId/withdraw',
  validate({ params: applicationIdParamSchema }),
  withdrawApplicationHandler
);

export default companyApplicationRoutes;
