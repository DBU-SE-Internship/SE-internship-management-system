import express, { Router } from 'express';
import { validate } from '../../../shared/middleware/validate';
import {
  deleteStudentAppealHandler,
  downloadAppealEvidenceHandler,
  getStudentAppealByIdHandler,
  listStudentAppealsHandler,
  submitAppealHandler,
  updateStudentAppealHandler,
  uploadAppealEvidenceHandler,
} from '../controllers/appeal.controller';
import {
  appealIdParamSchema,
  appealListQuerySchema,
  createAppealSchema,
  evidenceFileIdParamSchema,
  updateAppealSchema,
} from '../validations/appeal.validation';

const appealRoutes = Router();

const rawEvidenceParser = express.raw({
  type: '*/*',
  limit: '12mb',
});

appealRoutes.post(
  '/appeals/evidence',
  rawEvidenceParser,
  uploadAppealEvidenceHandler
);
appealRoutes.get(
  '/appeals/evidence/:fileId',
  validate({ params: evidenceFileIdParamSchema }),
  downloadAppealEvidenceHandler
);

appealRoutes.get(
  '/appeals',
  validate({ query: appealListQuerySchema }),
  listStudentAppealsHandler
);
appealRoutes.post(
  '/appeals',
  validate({ body: createAppealSchema }),
  submitAppealHandler
);
appealRoutes.get(
  '/appeals/:appealId',
  validate({ params: appealIdParamSchema }),
  getStudentAppealByIdHandler
);
appealRoutes.patch(
  '/appeals/:appealId',
  validate({ params: appealIdParamSchema, body: updateAppealSchema }),
  updateStudentAppealHandler
);
appealRoutes.delete(
  '/appeals/:appealId',
  validate({ params: appealIdParamSchema }),
  deleteStudentAppealHandler
);

export default appealRoutes;
