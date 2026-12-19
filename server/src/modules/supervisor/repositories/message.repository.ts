import fs from 'node:fs/promises';
import path from 'node:path';
import type { Prisma } from '@prisma/client';
import { prisma } from '../../../config/prisma';
import { sortConversationParticipants } from '../domain/chat.realtime';
import type {
  ChatContactStudentDTO,
  DirectMessageDTO,
} from '../types/messages.types';
import {
  formatMentorDisplayName,
  formatStudentDisplayName,
} from './placement.mapper';

function resolveServerRoot(): string {
  const cwdBase = path.basename(process.cwd());
  return cwdBase === 'server'
    ? process.cwd()
    : path.resolve(process.cwd(), 'server');
}

const SUPERVISOR_CHAT_UPLOAD_DIR = path.join(
  resolveServerRoot(),
  'uploads',
  'supervisor-chat'
);

const MENTOR_CHAT_UPLOAD_DIR = path.join(
  resolveServerRoot(),
  'uploads',
  'mentor-chat'
);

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
  sender: {
    select: {
      name: true,
      role: true,
    },
  },
  replyTo: {
    select: {
      id: true,
      content: true,
      deletedForAllAt: true,
      attachmentName: true,
      sender: {
        select: {
          name: true,
        },
      },
    },
  },
} satisfies Prisma.DirectMessageSelect;

type RawDirectMessage = Prisma.DirectMessageGetPayload<{
  select: typeof MESSAGE_SELECT;
}>;

export interface AdvisorAssignmentGroup {
  advisorId: string;
  advisorName: string;
  advisorEmail: string;
  advisorPhoneNumber: string | null;
  students: ChatContactStudentDTO[];
}

export interface ConversationRecord {
  id: string;
  participantOneId: string;
  participantTwoId: string;
  placementId: string | null;
  lastMessageAt: Date | null;
  participantOne: { id: string; name: string; email: string };
  participantTwo: { id: string; name: string; email: string };
}

export interface ConversationWithSummary {
  id: string;
  peerId: string;
  lastMessageAt: Date | null;
  lastMessagePreview: string | null;
  unreadCount: number;
}

export function mapDirectMessage(raw: RawDirectMessage): DirectMessageDTO {
  const isDeletedForAll = raw.deletedForAllAt !== null;

  return {
    id: raw.id,
    conversationId: raw.conversationId,
    senderId: raw.senderId,
    senderName: raw.sender.name,
    senderRole: raw.sender.role,
    content: isDeletedForAll ? 'This message was deleted' : raw.content,
    isRead: raw.isRead,
    readAt: raw.readAt ? raw.readAt.toISOString() : null,
    editedAt: raw.editedAt ? raw.editedAt.toISOString() : null,
    deletedForAllAt: raw.deletedForAllAt
      ? raw.deletedForAllAt.toISOString()
      : null,
    forwardedFromId: raw.forwardedFromId,
    replyToId: raw.replyToId,
    replyTo: raw.replyTo
      ? {
          id: raw.replyTo.id,
          senderName: raw.replyTo.sender.name,
          content: raw.replyTo.deletedForAllAt
            ? 'This message was deleted'
            : raw.replyTo.content,
          attachmentName: raw.replyTo.deletedForAllAt
            ? null
            : raw.replyTo.attachmentName,
          isDeletedForAll: raw.replyTo.deletedForAllAt !== null,
        }
      : null,
    attachmentName: isDeletedForAll ? null : raw.attachmentName,
    attachmentUrl: isDeletedForAll ? null : raw.attachmentUrl,
    attachmentType: isDeletedForAll ? null : raw.attachmentType,
    attachmentSize: isDeletedForAll ? null : raw.attachmentSize,
    createdAt: raw.createdAt.toISOString(),
  };
}

