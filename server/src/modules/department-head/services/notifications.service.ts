import fs from 'node:fs/promises';
import path from 'node:path';
import { prisma } from '../../../config/prisma';
import { AppError } from '../../../shared/utils/AppError';
import type {
  DepartmentHeadNotificationReadState,
  DepartmentHeadNotificationsFeedDTO,
  RawDepartmentHeadNotificationInput,
} from '../types/notifications.types';

const MAX_NOTIFICATION_SOURCES_PER_TYPE = 50;
const MAX_STORED_READ_IDS = 500;

const EMPTY_READ_STATE: DepartmentHeadNotificationReadState = {
  readIds: [],
  readAllBefore: null,
};

function resolveServerRoot(): string {
  return path.basename(process.cwd()) === 'server'
    ? process.cwd()
    : path.resolve(process.cwd(), 'server');
}

const NOTIFICATION_STATE_DIR = path.join(
  resolveServerRoot(),
  'uploads',
  'department-head-notifications'
);

function resolveStateFilePath(userId: string): string {
  const safeId =
    path.basename(userId.trim()).replace(/[^a-zA-Z0-9_-]/g, '_') || 'unknown';
  return path.join(NOTIFICATION_STATE_DIR, `${safeId}.json`);
}

function isNodeErrorWithCode(error: unknown, code: string): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === code
  );
}

function parseReadState(value: unknown): DepartmentHeadNotificationReadState {
  if (typeof value !== 'object' || value === null) {
    throw new AppError(
      'Department Head notification read state is invalid.',
      500,
      'INTERNAL_SERVER_ERROR'
    );
  }

  const record = value as {
    readIds?: unknown;
    readAllBefore?: unknown;
  };
  if (
    !Array.isArray(record.readIds) ||
    !record.readIds.every((id: unknown) => typeof id === 'string') ||
    (record.readAllBefore !== null &&
      typeof record.readAllBefore !== 'string')
  ) {
    throw new AppError(
      'Department Head notification read state is invalid.',
      500,
      'INTERNAL_SERVER_ERROR'
    );
  }

  return {
    readIds: record.readIds,
    readAllBefore: record.readAllBefore,
  };
}

async function getReadState(
  userId: string
): Promise<DepartmentHeadNotificationReadState> {
  try {
    const raw = await fs.readFile(resolveStateFilePath(userId), 'utf8');
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw) as unknown;
    } catch {
      throw new AppError(
        'Department Head notification read state could not be parsed.',
        500,
        'INTERNAL_SERVER_ERROR'
      );
    }
    return parseReadState(parsed);
  } catch (error) {
    if (isNodeErrorWithCode(error, 'ENOENT')) {
      return { ...EMPTY_READ_STATE };
    }
    throw error;
  }
}

async function saveReadState(
  userId: string,
  state: DepartmentHeadNotificationReadState
): Promise<void> {
  await fs.mkdir(NOTIFICATION_STATE_DIR, { recursive: true });
  await fs.writeFile(
    resolveStateFilePath(userId),
    JSON.stringify(state, null, 2),
    'utf8'
  );
}

async function findNotificationSources(): Promise<
  RawDepartmentHeadNotificationInput[]
