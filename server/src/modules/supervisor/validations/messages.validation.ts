import { z } from 'zod';

export const CHAT_MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

export const conversationIdParamsSchema = z.object({
  conversationId: z.string().trim().min(1, 'Conversation ID is required'),
});

export const messageIdParamsSchema = z.object({
  messageId: z.string().trim().min(1, 'Message ID is required'),
});

export const chatAttachmentParamsSchema = z.object({
  fileName: z
    .string()
    .trim()
    .min(1, 'Attachment filename is required')
    .regex(/^[a-zA-Z0-9._-]+$/, 'Invalid attachment filename'),
});

export const listMessagesQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  before: z.string().trim().min(1).optional(),
});

export const openConversationSchema = z.object({
  peerId: z.string().trim().min(1, 'Advisor ID is required'),
  placementId: z.string().trim().min(1).optional(),
});

export const sendMessageSchema = z
  .object({
    content: z.string().trim().max(4000).default(''),
    replyToId: z.string().trim().min(1).optional(),
    attachmentName: z.string().trim().min(1).max(255).optional(),
    attachmentUrl: z.string().trim().min(1).max(500).optional(),
    attachmentType: z.string().trim().min(1).max(120).optional(),
    attachmentSize: z
      .number()
      .int()
      .min(1)
      .max(CHAT_MAX_ATTACHMENT_BYTES)
      .optional(),
  })
  .refine((data) => data.content.length > 0 || Boolean(data.attachmentUrl), {
    message: 'Message must contain text or an attachment.',
    path: ['content'],
  });

export const editMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, 'Message content cannot be empty')
    .max(4000),
});

export const deleteMessageSchema = z.object({
  scope: z.enum(['FOR_ME', 'FOR_BOTH']),
});

export const forwardMessageSchema = z.object({
  targetPeerId: z.string().trim().min(1, 'Target advisor ID is required'),
});

export const typingIndicatorSchema = z.object({
  isTyping: z.boolean(),
});