export interface ISupervisorMessageRepository {
  findAssignedAdvisorGroups(
    supervisorId: string
  ): Promise<AdvisorAssignmentGroup[]>;
  isAdvisorAssigned(supervisorId: string, advisorId: string): Promise<boolean>;
  findConversationSummaries(
    supervisorId: string
  ): Promise<ConversationWithSummary[]>;
  findOrCreateConversation(
    supervisorId: string,
    peerId: string,
    placementId?: string
  ): Promise<ConversationRecord>;
  findConversationById(
    conversationId: string
  ): Promise<ConversationRecord | null>;
  findMessagesInConversation(
    conversationId: string,
    viewerUserId: string,
    limit: number,
    beforeId?: string
  ): Promise<DirectMessageDTO[]>;
  markUnreadMessagesAsRead(
    conversationId: string,
    readerUserId: string
  ): Promise<{ messageIds: string[]; senderIds: string[] }>;
  findMessageById(messageId: string): Promise<{
    dto: DirectMessageDTO;
    deletedForUserIds: string[];
    conversation: ConversationRecord;
  } | null>;
  createMessage(input: {
    conversationId: string;
    senderId: string;
    content: string;
    replyToId?: string;
    forwardedFromId?: string;
    attachmentName?: string;
    attachmentUrl?: string;
    attachmentType?: string;
    attachmentSize?: number;
  }): Promise<DirectMessageDTO>;
  updateMessageContent(
    messageId: string,
    content: string
  ): Promise<DirectMessageDTO>;
  hideMessageForUser(
    messageId: string,
    nextDeletedForUserIds: string[]
  ): Promise<void>;
  deleteMessageForAll(messageId: string): Promise<DirectMessageDTO>;
  saveChatAttachment(storedName: string, content: Buffer): Promise<void>;
  findAttachmentAccess(fileName: string): Promise<{
    participantOneId: string;
    participantTwoId: string;
    attachmentType: string | null;
    attachmentName: string | null;
  } | null>;
  readChatAttachmentFile(fileName: string): Promise<Buffer | null>;
}

const CONVERSATION_INCLUDE = {
  participantOne: { select: { id: true, name: true, email: true } },
  participantTwo: { select: { id: true, name: true, email: true } },
} satisfies Prisma.ConversationInclude;

