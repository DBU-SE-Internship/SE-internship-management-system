import { Router } from 'express';
import { authenticateSession } from '../../shared/middleware/auth.middleware';
import { validate } from '../../shared/middleware/validate';
import {
  getMeHandler,
  loginInsiderHandler,
  loginPartnerHandler,
  logoutHandler,
} from './auth.controller';
import { portalLoginSchema } from './auth.validation';

const router = Router();

router.post(
  '/insider/login',
  validate({ body: portalLoginSchema }),
  loginInsiderHandler
);

router.post(
  '/partner/login',
  validate({ body: portalLoginSchema }),
  loginPartnerHandler
);

router.post('/logout', authenticateSession, logoutHandler);
router.get('/me', authenticateSession, getMeHandler);

export default router;
