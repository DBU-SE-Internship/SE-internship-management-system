import { Router } from 'express';
import { authenticateSession } from '../../shared/middleware/auth.middleware';
import {
  loginRateLimiter,
  passwordResetRateLimiter,
} from '../../shared/middleware/rateLimiter';
import { validate } from '../../shared/middleware/validate';
import {
  changePasswordHandler,
  forgotPasswordHandler,
  getMeHandler,
  loginHandler,
  logoutHandler,
  resetPasswordHandler,
} from './auth.controller';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  portalLoginSchema,
  resetPasswordSchema,
} from './auth.validation';

const router = Router();

router.post(
  '/login',
  loginRateLimiter,
  validate({ body: portalLoginSchema }),
  loginHandler
);
router.post('/logout', authenticateSession, logoutHandler);
router.get('/me', authenticateSession, getMeHandler);
router.post(
  '/change-password',
  authenticateSession,
  validate({ body: changePasswordSchema }),
  changePasswordHandler
);
router.post(
  '/forgot-password',
  passwordResetRateLimiter,
  validate({ body: forgotPasswordSchema }),
  forgotPasswordHandler
);
router.post(
  '/reset-password',
  validate({ body: resetPasswordSchema }),
  resetPasswordHandler
);

export default router;
