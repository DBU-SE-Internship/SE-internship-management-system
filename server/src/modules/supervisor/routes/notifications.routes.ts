import { Router } from 'express';
import { validate } from '../../../shared/middleware/validate';
import {
  getUnreadNotificationCountHandler,
  listSupervisorNotificationsHandler,
  markAllNotificationsReadHandler,
  markNotificationReadHandler,
  streamSupervisorNotificationsHandler,
} from '../controllers/notifications.controller';
import {
  listNotificationsQuerySchema,
  notificationIdParamsSchema,
} from '../validations/notifications.validation';

const notificationsRoutes = Router();

notificationsRoutes.get('/stream', streamSupervisorNotificationsHandler);
notificationsRoutes.get('/unread-count', getUnreadNotificationCountHandler);

notificationsRoutes.get(
  '/',
  validate({ query: listNotificationsQuerySchema }),
  listSupervisorNotificationsHandler
);

notificationsRoutes.post('/read-all', markAllNotificationsReadHandler);

notificationsRoutes.patch(
  '/:notificationId/read',
  validate({ params: notificationIdParamsSchema }),
  markNotificationReadHandler
);

export default notificationsRoutes;
