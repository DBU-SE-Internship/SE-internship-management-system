import fs from 'node:fs';
import path from 'node:path';
import { prisma } from '../../config/prisma';
import { AppError } from '../../shared/utils/AppError';
import {
  emitSseEvent,
  getUserLastSeenIso,
  isUserOnline,
  markUserOnline,
} from './mentor-chat.realtime';
import type {
  ChatContactConversationDTO,
  ChatUploadedAttachmentDTO,
  DirectMessageDTO,
} from './mentor.types';

const CHAT_UPLOAD_DIR = path.resolve(process.cwd(), 'uploads', 'mentor-chat');

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'application/zip',
]);

function ensureUploadDir(): void {
  if (!fs.existsSync(CHAT_UPLOAD_DIR)) {
    fs.mkdirSync(CHAT_UPLOAD_DIR, { recursive: true });
  }
}

const MESSAGE_SELECT = {
  id: true,
  conversationId: true,
  senderId: true,
  content: true,
  isRead: true,
  readAt: true,
  editedAt: true,
  deletedForAllAt: true,
  deletedForUserIds: true,
  replyToId: true,
  forwardedFromId: true,
  attachmentName: true,
  attachmentUrl: true,
  attachmentType: true,
  attachmentSize: true,
  createdAt: true,
  sender: { select: { name: true, role: true } },
  replyTo: {
    select: {
      id: true,
      content: true,
      deletedForAllAt: true,
      attachmentName: true,
      sender: { select: { name: true } },
    },
  },
} as const;

type RawMessage = {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  isRead: boolean;
  readAt: Date | null;
  editedAt: Date | null;
  deletedForAllAt: Date | null;
  deletedForUserIds: string[];
  replyToId: string | null;
  forwardedFromId: string | null;
  attachmentName: string | null;
  attachmentUrl: string | null;
  attachmentType: string | null;
  attachmentSize: number | null;
  createdAt: Date;
  sender: { name: string; role: string };
  replyTo: {
    id: string;
    content: string;
    deletedForAllAt: Date | null;
    attachmentName: string | null;
    sender: { name: string };
  } | null;
};

function mapMessage(m: RawMessage): DirectMessageDTO {
  const isDeletedForAll = m.deletedForAllAt !== null;
  return {
    id: m.id,
    conversationId: m.conversationId,
    senderId: m.senderId,
    senderName: m.sender.name,
    content: isDeletedForAll ? '' : m.content,
    isRead: m.isRead,
    readAt: m.readAt?.toISOString() ?? null,
    editedAt: m.editedAt?.toISOString() ?? null,
    deletedForAllAt: m.deletedForAllAt?.toISOString() ?? null,
    replyToId: m.replyToId,
    replyToPreview: m.replyTo
      ? {
          id: m.replyTo.id,
          senderName: m.replyTo.sender.name,
          content: m.replyTo.deletedForAllAt
            ? 'This message was deleted'
            : m.replyTo.content || m.replyTo.attachmentName || 'Attachment',
        }
      : null,
    forwardedFromId: m.forwardedFromId,
    attachmentName: isDeletedForAll ? null : m.attachmentName,
    attachmentUrl: isDeletedForAll ? null : m.attachmentUrl,
    attachmentType: isDeletedForAll ? null : m.attachmentType,
    attachmentSize: isDeletedForAll ? null : m.attachmentSize,
    createdAt: m.createdAt.toISOString(),
  };
}

async function assertMentorCanChatWithUser(
  mentorId: string,
  targetUserId: string
): Promise<{
  id: string;
  name: string;
  role: 'SUPERVISOR' | 'STUDENT';
  companyName: string;
  studentName: string;
  placementId: string;
}> {
  const placements = await prisma.placement.findMany({
    where: { mentorId },
    include: {
      student: { select: { id: true, name: true } },
      supervisor: { select: { id: true, name: true } },
      company: { select: { name: true } },
    },
  });

  for (const p of placements) {
    if (p.supervisor?.id === targetUserId) {
      return {
        id: p.supervisor.id,
        name: p.supervisor.name,
        role: 'SUPERVISOR',
        companyName: p.company.name,
        studentName: p.student.name,
        placementId: p.id,
      };
    }
    if (p.student.id === targetUserId) {
      return {
        id: p.student.id,
        name: p.student.name,
        role: 'STUDENT',
        companyName: p.company.name,
        studentName: p.student.name,
        placementId: p.id,
      };
    }
  }

  throw new AppError(
    'You can only message assigned students or their Company Supervisors.',
    403,
    'FORBIDDEN'
  );
}

/**
 * FR-8.1, FR-8.2, FR-6.4: Lists all supervisors & assigned students as Telegram-style contacts + conversations.
 */
