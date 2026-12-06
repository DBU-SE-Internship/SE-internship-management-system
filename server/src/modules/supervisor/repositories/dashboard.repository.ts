import { prisma } from '../../../config/prisma';
import type { PlacementStatus, SupervisionVisitStatus } from '../types/dashboard.types';
import {
  formatMentorDisplayName,
  formatStudentDisplayName,
} from './placement.mapper';

export interface SupervisorPlacementRecord {
  id: string;
  supervisorId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  companyName: string;
  status: PlacementStatus;
}

export interface SupervisorTaskRecord {
  id: string;
  placementId: string;
  supervisorId: string;
  status: 'ASSIGNED' | 'SUBMITTED' | 'REVIEWED' | 'RETURNED' | 'CANCELLED';
}

export interface SupervisorAttendanceRecord {
  id: string;
  placementId: string;
  supervisorId: string;
  date: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
}

export interface SupervisorVisitRecord {
  id: string;
  placementId: string;
  supervisorId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  advisorId: string;
  advisorName: string;
  companyName: string;
  scheduledAt: string;
  purpose: string;
  location: string;
  status: SupervisionVisitStatus;
}

export interface SupervisorMessageThreadRecord {
  conversationId: string;
  supervisorId: string;
  unreadCount: number;
}

/**
 * Prisma-backed repository for Supervisor Dashboard metrics and summaries.
 */
export interface ISupervisorDashboardRepository {
  findPlacementsBySupervisor(
    supervisorId: string
  ): Promise<SupervisorPlacementRecord[]>;
  findTasksBySupervisor(
    supervisorId: string
  ): Promise<SupervisorTaskRecord[]>;
  findAttendanceBySupervisor(
    supervisorId: string
  ): Promise<SupervisorAttendanceRecord[]>;
  findVisitsBySupervisor(
    supervisorId: string
  ): Promise<SupervisorVisitRecord[]>;
  findUnreadMessageThreadsBySupervisor(
    supervisorId: string
  ): Promise<SupervisorMessageThreadRecord[]>;
}

export class PrismaSupervisorDashboardRepository
  implements ISupervisorDashboardRepository
{
  async findPlacementsBySupervisor(
    supervisorId: string
  ): Promise<SupervisorPlacementRecord[]> {
    const placements = await prisma.placement.findMany({
      where: { supervisorId },
      select: {
        id: true,
        supervisorId: true,
        studentId: true,
        status: true,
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
        company: {
          select: {
            name: true,
          },
        },
      },
    });

    return placements.map((p) => ({
      id: p.id,
      supervisorId: p.supervisorId ?? supervisorId,
      studentId: p.studentId,
      studentName: formatStudentDisplayName(p.student),
      studentIdentifier: p.student.studentProfile?.studentId ?? p.student.identifier,
      companyName: p.company.name,
      status: p.status,
    }));
  }

  async findTasksBySupervisor(
    supervisorId: string
  ): Promise<SupervisorTaskRecord[]> {
    return prisma.supervisorTask.findMany({
      where: { supervisorId },
      select: {
        id: true,
        placementId: true,
        supervisorId: true,
        status: true,
      },
    });
  }

  async findAttendanceBySupervisor(
    supervisorId: string
  ): Promise<SupervisorAttendanceRecord[]> {
    const records = await prisma.attendance.findMany({
      where: { supervisorId },
      select: {
        id: true,
        placementId: true,
        supervisorId: true,
        date: true,
        status: true,
      },
    });

    return records.map((record) => ({
      id: record.id,
      placementId: record.placementId,
      supervisorId: record.supervisorId,
      date: record.date.toISOString().slice(0, 10),
      status: record.status,
    }));
  }

  async findVisitsBySupervisor(
    supervisorId: string
  ): Promise<SupervisorVisitRecord[]> {
    const visits = await prisma.supervisionVisit.findMany({
      where: { supervisorId },
      include: {
        placement: {
          select: {
            company: {
              select: { name: true },
            },
          },
        },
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
      orderBy: { scheduledAt: 'asc' },
    });

    return visits.map((visit) => ({
      id: visit.id,
      placementId: visit.placementId,
      supervisorId: visit.supervisorId,
      studentId: visit.studentId,
      studentName: formatStudentDisplayName(visit.student),
      studentIdentifier:
        visit.student.studentProfile?.studentId ?? visit.student.identifier,
      advisorId: visit.mentorId,
      advisorName: formatMentorDisplayName(visit.mentor),
      companyName: visit.placement.company.name,
      scheduledAt: visit.scheduledAt.toISOString(),
      purpose: visit.purpose,
      location: visit.location,
      status: visit.status,
    }));
  }

  async findUnreadMessageThreadsBySupervisor(
    supervisorId: string
  ): Promise<SupervisorMessageThreadRecord[]> {
    const conversations = await prisma.conversation.findMany({
      where: {
        OR: [
          { participantOneId: supervisorId },
          { participantTwoId: supervisorId },
        ],
      },
      select: {
        id: true,
        _count: {
          select: {
            messages: {
              where: {
                isRead: false,
                senderId: { not: supervisorId },
              },
            },
          },
        },
      },
    });

    return conversations.map((conversation) => ({
      conversationId: conversation.id,
      supervisorId,
      unreadCount: conversation._count.messages,
    }));
  }
}

export const supervisorDashboardRepository: ISupervisorDashboardRepository =
  new PrismaSupervisorDashboardRepository();