> {
  const [
    appeals,
    capacityHistories,
    applications,
    placementRuns,
  ] = await Promise.all([
    prisma.appeal.findMany({
      orderBy: { createdAt: 'desc' },
      take: MAX_NOTIFICATION_SOURCES_PER_TYPE,
      select: {
        id: true,
        subject: true,
        category: true,
        status: true,
        createdAt: true,
        student: { select: { name: true } },
      },
    }),
    prisma.companyCapacityHistory.findMany({
      where: {
        action: { in: ['SUBMITTED', 'RESUBMITTED'] },
      },
      orderBy: { createdAt: 'desc' },
      take: MAX_NOTIFICATION_SOURCES_PER_TYPE,
      select: {
        id: true,
        capacityId: true,
        action: true,
        totalCapacitySnapshot: true,
        createdAt: true,
        capacity: {
          select: {
            id: true,
            title: true,
            companyId: true,
            academicYear: true,
            semester: true,
            status: true,
            company: { select: { name: true } },
          },
        },
      },
    }),
    prisma.internshipApplication.findMany({
      orderBy: { createdAt: 'desc' },
      take: MAX_NOTIFICATION_SOURCES_PER_TYPE,
      select: {
        id: true,
        status: true,
        createdAt: true,
        student: { select: { name: true } },
        capacity: {
          select: {
            id: true,
            title: true,
            company: { select: { name: true } },
          },
        },
      },
    }),
    prisma.placementRun.findMany({
      where: { completedAt: { not: null } },
      orderBy: { completedAt: 'desc' },
      take: MAX_NOTIFICATION_SOURCES_PER_TYPE,
      select: {
        id: true,
        academicYear: true,
        reviewStatus: true,
        completedAt: true,
      },
    }),
  ]);

  const events: RawDepartmentHeadNotificationInput[] = [];

  for (const appeal of appeals) {
    events.push({
      id: `appeal:${appeal.id}`,
      type: 'NEW_STUDENT_APPEAL',
      category: 'APPEAL',
      title: 'New Student Appeal',
      message: `${appeal.student.name} submitted an appeal: "${appeal.subject}".`,
      actionUrl: '/department-head/appeals',
      entityId: appeal.id,
      createdAt: appeal.createdAt.toISOString(),
      forceRead: appeal.status !== 'OPEN',
    });
  }

  for (const history of capacityHistories) {
    const isSubmission = history.action === 'SUBMITTED';
    const period = [
      history.capacity.academicYear,
      history.capacity.semester,
    ]
      .filter((value): value is string => value !== null)
      .join(' ');
    events.push({
      id: `capacity-history:${history.id}`,
      type: isSubmission
        ? 'INTERNSHIP_OPPORTUNITY_SUBMITTED'
        : 'COMPANY_CAPACITY_UPDATED',
      category: isSubmission ? 'OPPORTUNITY' : 'CAPACITY',
      title: isSubmission
        ? 'New Internship Opportunity Submitted'
        : 'Company Updated Internship Capacity',
      message: isSubmission
        ? `${history.capacity.company.name} submitted "${history.capacity.title}"${period ? ` for ${period}` : ''} (${history.totalCapacitySnapshot} slots).`
        : `${history.capacity.company.name} updated "${history.capacity.title}"${period ? ` for ${period}` : ''} (${history.totalCapacitySnapshot} slots).`,
      actionUrl: `/department-head/companies/${encodeURIComponent(history.capacity.companyId)}/opportunities/${encodeURIComponent(history.capacity.id)}`,
      entityId: history.capacityId,
      createdAt: history.createdAt.toISOString(),
      forceRead: history.capacity.status !== 'SUBMITTED',
    });
  }

  for (const application of applications) {
    events.push({
      id: `application:${application.id}`,
      type: 'INTERNSHIP_APPLICATION_SUBMITTED',
      category: 'APPLICATION',
      title: 'New Internship Application',
      message: `${application.student.name} applied for "${application.capacity.title}" at ${application.capacity.company.name}.`,
      actionUrl: '/department-head/placements',
      entityId: application.id,
      createdAt: application.createdAt.toISOString(),
      forceRead: application.status !== 'PENDING',
    });
  }

  for (const run of placementRuns) {
    if (!run.completedAt) {
      continue;
    }
    events.push({
      id: `placement-run:${run.id}:completed`,
      type: 'AUTOMATED_PLACEMENT_COMPLETED',
      category: 'PLACEMENT',
      title: 'Automated Placement Completed',
      message: `Automated placement matching for ${run.academicYear} completed and is ready for review.`,
      actionUrl: '/department-head/placements',
      entityId: run.id,
      createdAt: run.completedAt.toISOString(),
      forceRead: run.reviewStatus !== 'PENDING',
    });
  }

  return events;
}

export function composeDepartmentHeadNotifications(
  sources: RawDepartmentHeadNotificationInput[],
  readState: DepartmentHeadNotificationReadState
): DepartmentHeadNotificationsFeedDTO {
  const readIds = new Set(readState.readIds);
  const readAllCutoffMs = readState.readAllBefore
    ? Date.parse(readState.readAllBefore)
    : Number.NaN;

  const items = [...sources]
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    .map((source) => {
      const createdAtMs = Date.parse(source.createdAt);
      const markedByCutoff =
        Number.isFinite(readAllCutoffMs) &&
        Number.isFinite(createdAtMs) &&
        createdAtMs <= readAllCutoffMs;

      return {
        id: source.id,
        type: source.type,
        category: source.category,
        title: source.title,
        message: source.message,
        isRead:
          Boolean(source.forceRead) ||
          readIds.has(source.id) ||
          markedByCutoff,
        actionUrl: source.actionUrl,
        entityId: source.entityId,
        createdAt: source.createdAt,
      };
    });

  return {
    items,
    unreadCount: items.filter((item) => !item.isRead).length,
    totalCount: items.length,
  };
}

export async function listDepartmentHeadNotifications(
  userId: string
): Promise<DepartmentHeadNotificationsFeedDTO> {
  const [sources, readState] = await Promise.all([
    findNotificationSources(),
    getReadState(userId),
  ]);
  return composeDepartmentHeadNotifications(sources, readState);
}

export async function markDepartmentHeadNotificationAsRead(
  userId: string,
  notificationId: string
): Promise<{ notificationId: string; isRead: true }> {
  const sources = await findNotificationSources();
  if (!sources.some((source) => source.id === notificationId)) {
    throw new AppError('Notification not found.', 404, 'NOT_FOUND');
  }

  const current = await getReadState(userId);
  const nextReadIds = Array.from(
    new Set([...current.readIds, notificationId])
  ).slice(-MAX_STORED_READ_IDS);
  await saveReadState(userId, {
    readIds: nextReadIds,
    readAllBefore: current.readAllBefore,
  });

  return { notificationId, isRead: true };
}

export async function markAllDepartmentHeadNotificationsAsRead(
  userId: string
): Promise<{ readAllBefore: string }> {
  const [current, sources] = await Promise.all([
    getReadState(userId),
    findNotificationSources(),
  ]);
  const readAllBefore = new Date().toISOString();
  const readIds = Array.from(
    new Set([...current.readIds, ...sources.map((source) => source.id)])
  ).slice(-MAX_STORED_READ_IDS);

  await saveReadState(userId, { readIds, readAllBefore });
  return { readAllBefore };
}
