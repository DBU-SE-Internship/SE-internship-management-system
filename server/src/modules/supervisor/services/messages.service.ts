import path from 'node:path';
import { AppError } from '../../../shared/utils/AppError';
import {
  emitSseEvent,
  getUserLastSeenIso,
  isUserOnline,
  markUserOnline,
} from '../domain/chat.realtime';
import {
  supervisorMessageRepository,
  type ConversationRecord,
  type ISupervisorMessageRepository,
} from '../repositories/message.repository';
import type {
  ChatContactDTO,
  ChatUploadedAttachmentDTO,
  DeleteMessageInput,
  DirectMessageDTO,
  EditMessageInput,
  ForwardMessageInput,
  ListMessagesQueryInput,
  OpenConversationInput,
  OpenConversationResultDTO,
  SendMessageInput,
} from '../types/messages.types';
import {
  ALLOWED_FILE_DESCRIPTION,
  ALLOWED_FILE_EXTENSIONS_SET,
  ALLOWED_FILE_MIME_TYPES_SET,
} from '../../../shared/constants/fileTypes';
import { CHAT_MAX_ATTACHMENT_BYTES } from '../validations/messages.validation';

function assertConversationParticipant(
  conversation: ConversationRecord,
  userId: string
): string {
  if (conversation.participantOneId === userId) {
    return conversation.participantTwoId;
  }
  if (conversation.participantTwoId === userId) {
    return conversation.participantOneId;
  }
  throw new AppError(
    'You are not a participant in this conversation.',
    403,
    'FORBIDDEN'
  );
}

function sanitizeChatFileName(rawName: string): string {
  const base = path.basename(rawName.trim()) || 'attachment';
  return base.replace(/[^a-zA-Z0-9._-]/g, '_');
}

export class SupervisorMessagesService {
  constructor(
    private readonly messageRepo: ISupervisorMessageRepository = supervisorMessageRepository
  ) {}

  async listContacts(supervisorId: string): Promise<ChatContactDTO[]> {
    markUserOnline(supervisorId);

    const [advisorGroups, summaries] = await Promise.all([
      this.messageRepo.findAssignedAdvisorGroups(supervisorId),
      this.messageRepo.findConversationSummaries(supervisorId),
    ]);

    const summaryByPeerId = new Map(
      summaries.map((summary) => [summary.peerId, summary])
    );

    const contacts: ChatContactDTO[] = advisorGroups.map((group) => {
      const summary = summaryByPeerId.get(group.advisorId);
      return {
        advisorId: group.advisorId,
        advisorName: group.advisorName,
        advisorEmail: group.advisorEmail,
        advisorPhoneNumber: group.advisorPhoneNumber,
        students: group.students,
        conversationId: summary?.id ?? null,
        lastMessagePreview: summary?.lastMessagePreview ?? null,
        lastMessageAt: summary?.lastMessageAt
          ? summary.lastMessageAt.toISOString()
          : null,
        unreadCount: summary?.unreadCount ?? 0,
        isOnline: isUserOnline(group.advisorId),
        lastSeenAt: getUserLastSeenIso(group.advisorId),
      };
    });

    return contacts.sort((a, b) => {
      if (a.lastMessageAt && b.lastMessageAt) {
        return b.lastMessageAt.localeCompare(a.lastMessageAt);
      }
      if (a.lastMessageAt) return -1;
      if (b.lastMessageAt) return 1;
      return a.advisorName.localeCompare(b.advisorName);
    });
  }

  async openConversation(
    supervisorId: string,
    input: OpenConversationInput
  ): Promise<OpenConversationResultDTO> {
    markUserOnline(supervisorId);

    if (input.peerId === supervisorId) {
      throw new AppError(
        'Cannot open a conversation with yourself.',
        400,
        'VALIDATION_ERROR'
      );
    }

    const assigned = await this.messageRepo.isAdvisorAssigned(
      supervisorId,
      input.peerId
    );
    if (!assigned) {
      throw new AppError(
        'You can only message academic advisors assigned to your students.',
        403,
        'FORBIDDEN'
      );
    }

    const conversation = await this.messageRepo.findOrCreateConversation(
      supervisorId,
      input.peerId,
      input.placementId
    );

    const peer =
      conversation.participantOneId === supervisorId
        ? conversation.participantTwo
        : conversation.participantOne;

    return {
      conversationId: conversation.id,
      peerId: peer.id,
      peerName: peer.name,
      peerEmail: peer.email,
      placementId: conversation.placementId,
      lastMessageAt: conversation.lastMessageAt
        ? conversation.lastMessageAt.toISOString()
        : null,
    };
  }

