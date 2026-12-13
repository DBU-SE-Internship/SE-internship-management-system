import express, { Router } from 'express';
import { PORTAL_TYPES, ROLES } from '../../shared/constants/roles';
import { authenticateSession } from '../../shared/middleware/auth.middleware';
import { requirePortal, requireRole } from '../../shared/middleware/rbac.middleware';
import { validate } from '../../shared/middleware/validate';
import {
  chatEventsStreamHandler,
  deleteMessageHandler,
  downloadChatAttachmentHandler,
  editMessageHandler,
  forwardMessageHandler,
  getConversationMessagesHandler,
  heartbeatPresenceHandler,
  listChatContactsHandler,
  openConversationHandler,
  sendMessageHandler,
  typingIndicatorHandler,
  uploadChatAttachmentHandler,
} from './mentor-chat.controller';
import {
  addReportCommentHandler,
  completeSupervisionVisitHandler,
  createSupervisionVisitHandler,
  downloadReportPdfHandler,
  finalReportActionHandler,
  getAssignedStudentCountHandler,
  getDashboardSummaryHandler,
  getMentorAttendanceOverviewHandler,
  getNextSupervisionVisitHandler,
  getPendingWeeklyReportsCountHandler,
  getStudentProgressDetailHandler,
  getStudentProgressOverviewHandler,
  getUpcomingSupervisionVisitsHandler,
  getVisitSchedulableStudentsHandler,
  listMentorDefenseScheduleHandler,
  listMentorNotificationsHandler,
  listMentorReportsHandler,
  listSupervisionVisitsHandler,
  markAllMentorNotificationsReadHandler,
  markMentorNotificationReadHandler,
  requestAdditionalProgressInfoHandler,
  reviewMentorReportHandler,
  saveMentorEvaluationHandler,
  submitProgressFeedbackHandler,
  updateSupervisionVisitHandler,
} from './mentor.controller';
import {
  addReportCommentSchema,
  attendanceQuerySchema,
  completeSupervisionVisitSchema,
  conversationIdParamSchema,
  createInfoRequestSchema,
  createProgressFeedbackSchema,
  createSupervisionVisitSchema,
  deleteMessageSchema,
  editMessageSchema,
  finalReportActionSchema,
  forwardMessageSchema,
  messageIdParamSchema,
  notificationIdParamSchema,
  notificationsQuerySchema,
  openConversationSchema,
  progressListQuerySchema,
  reportIdParamSchema,
  reportsListQuerySchema,
  reviewReportSchema,
  saveMentorEvaluationSchema,
  sendMessageSchema,
  studentIdParamSchema,
  typingIndicatorSchema,
  updateSupervisionVisitSchema,
  visitIdParamSchema,
  visitsListQuerySchema,
} from './mentor.validation';

const rawChatAttachmentParser = express.raw({
  type: [
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/gif',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
    'application/zip',
  ],
  limit: '5mb',
});

const mentorRoutes = Router();

// All Mentor endpoints require authenticated INSIDER session with MENTOR role
mentorRoutes.use(
  authenticateSession,
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.MENTOR])
);

// Dashboard (#64)
mentorRoutes.get('/dashboard', getDashboardSummaryHandler);
mentorRoutes.get('/dashboard/assigned-students-count', getAssignedStudentCountHandler);
mentorRoutes.get('/dashboard/pending-reports-count', getPendingWeeklyReportsCountHandler);
mentorRoutes.get('/dashboard/next-visit', getNextSupervisionVisitHandler);
mentorRoutes.get('/visits/upcoming', getUpcomingSupervisionVisitsHandler);

// Progress Monitoring (#74: #75-#80)
mentorRoutes.get(
  '/progress',
  validate({ query: progressListQuerySchema }),
  getStudentProgressOverviewHandler
);
mentorRoutes.get(
  '/progress/:studentId',
  validate({ params: studentIdParamSchema }),
  getStudentProgressDetailHandler
);
mentorRoutes.post(
  '/progress/:studentId/feedback',
  validate({ params: studentIdParamSchema, body: createProgressFeedbackSchema }),
  submitProgressFeedbackHandler
);
mentorRoutes.post(
  '/progress/:studentId/info-request',
  validate({ params: studentIdParamSchema, body: createInfoRequestSchema }),
  requestAdditionalProgressInfoHandler
);

