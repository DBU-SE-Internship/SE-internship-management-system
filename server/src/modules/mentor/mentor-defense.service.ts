import { prisma } from '../../config/prisma';
import type { MentorDefenseRoomAssignmentDTO } from './mentor.types';

export async function listMentorDefenseSchedules(
  mentorId: string
): Promise<MentorDefenseRoomAssignmentDTO[]> {
  const assignments = await prisma.defensePanelMember.findMany({
    where: { userId: mentorId },
    include: {
      room: {
        include: {
          schedules: {
            include: {
              student: {
                select: { id: true, name: true, identifier: true },
              },
            },
            orderBy: { scheduledStartTime: 'asc' },
          },
        },
      },
    },
    orderBy: { assignedAt: 'desc' },
  });

  return assignments.map((a) => ({
    panelMemberId: a.id,
    roomId: a.room.id,
    roomName: a.room.name,
    buildingLocation: a.room.buildingLocation,
    date: a.room.date.toISOString(),
    sessionWindow: a.room.sessionWindow,
    panelRole: a.panelRole,
    assignedAt: a.assignedAt.toISOString(),
    schedules: a.room.schedules.map((s) => ({
      id: s.id,
      studentId: s.student.id,
      studentName: s.student.name,
      studentIdentifier: s.student.identifier,
      projectTitle: s.projectTitle,
      scheduledStartTime: s.scheduledStartTime.toISOString(),
      scheduledEndTime: s.scheduledEndTime.toISOString(),
      status: s.status,
    })),
  }));
}
