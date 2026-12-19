import { Router } from 'express';
import { prisma } from '../../../config/prisma';
import { AppError } from '../../../shared/utils/AppError';

const visitsRoutes = Router();

visitsRoutes.get('/visits/options', async (_req, res, next) => {
  try {
    const [placements, visitors] = await Promise.all([
      prisma.placement.findMany({
        where: { status: 'ACTIVE', supervisorId: { not: null } },
        include: {
          student: { select: { id: true, name: true, identifier: true } },
          company: { select: { id: true, name: true } },
          mentor: { select: { id: true, name: true, email: true } },
          supervisor: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.findMany({
        where: {
          status: 'ACTIVE',
          role: { in: ['MENTOR', 'DEPARTMENT_HEAD'] },
        },
        select: { id: true, name: true, email: true, role: true },
        orderBy: { name: 'asc' },
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        placements: placements.map((p) => ({
          placementId: p.id,
          studentId: p.student.id,
          studentName: p.student.name,
          studentIdentifier: p.student.identifier,
          companyName: p.company.name,
          mentorId: p.mentor?.id ?? null,
          mentorName: p.mentor?.name ?? 'Unassigned',
          supervisorId: p.supervisor?.id ?? null,
          supervisorName: p.supervisor?.name ?? 'Unassigned',
        })),
        visitors,
      },
    });
  } catch (error) {
    next(error);
  }
});

visitsRoutes.get('/visits', async (_req, res, next) => {
  try {
    const visits = await prisma.supervisionVisit.findMany({
      include: {
        student: { select: { id: true, name: true, identifier: true } },
        mentor: { select: { id: true, name: true } },
        supervisor: { select: { id: true, name: true } },
        placement: { include: { company: { select: { name: true } } } },
      },
      orderBy: { scheduledAt: 'desc' },
    });

    res.status(200).json({
      success: true,
      data: visits.map((v) => ({
        id: v.id,
        placementId: v.placementId,
        studentName: v.student.name,
        studentIdentifier: v.student.identifier,
        companyName: v.placement.company.name,
        mentorName: v.mentor.name,
        supervisorName: v.supervisor.name,
        externalVisitorName: v.externalVisitorName,
        externalVisitorEmail: v.externalVisitorEmail,
        scheduledAt: v.scheduledAt.toISOString(),
        purpose: v.purpose,
        location: v.location,
        status: v.status,
      })),
    });
  } catch (error) {
    next(error);
  }
});

visitsRoutes.post('/visits', async (req, res, next) => {
  try {
    const {
      placementId,
      companyName,
      visitorId,
      externalVisitorName,
      externalVisitorEmail,
      scheduledAt,
      purpose,
      location,
    } = req.body as {
      placementId?: string;
      companyName?: string;
      visitorId?: string;
      externalVisitorName?: string;
      externalVisitorEmail?: string;
      scheduledAt?: string;
      purpose?: string;
      location?: string;
    };

    if ((!placementId && !companyName) || !scheduledAt || !purpose?.trim() || !location?.trim()) {
      throw new AppError(
        'placementId or companyName, scheduledAt, purpose, and location are required.',
        400,
        'VALIDATION_ERROR'
      );
    }

    const parsedDate = new Date(scheduledAt);
    if (Number.isNaN(parsedDate.getTime()) || parsedDate.getTime() <= Date.now()) {
      throw new AppError(
        'Visit date/time must be in the future.',
        400,
        'VALIDATION_ERROR'
      );
    }

    const placements = placementId
      ? await prisma.placement.findMany({
          where: { id: placementId, supervisorId: { not: null } },
          include: {
            student: { select: { id: true, name: true } },
            company: { select: { name: true } },
          },
        })
      : await prisma.placement.findMany({
          where: {
            status: 'ACTIVE',
            supervisorId: { not: null },
            company: { name: companyName },
          },
          include: {
            student: { select: { id: true, name: true } },
            company: { select: { name: true } },
          },
        });

    if (placements.length === 0) {
      throw new AppError(
        'No active placement with an assigned supervisor found.',
        404,
        'NOT_FOUND'
      );
    }

    const createdVisits = await prisma.$transaction(
      placements.map((placement) => {
        const effectiveMentorId = visitorId || placement.mentorId || req.user!.id;
        return prisma.supervisionVisit.create({
          data: {
            placementId: placement.id,
            studentId: placement.studentId,
            mentorId: effectiveMentorId,
            supervisorId: placement.supervisorId!,
            scheduledAt: parsedDate,
            purpose: purpose.trim(),
            location: location.trim(),
            externalVisitorName: externalVisitorName?.trim() || null,
            externalVisitorEmail: externalVisitorEmail?.trim() || null,
            status: 'SCHEDULED',
          },
        });
      })
    );

    await Promise.all(
      placements.flatMap((placement) => {
        const effectiveMentorId = visitorId || placement.mentorId || req.user!.id;
        return [
          prisma.notification.create({
            data: {
              recipientId: effectiveMentorId,
              type: 'SYSTEM',
              title: `Supervision Visit Scheduled · ${placement.student.name}`,
              message: `Department Head scheduled a visit at ${placement.company.name} on ${parsedDate.toLocaleString()}.`,
            },
          }),
          prisma.notification.create({
            data: {
              recipientId: placement.supervisorId!,
              type: 'SYSTEM',
              title: `Supervision Visit Scheduled · ${placement.student.name}`,
              message: `A supervision visit at ${placement.company.name} was scheduled for ${parsedDate.toLocaleString()}.`,
            },
          }),
        ];
      })
    );

    res.status(201).json({ success: true, data: createdVisits });
  } catch (error) {
    next(error);
  }
});

visitsRoutes.patch('/visits/:visitId/reschedule', async (req, res, next) => {
  try {
    const { visitId } = req.params;
    const { scheduledAt, location } = req.body as {
      scheduledAt?: string;
      location?: string;
    };
    if (!scheduledAt) {
      throw new AppError('scheduledAt is required.', 400, 'VALIDATION_ERROR');
    }
    const parsedDate = new Date(scheduledAt);
    if (Number.isNaN(parsedDate.getTime()) || parsedDate.getTime() <= Date.now()) {
      throw new AppError('New date/time must be in the future.', 400, 'VALIDATION_ERROR');
    }
    const updated = await prisma.supervisionVisit.update({
      where: { id: visitId },
      data: {
        scheduledAt: parsedDate,
        ...(location?.trim() ? { location: location.trim() } : {}),
        status: 'SCHEDULED',
      },
    });
    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
});

visitsRoutes.patch('/visits/:visitId/cancel', async (req, res, next) => {
  try {
    const { visitId } = req.params;
    const updated = await prisma.supervisionVisit.update({
      where: { id: visitId },
      data: { status: 'CANCELLED' },
    });
    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
});

export default visitsRoutes;
