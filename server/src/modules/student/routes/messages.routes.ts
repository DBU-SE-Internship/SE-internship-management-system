import { Router } from 'express';
import { prisma } from '../../../config/prisma';
import { AppError } from '../../../shared/utils/AppError';

const messagesRoutes = Router();

messagesRoutes.get('/messages/contacts', async (req, res, next) => {
  try {
    const studentId = req.user!.id;
    const placements = await prisma.placement.findMany({
      where: { studentId },
      include: {
        mentor: { select: { id: true, name: true, email: true, role: true } },
        supervisor: { select: { id: true, name: true, email: true, role: true } },
        company: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const peers = new Map<
      string,
      {
        peerId: string;
        peerName: string;
        peerEmail: string;
        peerRole: 'MENTOR' | 'SUPERVISOR';
        companyName: string;
        placementId: string;
      }
    >();

    for (const p of placements) {
      if (p.mentor && !peers.has(p.mentor.id)) {
        peers.set(p.mentor.id, {
          peerId: p.mentor.id,
          peerName: p.mentor.name,
          peerEmail: p.mentor.email,
          peerRole: 'MENTOR',
          companyName: p.company.name,
          placementId: p.id,
        });
      }
      if (p.supervisor && !peers.has(p.supervisor.id)) {
        peers.set(p.supervisor.id, {
          peerId: p.supervisor.id,
          peerName: p.supervisor.name,
          peerEmail: p.supervisor.email,
          peerRole: 'SUPERVISOR',
          companyName: p.company.name,
          placementId: p.id,
        });
      }
    }

    const conversations = await prisma.conversation.findMany({
      where: {
        OR: [{ participantOneId: studentId }, { participantTwoId: studentId }],
      },
      include: {
        messages: {
          where: { deletedForAllAt: null },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    const convByPeer = new Map<string, (typeof conversations)[number]>();
    for (const c of conversations) {
      const peerId =
        c.participantOneId === studentId ? c.participantTwoId : c.participantOneId;
      convByPeer.set(peerId, c);
    }

    const contacts = await Promise.all(
      Array.from(peers.values()).map(async (peer) => {
        const conv = convByPeer.get(peer.peerId);
        const unreadCount = conv
          ? await prisma.directMessage.count({
              where: {
                conversationId: conv.id,
                senderId: peer.peerId,
                isRead: false,
                deletedForAllAt: null,
              },
            })
          : 0;
        const lastMsg = conv?.messages[0];
        return {
          ...peer,
          conversationId: conv?.id ?? null,
          lastMessagePreview: lastMsg?.content || (lastMsg?.attachmentName ? `Attachment: ${lastMsg.attachmentName}` : null),
          lastMessageAt: conv?.lastMessageAt ? conv.lastMessageAt.toISOString() : null,
          unreadCount,
        };
      })
    );

    res.status(200).json({ success: true, data: contacts });
  } catch (error) {
    next(error);
  }
});

messagesRoutes.post('/messages/conversations', async (req, res, next) => {
  try {
    const studentId = req.user!.id;
    const { peerId, placementId } = req.body as {
      peerId?: string;
      placementId?: string;
    };
    if (!peerId) {
      throw new AppError('peerId is required.', 400, 'VALIDATION_ERROR');
    }

    const existing = await prisma.conversation.findFirst({
      where: {
        OR: [
          { participantOneId: studentId, participantTwoId: peerId },
          { participantOneId: peerId, participantTwoId: studentId },
        ],
      },
    });

    const conv =
      existing ??
      (await prisma.conversation.create({
        data: {
          participantOneId: studentId,
          participantTwoId: peerId,
          placementId: placementId ?? null,
        },
      }));

    res.status(200).json({ success: true, data: { conversationId: conv.id } });
  } catch (error) {
    next(error);
  }
});

messagesRoutes.get(
  '/messages/conversations/:conversationId/messages',
  async (req, res, next) => {
    try {
      const studentId = req.user!.id;
      const { conversationId } = req.params;

      const conv = await prisma.conversation.findFirst({
        where: {
          id: conversationId,
          OR: [{ participantOneId: studentId }, { participantTwoId: studentId }],
        },
      });
      if (!conv) {
        throw new AppError('Conversation not found.', 404, 'NOT_FOUND');
      }

      await prisma.directMessage.updateMany({
        where: {
          conversationId,
          senderId: { not: studentId },
          isRead: false,
        },
        data: { isRead: true, readAt: new Date() },
      });

      const messages = await prisma.directMessage.findMany({
        where: {
          conversationId,
          deletedForAllAt: null,
          NOT: { deletedForUserIds: { has: studentId } },
        },
        include: {
          sender: { select: { id: true, name: true, role: true } },
        },
        orderBy: { createdAt: 'asc' },
      });

      res.status(200).json({
        success: true,
        data: messages.map((m) => ({
          id: m.id,
          conversationId: m.conversationId,
          senderId: m.senderId,
          senderName: m.sender.name,
          senderRole: m.sender.role,
          content: m.content,
          isRead: m.isRead,
          attachmentName: m.attachmentName,
          attachmentUrl: m.attachmentUrl,
          createdAt: m.createdAt.toISOString(),
        })),
      });
    } catch (error) {
      next(error);
    }
  }
);

messagesRoutes.post(
  '/messages/conversations/:conversationId/messages',
  async (req, res, next) => {
    try {
      const studentId = req.user!.id;
      const { conversationId } = req.params;
      const content = String((req.body as { content?: string })?.content ?? '').trim();

      if (!content) {
        throw new AppError('Message content is required.', 400, 'VALIDATION_ERROR');
      }

      const conv = await prisma.conversation.findFirst({
        where: {
          id: conversationId,
          OR: [{ participantOneId: studentId }, { participantTwoId: studentId }],
        },
      });
      if (!conv) {
        throw new AppError('Conversation not found.', 404, 'NOT_FOUND');
      }

      const created = await prisma.directMessage.create({
        data: {
          conversationId,
          senderId: studentId,
          content,
        },
        include: {
          sender: { select: { id: true, name: true, role: true } },
        },
      });

      await prisma.conversation.update({
        where: { id: conversationId },
        data: { lastMessageAt: created.createdAt },
      });

      res.status(201).json({
        success: true,
        data: {
          id: created.id,
          conversationId: created.conversationId,
          senderId: created.senderId,
          senderName: created.sender.name,
          senderRole: created.sender.role,
          content: created.content,
          isRead: created.isRead,
          attachmentName: created.attachmentName,
          attachmentUrl: created.attachmentUrl,
          createdAt: created.createdAt.toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

export default messagesRoutes;
