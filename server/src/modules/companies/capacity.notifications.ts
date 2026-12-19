import { prisma } from '../../config/prisma';
import { ROLES, USER_STATUSES } from '../../shared/constants/roles';
import type {
  CapacityNotificationEvent,
  CapacityNotificationType,
  Semester,
} from './capacity.types';

export type CapacityNotificationHandler = (
  event: CapacityNotificationEvent
) => void | Promise<void>;

const registeredHandlers = new Set<CapacityNotificationHandler>();
const dispatchedNotifications: CapacityNotificationEvent[] = [];

/**
 * Allows the notifications module to subscribe to capacity lifecycle events (#368)
 * without violating vertical slice isolation.
 */
export function registerCapacityNotificationHandler(
  handler: CapacityNotificationHandler
): () => void {
  registeredHandlers.add(handler);
  return () => {
    registeredHandlers.delete(handler);
  };
}

export function getDispatchedCapacityNotifications(): readonly CapacityNotificationEvent[] {
  return dispatchedNotifications;
}

export function clearDispatchedCapacityNotifications(): void {
  dispatchedNotifications.length = 0;
}

export async function publishCapacityNotification(input: {
  type: CapacityNotificationType;
  capacityId: string;
  companyId: string;
  companyName: string;
  academicYear: string;
  semester: Semester;
  totalCapacity: number;
  actorId: string;
  feedback?: string | null;
}): Promise<CapacityNotificationEvent | null> {
  const recipientIds: string[] = [];

  if (
    input.type === 'CAPACITY_SUBMITTED' ||
    input.type === 'CAPACITY_RESUBMITTED'
  ) {
    const deptHeads = await prisma.user.findMany({
      where: {
        role: ROLES.DEPARTMENT_HEAD,
        status: USER_STATUSES.ACTIVE,
      },
      select: { id: true },
    });
    recipientIds.push(...deptHeads.map((dh) => dh.id));
  } else {
    const companyReps = await prisma.user.findMany({
      where: {
        companyId: input.companyId,
        role: ROLES.COMPANY_REP,
        status: USER_STATUSES.ACTIVE,
      },
      select: { id: true },
    });
    recipientIds.push(...companyReps.map((rep) => rep.id));
  }

  if (recipientIds.length === 0) {
    return null;
  }

  const titleByType: Record<CapacityNotificationType, string> = {
    CAPACITY_SUBMITTED: 'New Internship Capacity Submitted',
    CAPACITY_RESUBMITTED: 'Revised Internship Capacity Resubmitted',
    CAPACITY_APPROVED: 'Internship Capacity Approved',
    CAPACITY_REVISION_REQUESTED: 'Internship Capacity Revision Requested',
  };

  const messageByType: Record<CapacityNotificationType, string> = {
    CAPACITY_SUBMITTED: `${input.companyName} submitted an internship capacity announcement (${input.totalCapacity} slots) for ${input.academicYear} (${input.semester}).`,
    CAPACITY_RESUBMITTED: `${input.companyName} resubmitted a revised capacity announcement (${input.totalCapacity} slots) for ${input.academicYear} (${input.semester}).`,
    CAPACITY_APPROVED: `Your capacity announcement (${input.totalCapacity} slots) for ${input.academicYear} (${input.semester}) has been approved by the Department Head.`,
    CAPACITY_REVISION_REQUESTED: `Revisions were requested for your ${input.academicYear} (${input.semester}) capacity announcement${input.feedback ? `: ${input.feedback}` : '.'}`,
  };

  const event: CapacityNotificationEvent = {
    type: input.type,
    capacityId: input.capacityId,
    companyId: input.companyId,
    companyName: input.companyName,
    academicYear: input.academicYear,
    semester: input.semester,
    totalCapacity: input.totalCapacity,
    actorId: input.actorId,
    recipientIds,
    title: titleByType[input.type],
    message: messageByType[input.type],
    ...(input.feedback !== undefined ? { feedback: input.feedback } : {}),
    createdAt: new Date().toISOString(),
  };

  dispatchedNotifications.push(event);
  if (dispatchedNotifications.length > 100) {
    dispatchedNotifications.shift();
  }

  for (const handler of registeredHandlers) {
    try {
      await handler(event);
    } catch (error) {
      console.error('[Capacity Notification Handler Error]:', error);
    }
  }

  return event;
}
