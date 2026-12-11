import fs from 'node:fs/promises';
import path from 'node:path';
import { prisma } from '../../../config/prisma';
import { ABSENCE_WARNING_THRESHOLD } from '../shared/supervisor.constants';
import type {
  NotificationReadStateRecord,
  RawNotificationEventInput,
} from '../types/notifications.types';
import { formatStudentDisplayName } from './placement.mapper';

function resolveServerRoot(): string {
  const cwdBase = path.basename(process.cwd());
  return cwdBase === 'server'
    ? process.cwd()
    : path.resolve(process.cwd(), 'server');
}

const NOTIFICATIONS_STATE_DIR = path.join(
  resolveServerRoot(),
  'uploads',
  'supervisor-notifications'
);

function resolveStateFilePath(supervisorId: string): string {
  const safeId =
    path.basename(supervisorId.trim()).replace(/[^a-zA-Z0-9_-]/g, '_') ||
    'unknown';
  return path.join(NOTIFICATIONS_STATE_DIR, `${safeId}.json`);
}

export interface ISupervisorNotificationRepository {
  findDerivedNotificationSources(
    supervisorId: string
  ): Promise<RawNotificationEventInput[]>;
  getReadState(supervisorId: string): Promise<NotificationReadStateRecord>;
  saveReadState(
    supervisorId: string,
    state: NotificationReadStateRecord
  ): Promise<void>;
}

