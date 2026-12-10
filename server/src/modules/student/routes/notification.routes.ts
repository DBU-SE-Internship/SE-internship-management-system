import { Router } from 'express';
import { validate } from '../../../shared/middleware/validate';
import {
  getUnreadNotificationCountHandler,
  listStudentNotificationsHandler,
  markAllNotificationsReadHandler,
  markNotificationReadHandler,
} from '../controllers/notification.controller';
import {
  notificationIdParamSchema,
  notificationListQuerySchema,
} from '../validations/notification.validation';

const notificationRoutes = Router();

notificationRoutes.get(
  '/notifications',
  validate({ query: notificationListQuerySchema }),
  listStudentNotificationsHandler
);
notificationRoutes.get(
  '/notifications/unread-count',
  getUnreadNotificationCountHandler
);
notificationRoutes.patch(
  '/notifications/read-all',
  markAllNotificationsReadHandler
);
notificationRoutes.patch(
  '/notifications/:notificationId/read',
  validate({ params: notificationIdParamSchema }),
  markNotificationReadHandler
);

export default notificationRoutes;
