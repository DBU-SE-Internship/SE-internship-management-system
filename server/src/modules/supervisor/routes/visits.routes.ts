import { Router } from 'express';
import { validate } from '../../../shared/middleware/validate';
import {
  listSupervisionVisitsHandler,
  respondToVisitHandler,
} from '../controllers/visits.controller';
import {
  listVisitsQuerySchema,
  respondToVisitSchema,
  visitIdParamsSchema,
} from '../validations/visits.validation';

const visitsRoutes = Router();

visitsRoutes.get(
  '/',
  validate({ query: listVisitsQuerySchema }),
  listSupervisionVisitsHandler
);

visitsRoutes.patch(
  '/:visitId/respond',
  validate({ params: visitIdParamsSchema, body: respondToVisitSchema }),
  respondToVisitHandler
);

export default visitsRoutes;