// Supervision Visit Management (FR-7: FR-7.1 - FR-7.10)
mentorRoutes.get(
  '/visits',
  validate({ query: visitsListQuerySchema }),
  listSupervisionVisitsHandler
);
mentorRoutes.get('/visits/students', getVisitSchedulableStudentsHandler);
mentorRoutes.post(
  '/visits',
  validate({ body: createSupervisionVisitSchema }),
  createSupervisionVisitHandler
);
mentorRoutes.patch(
  '/visits/:visitId',
  validate({ params: visitIdParamSchema, body: updateSupervisionVisitSchema }),
  updateSupervisionVisitHandler
);
mentorRoutes.patch(
  '/visits/:visitId/complete',
  validate({ params: visitIdParamSchema, body: completeSupervisionVisitSchema }),
  completeSupervisionVisitHandler
);

// Direct Messaging (FR-8, FR-6.4: Telegram-style chat)
mentorRoutes.get('/messages/stream', chatEventsStreamHandler);
mentorRoutes.get('/messages/contacts', listChatContactsHandler);
mentorRoutes.post('/messages/presence', heartbeatPresenceHandler);
mentorRoutes.post(
  '/messages/conversations',
  validate({ body: openConversationSchema }),
  openConversationHandler
);
mentorRoutes.get(
  '/messages/conversations/:conversationId/messages',
  validate({ params: conversationIdParamSchema }),
  getConversationMessagesHandler
);
mentorRoutes.post(
  '/messages/conversations/:conversationId/messages',
  validate({ params: conversationIdParamSchema, body: sendMessageSchema }),
  sendMessageHandler
);
mentorRoutes.post(
  '/messages/conversations/:conversationId/typing',
  validate({ params: conversationIdParamSchema, body: typingIndicatorSchema }),
  typingIndicatorHandler
);
mentorRoutes.patch(
  '/messages/:messageId',
  validate({ params: messageIdParamSchema, body: editMessageSchema }),
  editMessageHandler
);
mentorRoutes.post(
  '/messages/:messageId/delete',
  validate({ params: messageIdParamSchema, body: deleteMessageSchema }),
  deleteMessageHandler
);
mentorRoutes.post(
  '/messages/:messageId/forward',
  validate({ params: messageIdParamSchema, body: forwardMessageSchema }),
  forwardMessageHandler
);
mentorRoutes.post(
  '/messages/upload',
  rawChatAttachmentParser,
  uploadChatAttachmentHandler
);
mentorRoutes.get('/messages/attachments/:fileName', downloadChatAttachmentHandler);

// Attendance Monitoring (FR-5: FR-5.1 - FR-5.5)
mentorRoutes.get(
  '/attendance',
  validate({ query: attendanceQuerySchema }),
  getMentorAttendanceOverviewHandler
);

// Report Management (FR-4: FR-4.1 - FR-4.8)
mentorRoutes.get(
  '/reports',
  validate({ query: reportsListQuerySchema }),
  listMentorReportsHandler
);
mentorRoutes.post(
  '/reports/:reportId/comments',
  validate({ params: reportIdParamSchema, body: addReportCommentSchema }),
  addReportCommentHandler
);
mentorRoutes.patch(
  '/reports/:reportId/review',
  validate({ params: reportIdParamSchema, body: reviewReportSchema }),
  reviewMentorReportHandler
);
mentorRoutes.patch(
  '/reports/:reportId/final-action',
  validate({ params: reportIdParamSchema, body: finalReportActionSchema }),
  finalReportActionHandler
);
mentorRoutes.get(
  '/reports/:reportId/pdf',
  validate({ params: reportIdParamSchema }),
  downloadReportPdfHandler
);

// Notifications
mentorRoutes.get(
  '/notifications',
  validate({ query: notificationsQuerySchema }),
  listMentorNotificationsHandler
);
mentorRoutes.patch(
  '/notifications/read-all',
  markAllMentorNotificationsReadHandler
);
mentorRoutes.patch(
  '/notifications/:notificationId/read',
  validate({ params: notificationIdParamSchema }),
  markMentorNotificationReadHandler
);

// Defense Committee Schedule
mentorRoutes.get('/defense-schedule', listMentorDefenseScheduleHandler);

// Mentor Final Evaluation (0-25, hidden from students)
mentorRoutes.put(
  '/evaluations/:studentId',
  validate({ params: studentIdParamSchema, body: saveMentorEvaluationSchema }),
  saveMentorEvaluationHandler
);

export default mentorRoutes;