class PrismaSupervisorMessageRepository
  implements ISupervisorMessageRepository
{
  async findAssignedAdvisorGroups(
    supervisorId: string
  ): Promise<AdvisorAssignmentGroup[]> {
    const placements = await prisma.placement.findMany({
      where: { supervisorId, mentorId: { not: null } },
      select: {
        id: true,
        studentId: true,
        mentorId: true,
        student: {
          select: {
            id: true,
            name: true,
            identifier: true,
            email: true,
            phoneNumber: true,
            studentProfile: {
              select: {
                firstName: true,
                middleName: true,
                lastName: true,
                gender: true,
                department: true,
                batch: true,
                studentId: true,
              },
            },
          },
        },
        mentor: {
          select: {
            id: true,
            name: true,
            identifier: true,
            email: true,
            phoneNumber: true,
            mentorProfile: {
              select: {
                title: true,
                firstName: true,
                middleName: true,
                lastName: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const grouped = new Map<string, AdvisorAssignmentGroup>();

    for (const placement of placements) {
      if (!placement.mentor) continue;
      const existing = grouped.get(placement.mentor.id);
      const studentItem: ChatContactStudentDTO = {
        studentId: placement.studentId,
        studentName: formatStudentDisplayName(placement.student),
        studentIdentifier:
          placement.student.studentProfile?.studentId ??
          placement.student.identifier,
        placementId: placement.id,
      };

      if (existing) {
        existing.students.push(studentItem);
      } else {
        grouped.set(placement.mentor.id, {
          advisorId: placement.mentor.id,
          advisorName: formatMentorDisplayName(placement.mentor),
          advisorEmail: placement.mentor.email,
          advisorPhoneNumber: placement.mentor.phoneNumber,
          students: [studentItem],
        });
      }
    }

    return Array.from(grouped.values());
  }

  async isAdvisorAssigned(
    supervisorId: string,
    advisorId: string
  ): Promise<boolean> {
    const count = await prisma.placement.count({
      where: {
        supervisorId,
        mentorId: advisorId,
      },
    });
    return count > 0;
  }

  async findConversationSummaries(
    supervisorId: string
  ): Promise<ConversationWithSummary[]> {
    const conversations = await prisma.conversation.findMany({
      where: {
        OR: [
          { participantOneId: supervisorId },
          { participantTwoId: supervisorId },
        ],
      },
      include: {
        messages: {
          where: {
            NOT: {
              deletedForUserIds: { has: supervisorId },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: {
            content: true,
            deletedForAllAt: true,
            attachmentName: true,
          },
        },
        _count: {
          select: {
            messages: {
              where: {
                senderId: { not: supervisorId },
                isRead: false,
                deletedForAllAt: null,
                NOT: {
                  deletedForUserIds: { has: supervisorId },
                },
              },
            },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    const byPeer = new Map<string, ConversationWithSummary>();

    for (const conv of conversations) {
      const peerId =
        conv.participantOneId === supervisorId
          ? conv.participantTwoId
          : conv.participantOneId;

      if (byPeer.has(peerId)) {
        continue;
      }

      const lastMsg = conv.messages[0];
      let preview: string | null = null;
      if (lastMsg) {
        if (lastMsg.deletedForAllAt) {
          preview = 'This message was deleted';
        } else if (lastMsg.content) {
          preview = lastMsg.content;
        } else if (lastMsg.attachmentName) {
          preview = `Attachment: ${lastMsg.attachmentName}`;
        }
      }

      byPeer.set(peerId, {
        id: conv.id,
        peerId,
        lastMessageAt: conv.lastMessageAt,
        lastMessagePreview: preview,
        unreadCount: conv._count.messages,
      });
    }

    return Array.from(byPeer.values());
  }

  async findOrCreateConversation(
    supervisorId: string,
    peerId: string,
    placementId?: string
  ): Promise<ConversationRecord> {
    const [participantOneId, participantTwoId] = sortConversationParticipants(
      supervisorId,
      peerId
    );

    const existing = await prisma.conversation.findFirst({
      where: { participantOneId, participantTwoId },
      include: CONVERSATION_INCLUDE,
      orderBy: { updatedAt: 'desc' },
    });

    if (existing) {
      return existing;
    }

    return prisma.conversation.create({
      data: {
        participantOneId,
        participantTwoId,
        placementId: placementId ?? null,
      },
      include: CONVERSATION_INCLUDE,
    });
  }

  async findConversationById(
    conversationId: string
  ): Promise<ConversationRecord | null> {
    return prisma.conversation.findUnique({
      where: { id: conversationId },
      include: CONVERSATION_INCLUDE,
    });
  }

  async findMessagesInConversation(
    conversationId: string,
    viewerUserId: string,
    limit: number,
    beforeId?: string
  ): Promise<DirectMessageDTO[]> {
    let beforeCreatedAt: Date | undefined;
    if (beforeId) {
      const anchor = await prisma.directMessage.findUnique({
        where: { id: beforeId },
        select: { createdAt: true },
      });
      if (anchor) {
        beforeCreatedAt = anchor.createdAt;
      }
    }

    const rows = await prisma.directMessage.findMany({
      where: {
        conversationId,
        NOT: {
          deletedForUserIds: { has: viewerUserId },
        },
        ...(beforeCreatedAt
          ? { createdAt: { lt: beforeCreatedAt } }
          : {}),
      },
      select: MESSAGE_SELECT,
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return rows.reverse().map(mapDirectMessage);
  }

  async markUnreadMessagesAsRead(
    conversationId: string,
    readerUserId: string
  ): Promise<{ messageIds: string[]; senderIds: string[] }> {
    const unread = await prisma.directMessage.findMany({
      where: {
        conversationId,
        senderId: { not: readerUserId },
        isRead: false,
      },
      select: { id: true, senderId: true },
    });

    if (unread.length === 0) {
      return { messageIds: [], senderIds: [] };
    }

    const messageIds = unread.map((item) => item.id);
    const senderIds = Array.from(new Set(unread.map((item) => item.senderId)));

    await prisma.directMessage.updateMany({
      where: { id: { in: messageIds } },
      data: { isRead: true, readAt: new Date() },
    });

    return { messageIds, senderIds };
  }

  async findMessageById(messageId: string): Promise<{
    dto: DirectMessageDTO;
    deletedForUserIds: string[];
    conversation: ConversationRecord;
  } | null> {
    const message = await prisma.directMessage.findUnique({
      where: { id: messageId },
      select: {
        ...MESSAGE_SELECT,
        conversation: {
          include: CONVERSATION_INCLUDE,
        },
      },
    });

    if (!message) {
      return null;
    }

    return {
      dto: mapDirectMessage(message),
      deletedForUserIds: message.deletedForUserIds,
      conversation: message.conversation,
    };
  }

  async createMessage(input: {
    conversationId: string;
    senderId: string;
    content: string;
    replyToId?: string;
    forwardedFromId?: string;
    attachmentName?: string;
    attachmentUrl?: string;
    attachmentType?: string;
    attachmentSize?: number;
  }): Promise<DirectMessageDTO> {
    const now = new Date();
    const [created] = await prisma.$transaction([
      prisma.directMessage.create({
        data: {
          conversationId: input.conversationId,
          senderId: input.senderId,
          content: input.content,
          replyToId: input.replyToId ?? null,
          forwardedFromId: input.forwardedFromId ?? null,
          attachmentName: input.attachmentName ?? null,
          attachmentUrl: input.attachmentUrl ?? null,
          attachmentType: input.attachmentType ?? null,
          attachmentSize: input.attachmentSize ?? null,
        },
        select: MESSAGE_SELECT,
      }),
      prisma.conversation.update({
        where: { id: input.conversationId },
        data: { lastMessageAt: now },
      }),
    ]);

    return mapDirectMessage(created);
  }

  async updateMessageContent(
    messageId: string,
    content: string
  ): Promise<DirectMessageDTO> {
    const updated = await prisma.directMessage.update({
      where: { id: messageId },
      data: {
        content,
        editedAt: new Date(),
      },
      select: MESSAGE_SELECT,
    });

    return mapDirectMessage(updated);
  }

  async hideMessageForUser(
    messageId: string,
    nextDeletedForUserIds: string[]
  ): Promise<void> {
    await prisma.directMessage.update({
      where: { id: messageId },
      data: {
        deletedForUserIds: nextDeletedForUserIds,
      },
    });
  }

  async deleteMessageForAll(messageId: string): Promise<DirectMessageDTO> {
    const deleted = await prisma.directMessage.update({
      where: { id: messageId },
      data: {
        deletedForAllAt: new Date(),
      },
      select: MESSAGE_SELECT,
    });

    return mapDirectMessage(deleted);
  }

  async saveChatAttachment(
    storedName: string,
    content: Buffer
  ): Promise<void> {
    await fs.mkdir(SUPERVISOR_CHAT_UPLOAD_DIR, { recursive: true });
    const filePath = path.join(SUPERVISOR_CHAT_UPLOAD_DIR, storedName);
    await fs.writeFile(filePath, content);
  }

  async findAttachmentAccess(fileName: string): Promise<{
    participantOneId: string;
    participantTwoId: string;
    attachmentType: string | null;
    attachmentName: string | null;
  } | null> {
    const message = await prisma.directMessage.findFirst({
      where: {
        deletedForAllAt: null,
        attachmentUrl: {
          endsWith: `/${fileName}`,
        },
      },
      select: {
        attachmentType: true,
        attachmentName: true,
        conversation: {
          select: {
            participantOneId: true,
            participantTwoId: true,
          },
        },
      },
    });

    if (!message) {
      return null;
    }

    return {
      participantOneId: message.conversation.participantOneId,
      participantTwoId: message.conversation.participantTwoId,
      attachmentType: message.attachmentType,
      attachmentName: message.attachmentName,
    };
  }

  async readChatAttachmentFile(fileName: string): Promise<Buffer | null> {
    const safeName = path.basename(fileName);
    const candidates = [
      path.join(SUPERVISOR_CHAT_UPLOAD_DIR, safeName),
      path.join(MENTOR_CHAT_UPLOAD_DIR, safeName),
    ];

    for (const candidate of candidates) {
      try {
        return await fs.readFile(candidate);
      } catch {
        continue;
      }
    }

    return null;
  }
}

export const supervisorMessageRepository: ISupervisorMessageRepository =
  new PrismaSupervisorMessageRepository();