  async getMessages(
    supervisorId: string,
    conversationId: string,
    query: ListMessagesQueryInput
  ): Promise<DirectMessageDTO[]> {
    markUserOnline(supervisorId);

    const conversation =
      await this.messageRepo.findConversationById(conversationId);
    if (!conversation) {
      throw new AppError('Conversation not found.', 404, 'NOT_FOUND');
    }

    assertConversationParticipant(conversation, supervisorId);

    const messages = await this.messageRepo.findMessagesInConversation(
      conversationId,
      supervisorId,
      query.limit,
      query.before
    );

    const { messageIds, senderIds } =
      await this.messageRepo.markUnreadMessagesAsRead(
        conversationId,
        supervisorId
      );

    if (messageIds.length > 0) {
      for (const senderId of senderIds) {
        emitSseEvent(senderId, 'read', {
          conversationId,
          readerId: supervisorId,
          messageIds,
        });
      }
    }

    return messages;
  }

  async sendMessage(
    supervisorId: string,
    conversationId: string,
    input: SendMessageInput
  ): Promise<DirectMessageDTO> {
    markUserOnline(supervisorId);

    const conversation =
      await this.messageRepo.findConversationById(conversationId);
    if (!conversation) {
      throw new AppError('Conversation not found.', 404, 'NOT_FOUND');
    }

    const recipientId = assertConversationParticipant(conversation, supervisorId);

    if (input.replyToId) {
      const targetReply = await this.messageRepo.findMessageById(
        input.replyToId
      );
      if (
        !targetReply ||
        targetReply.conversation.id !== conversation.id
      ) {
        throw new AppError(
          'Replied-to message not found in this conversation.',
          404,
          'NOT_FOUND'
        );
      }
    }

    const created = await this.messageRepo.createMessage({
      conversationId: conversation.id,
      senderId: supervisorId,
      content: input.content,
      replyToId: input.replyToId,
      attachmentName: input.attachmentName,
      attachmentUrl: input.attachmentUrl,
      attachmentType: input.attachmentType,
      attachmentSize: input.attachmentSize,
    });

    emitSseEvent(recipientId, 'message:new', created);
    emitSseEvent(supervisorId, 'message:new', created);

    return created;
  }

  async editMessage(
    supervisorId: string,
    messageId: string,
    input: EditMessageInput
  ): Promise<DirectMessageDTO> {
    markUserOnline(supervisorId);

    const found = await this.messageRepo.findMessageById(messageId);
    if (!found) {
      throw new AppError('Message not found.', 404, 'NOT_FOUND');
    }

    const peerId = assertConversationParticipant(found.conversation, supervisorId);

    if (found.dto.senderId !== supervisorId) {
      throw new AppError(
        'You can only edit your own messages.',
        403,
        'FORBIDDEN'
      );
    }

    if (found.dto.deletedForAllAt) {
      throw new AppError(
        'Deleted messages cannot be edited.',
        409,
        'CONFLICT'
      );
    }

    const updated = await this.messageRepo.updateMessageContent(
      messageId,
      input.content
    );

    emitSseEvent(peerId, 'message:updated', updated);
    emitSseEvent(supervisorId, 'message:updated', updated);

    return updated;
  }

  async deleteMessage(
    supervisorId: string,
    messageId: string,
    input: DeleteMessageInput
  ): Promise<{ messageId: string; scope: 'FOR_ME' | 'FOR_BOTH' }> {
    markUserOnline(supervisorId);

    const found = await this.messageRepo.findMessageById(messageId);
    if (!found) {
      throw new AppError('Message not found.', 404, 'NOT_FOUND');
    }

    const peerId = assertConversationParticipant(found.conversation, supervisorId);

    if (input.scope === 'FOR_BOTH') {
      if (found.dto.senderId !== supervisorId) {
        throw new AppError(
          'Only the sender can delete a message for everyone.',
          403,
          'FORBIDDEN'
        );
      }

      const deleted = await this.messageRepo.deleteMessageForAll(messageId);
      emitSseEvent(peerId, 'message:deleted', {
        conversationId: found.conversation.id,
        messageId,
        scope: 'FOR_BOTH',
        message: deleted,
      });
      emitSseEvent(supervisorId, 'message:deleted', {
        conversationId: found.conversation.id,
        messageId,
        scope: 'FOR_BOTH',
        message: deleted,
      });

      return { messageId, scope: 'FOR_BOTH' };
    }

    const nextIds = Array.from(
      new Set([...found.deletedForUserIds, supervisorId])
    );
    await this.messageRepo.hideMessageForUser(messageId, nextIds);

    return { messageId, scope: 'FOR_ME' };
  }

