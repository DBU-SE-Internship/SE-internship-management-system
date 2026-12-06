import { Router } from 'express';
import { authenticateSession } from '../../shared/middleware/auth.middleware';
import { validate } from '../../shared/middleware/validate';
import {
  changePasswordHandler,
  getMeHandler,
  loginHandler,
  logoutHandler,
} from './auth.controller';
import { changePasswordSchema, portalLoginSchema } from './auth.validation';

const router = Router();

router.post('/login', validate({ body: portalLoginSchema }), loginHandler);
router.post('/logout', authenticateSession, logoutHandler);
router.get('/me', authenticateSession, getMeHandler);
router.post(
  '/change-password',
  authenticateSession,
  validate({ body: changePasswordSchema }),
  changePasswordHandler
);

export default router;
