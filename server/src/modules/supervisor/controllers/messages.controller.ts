import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import { AppError } from '../../../shared/utils/AppError';
import { registerSseClient } from '../domain/chat.realtime';
import { supervisorMessagesService } from '../services/messages.service';
import {
  chatAttachmentParamsSchema,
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

function getAuthenticatedUserId(req: Request): string {
  if (!req.user?.id) {
    throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
  }
  return req.user.id;
}

export function streamSupervisorChatEventsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    const supervisorId = getAuthenticatedUserId(req);

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    res.write(
      `event: connected\ndata: ${JSON.stringify({ userId: supervisorId })}\n\n`
    );

    const cleanup = registerSseClient(supervisorId, res);
    req.on('close', () => {
      cleanup();
    });
  } catch (error) {
    next(error);
  }
}

export async function listSupervisorChatContactsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const contacts = await supervisorMessagesService.listContacts(supervisorId);

    ApiResponse.success(res, contacts, 'Advisor contacts retrieved successfully');
  } catch (error) {
    next(error);
  }
}

export function heartbeatSupervisorPresenceHandler(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const presence = supervisorMessagesService.recordPresence(supervisorId);

    ApiResponse.success(res, presence, 'Presence recorded');
  } catch (error) {
    next(error);
  }
}

export async function openSupervisorConversationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const body = openConversationSchema.parse(req.body);
    const result = await supervisorMessagesService.openConversation(
      supervisorId,
      body
    );

    ApiResponse.success(res, result, 'Conversation ready');
  } catch (error) {
    next(error);
  }
}

export async function listSupervisorConversationMessagesHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { conversationId } = conversationIdParamsSchema.parse(req.params);
    const query = listMessagesQuerySchema.parse(req.query);
    const messages = await supervisorMessagesService.getMessages(
      supervisorId,
      conversationId,
      query
    );

    ApiResponse.success(res, messages, 'Messages retrieved successfully');
  } catch (error) {
    next(error);
  }
}

export async function sendSupervisorMessageHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { conversationId } = conversationIdParamsSchema.parse(req.params);
    const body = sendMessageSchema.parse(req.body);
    const created = await supervisorMessagesService.sendMessage(
      supervisorId,
      conversationId,
      body
    );

    ApiResponse.success(res, created, 'Message sent successfully', 201);
  } catch (error) {
    next(error);
  }
}

export async function sendSupervisorTypingHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { conversationId } = conversationIdParamsSchema.parse(req.params);
    const { isTyping } = typingIndicatorSchema.parse(req.body);

    await supervisorMessagesService.sendTypingIndicator(
      supervisorId,
      conversationId,
      isTyping
    );

    ApiResponse.success(res, { isTyping }, 'Typing indicator updated');
  } catch (error) {
    next(error);
  }
}

export async function editSupervisorMessageHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { messageId } = messageIdParamsSchema.parse(req.params);
    const body = editMessageSchema.parse(req.body);
    const updated = await supervisorMessagesService.editMessage(
      supervisorId,
      messageId,
      body
    );

    ApiResponse.success(res, updated, 'Message updated successfully');
  } catch (error) {
    next(error);
  }
}

export async function deleteSupervisorMessageHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { messageId } = messageIdParamsSchema.parse(req.params);
    const body = deleteMessageSchema.parse(req.body);
    const result = await supervisorMessagesService.deleteMessage(
      supervisorId,
      messageId,
      body
    );

    ApiResponse.success(res, result, 'Message deleted successfully');
  } catch (error) {
    next(error);
  }
}

export async function forwardSupervisorMessageHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { messageId } = messageIdParamsSchema.parse(req.params);
    const body = forwardMessageSchema.parse(req.body);
    const forwarded = await supervisorMessagesService.forwardMessage(
      supervisorId,
      messageId,
      body
    );

    ApiResponse.success(res, forwarded, 'Message forwarded successfully', 201);
  } catch (error) {
    next(error);
  }
}

export async function uploadSupervisorChatAttachmentHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const rawHeaderName = req.header('x-file-name');
    if (!rawHeaderName) {
      throw new AppError(
        'X-File-Name header is required for attachment upload.',
        422,
        'VALIDATION_ERROR'
      );
    }

    let decodedName = rawHeaderName;
    try {
      decodedName = decodeURIComponent(rawHeaderName);
    } catch {
      decodedName = rawHeaderName;
    }

    const mimeType = req.header('content-type') || 'application/octet-stream';
    const content = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);

    const saved = await supervisorMessagesService.saveAttachmentUpload(
      supervisorId,
      decodedName,
      mimeType,
      content
    );

    ApiResponse.success(res, saved, 'Attachment uploaded successfully', 201);
  } catch (error) {
    next(error);
  }
}

export async function downloadSupervisorChatAttachmentHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = getAuthenticatedUserId(req);
    const { fileName } = chatAttachmentParamsSchema.parse(req.params);
    const attachment = await supervisorMessagesService.getAttachmentForDownload(
      userId,
      fileName
    );

    const safeDownloadName = attachment.fileName.replace(/["\r\n]/g, '_');
    res.setHeader('Content-Type', attachment.mimeType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${safeDownloadName}"`
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.status(200).send(attachment.content);
  } catch (error) {
    next(error);
  }
}