  async forwardMessage(
    supervisorId: string,
    messageId: string,
    input: ForwardMessageInput
  ): Promise<DirectMessageDTO> {
    markUserOnline(supervisorId);

    const found = await this.messageRepo.findMessageById(messageId);
    if (!found) {
      throw new AppError('Source message not found.', 404, 'NOT_FOUND');
    }

    assertConversationParticipant(found.conversation, supervisorId);

    if (found.dto.deletedForAllAt) {
      throw new AppError(
        'Cannot forward a deleted message.',
        409,
        'CONFLICT'
      );
    }

    const assigned = await this.messageRepo.isAdvisorAssigned(
      supervisorId,
      input.targetPeerId
    );
    if (!assigned) {
      throw new AppError(
        'You can only forward messages to academic advisors assigned to your students.',
        403,
        'FORBIDDEN'
      );
    }

    const targetConversation = await this.messageRepo.findOrCreateConversation(
      supervisorId,
      input.targetPeerId
    );

    const created = await this.messageRepo.createMessage({
      conversationId: targetConversation.id,
      senderId: supervisorId,
      content: found.dto.content,
      forwardedFromId: found.dto.id,
      attachmentName: found.dto.attachmentName ?? undefined,
      attachmentUrl: found.dto.attachmentUrl ?? undefined,
      attachmentType: found.dto.attachmentType ?? undefined,
      attachmentSize: found.dto.attachmentSize ?? undefined,
    });

    emitSseEvent(input.targetPeerId, 'message:new', created);
    emitSseEvent(supervisorId, 'message:new', created);

    return created;
  }

  async sendTypingIndicator(
    supervisorId: string,
    conversationId: string,
    isTyping: boolean
  ): Promise<void> {
    markUserOnline(supervisorId);

    const conversation =
      await this.messageRepo.findConversationById(conversationId);
    if (!conversation) {
      throw new AppError('Conversation not found.', 404, 'NOT_FOUND');
    }

    const peerId = assertConversationParticipant(conversation, supervisorId);

    emitSseEvent(peerId, 'typing', {
      conversationId,
      userId: supervisorId,
      isTyping,
    });
  }

  recordPresence(supervisorId: string): { online: true; lastSeenAt: string } {
    markUserOnline(supervisorId);
    return {
      online: true,
      lastSeenAt: getUserLastSeenIso(supervisorId) ?? new Date().toISOString(),
    };
  }

  async saveAttachmentUpload(
    supervisorId: string,
    rawFileName: string,
    rawMimeType: string,
    content: Buffer
  ): Promise<ChatUploadedAttachmentDTO> {
    markUserOnline(supervisorId);

    const normalizedMime =
      rawMimeType.split(';')[0].trim().toLowerCase() ||
      'application/octet-stream';
    const ext = path.extname(rawFileName || '').toLowerCase();
    const isAllowedMime =
      normalizedMime === 'application/octet-stream' ||
      ALLOWED_FILE_MIME_TYPES_SET.has(normalizedMime);
    if (!isAllowedMime || !ALLOWED_FILE_EXTENSIONS_SET.has(ext)) {
      throw new AppError(
        `Unsupported attachment file type. Allowed formats: ${ALLOWED_FILE_DESCRIPTION}.`,
        422,
        'VALIDATION_ERROR'
      );
    }

    if (content.byteLength === 0) {
      throw new AppError(
        'Uploaded attachment cannot be empty.',
        422,
        'VALIDATION_ERROR'
      );
    }

    if (content.byteLength > CHAT_MAX_ATTACHMENT_BYTES) {
      throw new AppError(
        'Chat attachments cannot exceed 10 MB.',
        422,
        'VALIDATION_ERROR'
      );
    }

    const safeOriginalName = sanitizeChatFileName(rawFileName);
    const storedName = `${Date.now()}-${safeOriginalName}`;

    await this.messageRepo.saveChatAttachment(storedName, content);

    return {
      attachmentName: safeOriginalName,
      attachmentUrl: `/api/supervisor/messages/attachments/${storedName}`,
      attachmentType: normalizedMime,
      attachmentSize: content.byteLength,
    };
  }

  async getAttachmentForDownload(
    userId: string,
    fileName: string
  ): Promise<{
    fileName: string;
    mimeType: string;
    content: Buffer;
  }> {
    const access = await this.messageRepo.findAttachmentAccess(fileName);
    if (!access) {
      throw new AppError('Chat attachment not found.', 404, 'NOT_FOUND');
    }

    if (
      access.participantOneId !== userId &&
      access.participantTwoId !== userId
    ) {
      throw new AppError(
        'You are not authorized to download this chat attachment.',
        403,
        'FORBIDDEN'
      );
    }

    const content = await this.messageRepo.readChatAttachmentFile(fileName);
    if (!content) {
      throw new AppError(
        'Chat attachment file could not be located on disk.',
        404,
        'NOT_FOUND'
      );
    }

    return {
      fileName: access.attachmentName ?? fileName,
      mimeType: access.attachmentType ?? 'application/octet-stream',
      content,
    };
  }
}

export const supervisorMessagesService = new SupervisorMessagesService();
