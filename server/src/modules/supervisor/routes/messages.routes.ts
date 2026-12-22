import express, { Router } from 'express';
import { validate } from '../../../shared/middleware/validate';
import {
  deleteSupervisorMessageHandler,
  editSupervisorMessageHandler,
  forwardSupervisorMessageHandler,
  heartbeatSupervisorPresenceHandler,
  listSupervisorChatContactsHandler,
  listSupervisorConversationMessagesHandler,
  openSupervisorConversationHandler,
  sendSupervisorMessageHandler,
  sendSupervisorTypingHandler,
  streamSupervisorChatEventsHandler,
  uploadSupervisorChatAttachmentHandler,
} from '../controllers/messages.controller';
import {
  conversationIdParamsSchema,
  deleteMessageSchema,
  editMessageSchema,
  forwardMessageSchema,
  listMessagesQuerySchema,
  messageIdParamsSchema,
  openConversationSchema,
  sendMessageSchema,
  typingIndicatorSchema,
} from '../validations/messages.validation';

const messagesRoutes = Router();

messagesRoutes.get('/stream', streamSupervisorChatEventsHandler);
messagesRoutes.get('/contacts', listSupervisorChatContactsHandler);
messagesRoutes.post('/presence', heartbeatSupervisorPresenceHandler);

messagesRoutes.post(
  '/conversations',
  validate({ body: openConversationSchema }),
  openSupervisorConversationHandler
);

messagesRoutes.get(
  '/conversations/:conversationId/messages',
  validate({
    params: conversationIdParamsSchema,
    query: listMessagesQuerySchema,
  }),
  listSupervisorConversationMessagesHandler
);

messagesRoutes.post(
  '/conversations/:conversationId/messages',
  validate({ params: conversationIdParamsSchema, body: sendMessageSchema }),
  sendSupervisorMessageHandler
);

messagesRoutes.post(
  '/conversations/:conversationId/typing',
  validate({ params: conversationIdParamsSchema, body: typingIndicatorSchema }),
  sendSupervisorTypingHandler
);

messagesRoutes.patch(
  '/:messageId',
  validate({ params: messageIdParamsSchema, body: editMessageSchema }),
  editSupervisorMessageHandler
);

messagesRoutes.post(
  '/:messageId/delete',
  validate({ params: messageIdParamsSchema, body: deleteMessageSchema }),
  deleteSupervisorMessageHandler
);

messagesRoutes.post(
  '/:messageId/forward',
  validate({ params: messageIdParamsSchema, body: forwardMessageSchema }),
  forwardSupervisorMessageHandler
);

messagesRoutes.post(
  '/upload',
  express.raw({ type: () => true, limit: '11mb' }),
  uploadSupervisorChatAttachmentHandler
);

export default messagesRoutes;