class PrismaSupervisorNotificationRepository
  implements ISupervisorNotificationRepository
{
  async findDerivedNotificationSources(
    supervisorId: string
  ): Promise<RawNotificationEventInput[]> {
    const [
      assignedPlacements,
      submissions,
      visits,
      incomingMessages,
      absentGroups,
      evaluations,
      reports,
      assignmentNotifications,
    ] = await Promise.all([
      prisma.placement.findMany({
        where: {
          supervisorId,
          status: { in: ['ASSIGNED', 'ACTIVE'] },
        },
        orderBy: { updatedAt: 'desc' },
        take: 25,
        select: {
          id: true,
          studentId: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          company: { select: { name: true } },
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
        },
      }),
        prisma.taskSubmission.findMany({
          where: {
            task: { supervisorId },
          },
          orderBy: { submittedAt: 'desc' },
          take: 25,
          select: {
            id: true,
            taskId: true,
            studentId: true,
            version: true,
            status: true,
            submittedAt: true,
            task: {
              select: {
                title: true,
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
              },
            },
          },
        }),
        prisma.supervisionVisit.findMany({
          where: {
            OR: [{ supervisorId }, { placement: { supervisorId } }],
          },
          orderBy: { updatedAt: 'desc' },
          take: 25,
          select: {
            id: true,
            studentId: true,
            scheduledAt: true,
            purpose: true,
            status: true,
            updatedAt: true,
            createdAt: true,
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
            mentor: { select: { name: true } },
          },
        }),
        prisma.directMessage.findMany({
          where: {
            senderId: { not: supervisorId },
            deletedForAllAt: null,
            NOT: {
              deletedForUserIds: { has: supervisorId },
            },
            conversation: {
              OR: [
                { participantOneId: supervisorId },
                { participantTwoId: supervisorId },
              ],
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 25,
          select: {
            id: true,
            senderId: true,
            content: true,
            attachmentName: true,
            isRead: true,
            createdAt: true,
            sender: { select: { name: true } },
          },
        }),
        prisma.attendance.groupBy({
          by: ['placementId', 'studentId'],
          where: {
            supervisorId,
            status: 'ABSENT',
          },
          _count: { id: true },
          _max: { date: true },
          having: {
            id: { _count: { gte: ABSENCE_WARNING_THRESHOLD } },
          },
        }),
        prisma.supervisorEvaluation.findMany({
          where: { supervisorId, status: 'SUBMITTED' },
          orderBy: { submittedAt: 'desc' },
          take: 15,
          select: {
            id: true,
            studentId: true,
            percentage: true,
            submittedAt: true,
            updatedAt: true,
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
          },
        }),
        prisma.supervisorFinalReport.findMany({
          where: { supervisorId, status: 'SUBMITTED' },
          orderBy: { submittedAt: 'desc' },
          take: 15,
          select: {
            id: true,
            studentId: true,
            submittedAt: true,
            updatedAt: true,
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
          },
        }),
        prisma.supervisorAssignmentNotification.findMany({
          where: { supervisorId },
          orderBy: { createdAt: 'desc' },
          take: 30,
          select: {
            id: true,
            assignmentId: true,
            studentId: true,
            eventType: true,
            title: true,
            message: true,
            isRead: true,
            createdAt: true,
          },
        }),
      ]);

    const events: RawNotificationEventInput[] = [];

    for (const placement of assignedPlacements) {
      const studentName = formatStudentDisplayName(placement.student);
      const studentIdentifier =
        placement.student.studentProfile?.studentId ??
        placement.student.identifier;
      events.push({
        id: `placement-assigned:${placement.id}`,
        type: 'STUDENT_ASSIGNED',
        category: 'STUDENT',
        title: 'New Student Assigned',
        message: `${studentName} (${studentIdentifier}) was assigned to your supervision at ${placement.company.name}.`,
        actionUrl: `/supervisor/students/${encodeURIComponent(placement.studentId)}`,
        entityId: placement.id,
        studentId: placement.studentId,
        createdAt: placement.updatedAt.toISOString(),
      });
    }

    for (const sub of submissions) {
      const studentName = formatStudentDisplayName(sub.task.student);
      const isResubmission = sub.version > 1;
      events.push({
        id: `task-sub:${sub.id}`,
        type: 'TASK_SUBMITTED',
        category: 'TASK',
        title: isResubmission
          ? `Task Resubmitted (v${sub.version})`
          : 'New Task Submission',
        message: `${studentName} ${isResubmission ? 'resubmitted' : 'submitted'} "${sub.task.title}" for review.`,
        actionUrl: `/supervisor/submissions/${encodeURIComponent(sub.taskId)}`,
        entityId: sub.taskId,
        studentId: sub.studentId,
        createdAt: sub.submittedAt.toISOString(),
        forceRead: sub.status !== 'PENDING_REVIEW',
      });
    }

    for (const visit of visits) {
      const studentName = formatStudentDisplayName(visit.student);
      const isCancelled = visit.status === 'CANCELLED';
      const isScheduled = visit.status === 'SCHEDULED';
      const isResponded =
        visit.status === 'CONFIRMED' ||
        visit.status === 'RESCHEDULE_REQUESTED';

      const type = isCancelled
        ? 'VISIT_CANCELLED'
        : isScheduled
          ? 'VISIT_SCHEDULED'
          : isResponded
            ? 'VISIT_RESPONDED'
            : 'VISIT_UPDATED';

      const title = isCancelled
        ? 'Supervision Visit Cancelled'
        : isScheduled
          ? 'Supervision Visit Request'
          : visit.status === 'CONFIRMED'
            ? 'Supervision Visit Confirmed'
            : visit.status === 'RESCHEDULE_REQUESTED'
              ? 'Visit Reschedule Requested'
              : 'Supervision Visit Updated';

      events.push({
        id: `visit:${visit.id}:${visit.status}:${visit.updatedAt.getTime()}`,
        type,
        category: 'VISIT',
        title,
        message: `${visit.mentor.name} — ${studentName} (${visit.purpose}) on ${visit.scheduledAt.toLocaleDateString()}.`,
        actionUrl: '/supervisor/visits',
        entityId: visit.id,
        studentId: visit.studentId,
        createdAt: visit.updatedAt.toISOString(),
        forceRead:
          visit.status === 'COMPLETED' ||
          visit.status === 'CONFIRMED' ||
          visit.status === 'RESCHEDULE_REQUESTED',
      });
    }

    for (const msg of incomingMessages) {
      const preview = msg.content
        ? msg.content.slice(0, 90)
        : msg.attachmentName
          ? `Sent attachment: ${msg.attachmentName}`
          : 'New direct message';
      events.push({
        id: `msg:${msg.id}`,
        type: 'MESSAGE_RECEIVED',
        category: 'MESSAGE',
        title: `Message from ${msg.sender.name}`,
        message: preview,
        actionUrl: `/supervisor/messages?mentorId=${encodeURIComponent(msg.senderId)}`,
        entityId: msg.id,
        studentId: null,
        createdAt: msg.createdAt.toISOString(),
        forceRead: msg.isRead,
      });
    }

    if (absentGroups.length > 0) {
      const studentIds = absentGroups.map((g) => g.studentId);
      const students = await prisma.user.findMany({
        where: { id: { in: studentIds } },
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
      });
      const studentMap = new Map(students.map((s) => [s.id, s]));

      for (const group of absentGroups) {
        const stu = studentMap.get(group.studentId);
        const studentName = stu ? formatStudentDisplayName(stu) : 'Student';
        const latestDate = group._max.date ?? new Date();
        const exceededFailLimit = group._count.id > ABSENCE_WARNING_THRESHOLD;
        events.push({
          id: `absence:${group.placementId}:${group._count.id}`,
          type: 'ABSENCE_THRESHOLD_5',
          category: 'ATTENDANCE',
          title: exceededFailLimit
            ? 'Absence Limit Exceeded (> 5 Days — Department Head Review)'
            : '5-Day Absence Final Warning',
          message: exceededFailLimit
            ? `${studentName} has accumulated ${group._count.id} total ABSENT days (> 5 limit; fail decision rests with the Department Head).`
            : `${studentName} reached 5 ABSENT days (final warning only — must not be absent above 5 days).`,
          actionUrl: `/supervisor/attendance?studentId=${encodeURIComponent(group.studentId)}`,
          entityId: group.placementId,
          studentId: group.studentId,
          createdAt: latestDate.toISOString(),
        });
      }
    }

    for (const evaluation of evaluations) {
      const studentName = formatStudentDisplayName(evaluation.student);
      const timestamp = (evaluation.submittedAt ?? evaluation.updatedAt).toISOString();
      events.push({
        id: `eval:${evaluation.id}`,
        type: 'EVALUATION_SUBMITTED',
        category: 'EVALUATION',
        title: 'Final Evaluation Submitted',
        message: `Locked evaluation for ${studentName} (${(evaluation.percentage ?? 0).toFixed(2)}%).`,
        actionUrl: `/supervisor/evaluations/${encodeURIComponent(evaluation.studentId)}`,
        entityId: evaluation.id,
        studentId: evaluation.studentId,
        createdAt: timestamp,
        forceRead: true,
      });
    }

    for (const report of reports) {
      const studentName = formatStudentDisplayName(report.student);
      const timestamp = (report.submittedAt ?? report.updatedAt).toISOString();
      events.push({
        id: `report:${report.id}`,
        type: 'FINAL_REPORT_SUBMITTED',
        category: 'FINAL_REPORT',
        title: 'Final Internship Report Submitted',
        message: `Final report for ${studentName} was submitted to the Department Head.`,
        actionUrl: `/supervisor/reports/${encodeURIComponent(report.studentId)}`,
        entityId: report.id,
        studentId: report.studentId,
        createdAt: timestamp,
        forceRead: true,
      });
    }

    for (const notif of assignmentNotifications) {
      events.push({
        id: `sup-assign:${notif.id}`,
        type: notif.eventType,
        category: 'ASSIGNMENT',
        title: notif.title,
        message: notif.message,
        actionUrl: `/supervisor/students/${encodeURIComponent(notif.studentId)}`,
        entityId: notif.assignmentId,
        studentId: notif.studentId,
        createdAt: notif.createdAt.toISOString(),
        ...(notif.isRead ? { forceRead: true } : {}),
      });
    }

    return events;
  }

  async getReadState(
    supervisorId: string
  ): Promise<NotificationReadStateRecord> {
    try {
      const raw = await fs.readFile(resolveStateFilePath(supervisorId), 'utf8');
      const parsed = JSON.parse(raw) as Partial<NotificationReadStateRecord>;
      return {
        readIds: Array.isArray(parsed.readIds) ? parsed.readIds : [],
        readAllBefore:
          typeof parsed.readAllBefore === 'string'
            ? parsed.readAllBefore
            : null,
      };
    } catch {
      return { readIds: [], readAllBefore: null };
    }
  }

  async saveReadState(
    supervisorId: string,
    state: NotificationReadStateRecord
  ): Promise<void> {
    await fs.mkdir(NOTIFICATIONS_STATE_DIR, { recursive: true });
    await fs.writeFile(
      resolveStateFilePath(supervisorId),
      JSON.stringify(state, null, 2),
      'utf8'
    );
  }
}

export const supervisorNotificationRepository: ISupervisorNotificationRepository =
  new PrismaSupervisorNotificationRepository();