export async function listMentorChatContacts(
  mentorId: string
): Promise<ChatContactConversationDTO[]> {
  markUserOnline(mentorId);

  const [placements, conversations] = await Promise.all([
    prisma.placement.findMany({
      where: { mentorId },
      include: {
        student: { select: { id: true, name: true, identifier: true } },
        supervisor: { select: { id: true, name: true, identifier: true } },
        company: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.conversation.findMany({
      where: {
        OR: [{ participantOneId: mentorId }, { participantTwoId: mentorId }],
      },
      include: {
        messages: {
          where: { NOT: { deletedForUserIds: { has: mentorId } } },
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: {
            content: true,
            createdAt: true,
            deletedForAllAt: true,
            attachmentName: true,
          },
        },
        _count: {
          select: {
            messages: {
              where: {
                senderId: { not: mentorId },
                isRead: false,
                deletedForAllAt: null,
                NOT: { deletedForUserIds: { has: mentorId } },
              },
            },
          },
        },
      },
      orderBy: { lastMessageAt: 'desc' },
    }),
  ]);

  const convByPeer = new Map<
    string,
    (typeof conversations)[number]
  >();
  for (const c of conversations) {
    const peerId =
      c.participantOneId === mentorId ? c.participantTwoId : c.participantOneId;
    if (!convByPeer.has(peerId)) {
      convByPeer.set(peerId, c);
    }
  }

  const contactsMap = new Map<string, ChatContactConversationDTO>();

  for (const p of placements) {
    if (p.supervisor && !contactsMap.has(p.supervisor.id)) {
      const conv = convByPeer.get(p.supervisor.id);
      const lastMsg = conv?.messages[0];
      contactsMap.set(p.supervisor.id, {
        conversationId: conv?.id ?? null,
        peerId: p.supervisor.id,
        peerName: p.supervisor.name,
        peerRole: 'SUPERVISOR',
        companyName: p.company.name,
        studentNames: [p.student.name],
        placementId: conv?.placementId ?? p.id,
        isOnline: isUserOnline(p.supervisor.id),
        lastSeenAt: getUserLastSeenIso(p.supervisor.id),
        lastMessageText: lastMsg
          ? lastMsg.deletedForAllAt
            ? 'This message was deleted'
            : lastMsg.content || lastMsg.attachmentName || 'Attachment'
          : null,
        lastMessageAt: lastMsg?.createdAt.toISOString() ?? null,
        unreadCount: conv?._count.messages ?? 0,
      });
    } else if (p.supervisor && contactsMap.has(p.supervisor.id)) {
      const existing = contactsMap.get(p.supervisor.id)!;
      if (!existing.studentNames.includes(p.student.name)) {
        existing.studentNames.push(p.student.name);
      }
    }

    if (!contactsMap.has(p.student.id)) {
      const conv = convByPeer.get(p.student.id);
      const lastMsg = conv?.messages[0];
      contactsMap.set(p.student.id, {
        conversationId: conv?.id ?? null,
        peerId: p.student.id,
        peerName: p.student.name,
        peerRole: 'STUDENT',
        companyName: p.company.name,
        studentNames: [p.student.name],
        placementId: conv?.placementId ?? p.id,
        isOnline: isUserOnline(p.student.id),
        lastSeenAt: getUserLastSeenIso(p.student.id),
        lastMessageText: lastMsg
          ? lastMsg.deletedForAllAt
            ? 'This message was deleted'
            : lastMsg.content || lastMsg.attachmentName || 'Attachment'
          : null,
        lastMessageAt: lastMsg?.createdAt.toISOString() ?? null,
        unreadCount: conv?._count.messages ?? 0,
      });
    }
  }

  return Array.from(contactsMap.values()).sort((a, b) => {
    if (a.lastMessageAt && b.lastMessageAt) {
      return (
        new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()
      );
    }
    if (a.lastMessageAt) return -1;
    if (b.lastMessageAt) return 1;
    if (a.peerRole !== b.peerRole) {
      return a.peerRole === 'SUPERVISOR' ? -1 : 1;
    }
    return a.peerName.localeCompare(b.peerName);
  });
}

export async function openOrCreateConversation(
  mentorId: string,
  peerId: string,
  placementId?: string
): Promise<{
  conversationId: string;
  peerId: string;
  messages: DirectMessageDTO[];
}> {
  markUserOnline(mentorId);
  const peer = await assertMentorCanChatWithUser(mentorId, peerId);

  const [participantOneId, participantTwoId] = [mentorId, peerId].sort();
  const resolvedPlacementId = placementId ?? peer.placementId;

  let conversation = await prisma.conversation.findFirst({
    where: {
      participantOneId,
      participantTwoId,
    },
    orderBy: { updatedAt: 'desc' },
  });

  if (!conversation) {
    conversation = await prisma.conversation.create({
      data: {
        participantOneId,
        participantTwoId,
        placementId: resolvedPlacementId,
      },
    });
  }

  const messages = await getConversationMessages(mentorId, conversation.id);
  return {
    conversationId: conversation.id,
    peerId,
    messages,
  };
}

export async function getConversationMessages(
  mentorId: string,
  conversationId: string
): Promise<DirectMessageDTO[]> {
  markUserOnline(mentorId);

  const conv = await prisma.conversation.findFirst({
    where: {
      id: conversationId,
      OR: [{ participantOneId: mentorId }, { participantTwoId: mentorId }],
    },
  });

  if (!conv) {
    throw new AppError('Conversation not found.', 404, 'NOT_FOUND');
  }

  const peerId =
    conv.participantOneId === mentorId ? conv.participantTwoId : conv.participantOneId;

  const updatedUnread = await prisma.directMessage.updateMany({
    where: {
      conversationId,
      senderId: { not: mentorId },
      isRead: false,
    },
    data: { isRead: true, readAt: new Date() },
  });

  if (updatedUnread.count > 0) {
    emitSseEvent(peerId, 'read', { conversationId, readByUserId: mentorId });
  }

  const rows = await prisma.directMessage.findMany({
    where: {
      conversationId,
      NOT: { deletedForUserIds: { has: mentorId } },
    },
    select: MESSAGE_SELECT,
    orderBy: { createdAt: 'asc' },
  });

  return rows.map((r) => mapMessage(r as unknown as RawMessage));
}

export async function sendDirectMessage(
  mentorId: string,
  conversationId: string,
  input: {
    content?: string;
    replyToId?: string;
    attachment?: ChatUploadedAttachmentDTO;
  }
): Promise<DirectMessageDTO> {
  markUserOnline(mentorId);

  const conv = await prisma.conversation.findFirst({
    where: {
      id: conversationId,
      OR: [{ participantOneId: mentorId }, { participantTwoId: mentorId }],
    },
  });
  if (!conv) {
    throw new AppError('Conversation not found.', 404, 'NOT_FOUND');
  }

  const trimmed = (input.content ?? '').trim();
  if (!trimmed && !input.attachment) {
    throw new AppError(
      'Message text or attachment is required.',
      400,
      'VALIDATION_ERROR'
    );
  }

  const created = await prisma.directMessage.create({
    data: {
      conversationId,
      senderId: mentorId,
      content: trimmed,
      replyToId: input.replyToId ?? null,
      attachmentName: input.attachment?.attachmentName ?? null,
      attachmentUrl: input.attachment?.attachmentUrl ?? null,
      attachmentType: input.attachment?.attachmentType ?? null,
      attachmentSize: input.attachment?.attachmentSize ?? null,
    },
    select: MESSAGE_SELECT,
  });

  await prisma.conversation.update({
    where: { id: conversationId },
    data: { lastMessageAt: created.createdAt },
  });

  const dto = mapMessage(created as unknown as RawMessage);
  const peerId =
    conv.participantOneId === mentorId ? conv.participantTwoId : conv.participantOneId;

  emitSseEvent(mentorId, 'message:new', dto);
  emitSseEvent(peerId, 'message:new', dto);

  return dto;
}

export async function editDirectMessage(
  mentorId: string,
  messageId: string,
  content: string
): Promise<DirectMessageDTO> {
  const existing = await prisma.directMessage.findFirst({
    where: { id: messageId, senderId: mentorId },
    include: { conversation: true },
  });

  if (!existing) {
    throw new AppError('Message not found or unauthorized.', 404, 'NOT_FOUND');
  }
  if (existing.deletedForAllAt) {
    throw new AppError('Deleted messages cannot be edited.', 400, 'INVALID_STATE');
  }

  const updated = await prisma.directMessage.update({
    where: { id: messageId },
    data: {
      content: content.trim(),
      editedAt: new Date(),
    },
    select: MESSAGE_SELECT,
  });

  const dto = mapMessage(updated as unknown as RawMessage);
  const peerId =
    existing.conversation.participantOneId === mentorId
      ? existing.conversation.participantTwoId
      : existing.conversation.participantOneId;

  emitSseEvent(mentorId, 'message:updated', dto);
  emitSseEvent(peerId, 'message:updated', dto);

  return dto;
}

export async function deleteDirectMessage(
  mentorId: string,
  messageId: string,
  mode: 'FOR_ME' | 'FOR_BOTH'
): Promise<{ id: string; conversationId: string; mode: 'FOR_ME' | 'FOR_BOTH' }> {
  const existing = await prisma.directMessage.findFirst({
    where: {
      id: messageId,
      conversation: {
        OR: [{ participantOneId: mentorId }, { participantTwoId: mentorId }],
      },
    },
    include: { conversation: true },
  });

  if (!existing) {
    throw new AppError('Message not found.', 404, 'NOT_FOUND');
  }

  if (mode === 'FOR_BOTH') {
    if (existing.senderId !== mentorId) {
      throw new AppError(
        'Only the sender can delete a message for everyone.',
        403,
        'FORBIDDEN'
      );
    }

    await prisma.directMessage.update({
      where: { id: messageId },
      data: {
        deletedForAllAt: new Date(),
        content: '',
        attachmentName: null,
        attachmentUrl: null,
        attachmentType: null,
        attachmentSize: null,
      },
    });

    const peerId =
      existing.conversation.participantOneId === mentorId
        ? existing.conversation.participantTwoId
        : existing.conversation.participantOneId;

    const payload = { id: messageId, conversationId: existing.conversationId, mode };
    emitSseEvent(mentorId, 'message:deleted', payload);
    emitSseEvent(peerId, 'message:deleted', payload);
    return payload;
  }

  const updatedDeletedIds = existing.deletedForUserIds.includes(mentorId)
    ? existing.deletedForUserIds
    : [...existing.deletedForUserIds, mentorId];

  await prisma.directMessage.update({
    where: { id: messageId },
    data: { deletedForUserIds: updatedDeletedIds },
  });

  const payload = { id: messageId, conversationId: existing.conversationId, mode };
  emitSseEvent(mentorId, 'message:deleted', payload);
  return payload;
}

export async function forwardDirectMessage(
  mentorId: string,
  sourceMessageId: string,
  targetPeerId: string
): Promise<DirectMessageDTO> {
  const source = await prisma.directMessage.findFirst({
    where: {
      id: sourceMessageId,
      deletedForAllAt: null,
      conversation: {
        OR: [{ participantOneId: mentorId }, { participantTwoId: mentorId }],
      },
    },
  });

  if (!source) {
    throw new AppError('Source message not found.', 404, 'NOT_FOUND');
  }

  const target = await openOrCreateConversation(mentorId, targetPeerId);

  const created = await prisma.directMessage.create({
    data: {
      conversationId: target.conversationId,
      senderId: mentorId,
      content: source.content,
      forwardedFromId: source.id,
      attachmentName: source.attachmentName,
      attachmentUrl: source.attachmentUrl,
      attachmentType: source.attachmentType,
      attachmentSize: source.attachmentSize,
    },
    select: MESSAGE_SELECT,
  });

  await prisma.conversation.update({
    where: { id: target.conversationId },
    data: { lastMessageAt: created.createdAt },
  });

  const dto = mapMessage(created as unknown as RawMessage);
  emitSseEvent(mentorId, 'message:new', dto);
  emitSseEvent(targetPeerId, 'message:new', dto);

  return dto;
}

export async function notifyTypingIndicator(
  mentorId: string,
  conversationId: string,
  isTyping: boolean
): Promise<void> {
  markUserOnline(mentorId);
  const conv = await prisma.conversation.findFirst({
    where: {
      id: conversationId,
      OR: [{ participantOneId: mentorId }, { participantTwoId: mentorId }],
    },
  });
  if (!conv) return;

  const peerId =
    conv.participantOneId === mentorId ? conv.participantTwoId : conv.participantOneId;

  emitSseEvent(peerId, 'typing', {
    conversationId,
    userId: mentorId,
    isTyping,
  });
}

const ALLOWED_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.pdf',
  '.doc',
  '.docx',
]);

export function saveChatAttachment(
  originalName: string,
  mimeType: string,
  buffer: Buffer
): ChatUploadedAttachmentDTO {
  const ext = path.extname(originalName || '').toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mimeType) || !ALLOWED_EXTENSIONS.has(ext)) {
    throw new AppError(
      'Unsupported file type. Allowed: PDF, Word (DOC/DOCX), PNG, JPG/JPEG.',
      400,
      'VALIDATION_ERROR'
    );
  }
  if (!buffer || buffer.length === 0) {
    throw new AppError('Uploaded file is empty.', 400, 'VALIDATION_ERROR');
  }

  ensureUploadDir();
  const safeBase = path
    .basename(originalName || 'attachment')
    .replace(/[^a-zA-Z0-9._-]/g, '_');
  const storedName = `${Date.now()}-${safeBase}`;
  fs.writeFileSync(path.join(CHAT_UPLOAD_DIR, storedName), buffer);

  return {
    attachmentName: safeBase,
    attachmentUrl: `/api/mentor/messages/attachments/${storedName}`,
    attachmentType: mimeType,
    attachmentSize: buffer.length,
  };
}

export function resolveChatAttachmentPath(storedName: string): string {
  const safe = path.basename(storedName);
  const fullPath = path.join(CHAT_UPLOAD_DIR, safe);
  if (!fs.existsSync(fullPath)) {
    throw new AppError('Attachment not found.', 404, 'NOT_FOUND');
  }
  return fullPath;
}
