import type { NextFunction, Request, Response } from 'express';
import {
  markUserOnline,
  registerSseClient,
} from './mentor-chat.realtime';
import {
  deleteDirectMessage,
  editDirectMessage,
  forwardDirectMessage,
  getConversationMessages,
  listMentorChatContacts,
  notifyTypingIndicator,
  openOrCreateConversation,
  resolveChatAttachmentPath,
  saveChatAttachment,
  sendDirectMessage,
} from './mentor-chat.service';
import type {
  DeleteMessageDTO,
  EditMessageDTO,
  ForwardMessageDTO,
  OpenConversationDTO,
  SendMessageDTO,
  TypingIndicatorDTO,
} from './mentor.validation';

export function chatEventsStreamHandler(req: Request, res: Response): void {
  const mentorId = req.user!.id;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  res.write(`event: connected\ndata: ${JSON.stringify({ userId: mentorId })}\n\n`);

  const cleanup = registerSseClient(mentorId, res);
  req.on('close', cleanup);
}

export async function listChatContactsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const contacts = await listMentorChatContacts(req.user!.id);
    res.status(200).json({ success: true, data: contacts });
  } catch (error) {
    next(error);
  }
}

export async function heartbeatPresenceHandler(
  req: Request,
  res: Response
): Promise<void> {
  markUserOnline(req.user!.id);
  res.status(200).json({ success: true, data: { ok: true } });
}

export async function openConversationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const dto = req.body as OpenConversationDTO;
    const data = await openOrCreateConversation(
      req.user!.id,
      dto.peerId,
      dto.placementId
    );
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getConversationMessagesHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const messages = await getConversationMessages(
      req.user!.id,
      req.params.conversationId as string
    );
    res.status(200).json({ success: true, data: messages });
  } catch (error) {
    next(error);
  }
}

export async function sendMessageHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const dto = req.body as SendMessageDTO;
    const message = await sendDirectMessage(
      req.user!.id,
      req.params.conversationId as string,
      dto
    );
    res.status(201).json({ success: true, data: message });
  } catch (error) {
    next(error);
  }
}

export async function editMessageHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const dto = req.body as EditMessageDTO;
    const updated = await editDirectMessage(
      req.user!.id,
      req.params.messageId as string,
      dto.content
    );
    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
}

export async function deleteMessageHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const dto = req.body as DeleteMessageDTO;
    const result = await deleteDirectMessage(
      req.user!.id,
      req.params.messageId as string,
      dto.mode
    );
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function forwardMessageHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const dto = req.body as ForwardMessageDTO;
    const forwarded = await forwardDirectMessage(
      req.user!.id,
      req.params.messageId as string,
      dto.targetPeerId
    );
    res.status(201).json({ success: true, data: forwarded });
  } catch (error) {
    next(error);
  }
}

export async function typingIndicatorHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const dto = req.body as TypingIndicatorDTO;
    await notifyTypingIndicator(
      req.user!.id,
      req.params.conversationId as string,
      dto.isTyping
    );
    res.status(200).json({ success: true, data: { ok: true } });
  } catch (error) {
    next(error);
  }
}

export function uploadChatAttachmentHandler(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    const fileName = String(req.headers['x-file-name'] ?? 'attachment');
    const mimeType = String(
      req.headers['content-type'] ?? 'application/octet-stream'
    );
    const buffer = req.body as Buffer;
    const uploaded = saveChatAttachment(fileName, mimeType, buffer);
    res.status(201).json({ success: true, data: uploaded });
  } catch (error) {
    next(error);
  }
}

export function downloadChatAttachmentHandler(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    const fullPath = resolveChatAttachmentPath(req.params.fileName as string);
    res.sendFile(fullPath);
  } catch (error) {
    next(error);
  }
}
