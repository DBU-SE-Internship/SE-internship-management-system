import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import type { IncomingHttpHeaders } from 'node:http';
import path from 'node:path';
import type { Prisma } from '@prisma/client';
import { hashPassword } from 'better-auth/crypto';
import { env } from '../../config/env';
import { prisma } from '../../config/prisma';
import {
  PORTAL_TYPES,
  ROLES,
  USER_STATUSES,
  type PortalType,
  type Role,
  type UserStatus,
} from '../../shared/constants/roles';
import type { PaginationMeta } from '../../shared/types/common.types';
import { AppError } from '../../shared/utils/AppError';
import { recordSystemAuditLog } from '../../shared/utils/auditLogger';
import type {
  AdminSessionListItem,
  AdminUserListItem,
  AuditLogItem,
  CreateDepartmentHeadResult,
  CycleRolloverExecuteResult,
  CycleRolloverPreviewData,
  DailyAuthMetric,
  PlatformAnalyticsData,
  SecurityAlertItem,
  SystemHealthData,
} from './system-admin.types';
import type {
  AuditLogsQueryDTO,
  CreateDepartmentHeadDTO,
  ExecuteRolloverDTO,
  RolloverPreviewQueryDTO,
  SessionsQueryDTO,
  UsersQueryDTO,
} from './system-admin.validation';

function buildPaginationMeta(
  page: number,
  limit: number,
  totalItems: number
): PaginationMeta {
  const totalPages = Math.max(1, Math.ceil(totalItems / limit));
  return {
    page,
    limit,
    totalItems,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

async function measureDirectoryStats(
  dirPath: string
): Promise<{ fileCount: number; totalBytes: number }> {
  try {
    const entries = await fs.readdir(dirPath, { withFileTypes: true });
    let fileCount = 0;
    let totalBytes = 0;

    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        const sub = await measureDirectoryStats(fullPath);
        fileCount += sub.fileCount;
        totalBytes += sub.totalBytes;
      } else if (entry.isFile()) {
        const stat = await fs.stat(fullPath);
        fileCount += 1;
        totalBytes += stat.size;
      }
    }

    return { fileCount, totalBytes };
  } catch {
    return { fileCount: 0, totalBytes: 0 };
  }
}

export async function getSystemHealth(): Promise<SystemHealthData> {
  let dbStatus: 'UP' | 'DOWN' = 'UP';
  let latencyMs: number | null = null;

  const start = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    latencyMs = Date.now() - start;
  } catch {
    dbStatus = 'DOWN';
  }

  const uploadsDir = path.resolve(process.cwd(), 'uploads');
  const storageStats = await measureDirectoryStats(uploadsDir);
  const mem = process.memoryUsage();
  const toMb = (bytes: number) => Math.round((bytes / (1024 * 1024)) * 10) / 10;

  return {
    status: dbStatus === 'UP' ? 'HEALTHY' : 'DEGRADED',
    checkedAt: new Date().toISOString(),
    database: {
      status: dbStatus,
      latencyMs,
    },
    runtime: {
      nodeVersion: process.version,
      environment: env.NODE_ENV,
      uptimeSeconds: Math.floor(process.uptime()),
      memoryMb: {
        rss: toMb(mem.rss),
        heapUsed: toMb(mem.heapUsed),
        heapTotal: toMb(mem.heapTotal),
      },
    },
    storage: {
      uploadsDir: 'uploads/',
      fileCount: storageStats.fileCount,
      totalBytes: storageStats.totalBytes,
    },
  };
}

export async function getPlatformAnalytics(): Promise<PlatformAnalyticsData> {
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

  const [
    totalUsers,
    activeSessions,
    roleGroups,
    statusGroups,
    companies,
    placements,
    reports,
    tasks,
    defenseSchedules,
    recentLogs,
    failedLogins24h,
    expiredLoginProbes24h,
    stalePendingUsers,
    rateLimitHits1h,
    permissionDenied1h,
    resetFlood1h,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.session.count({ where: { expiresAt: { gt: now } } }),
    prisma.user.groupBy({ by: ['role'], _count: { _all: true } }),
    prisma.user.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.company.count(),
    prisma.placement.count(),
    prisma.report.count(),
    prisma.task.count(),
    prisma.defenseSchedule.count(),
    prisma.systemAuditLog.findMany({
      where: {
        createdAt: { gte: sevenDaysAgo },
        action: {
          in: [
            'LOGIN_SUCCESS',
            'LOGIN_FAILED',
            'PASSWORD_RESET_REQUESTED',
            'PASSWORD_RESET_COMPLETED',
          ],
        },
      },
      select: { action: true, createdAt: true },
    }),
    prisma.systemAuditLog.count({
      where: {
        action: 'LOGIN_FAILED',
        createdAt: { gte: twentyFourHoursAgo },
      },
    }),
    prisma.systemAuditLog.count({
      where: {
        action: 'LOGIN_FAILED',
        createdAt: { gte: twentyFourHoursAgo },
        metadata: { path: ['reason'], equals: 'ACCESS_EXPIRED' },
      },
    }),
    prisma.user.count({
      where: {
        status: USER_STATUSES.PENDING_PASSWORD_CHANGE,
        createdAt: { lt: sevenDaysAgo },
      },
    }),
    prisma.systemAuditLog.count({
      where: {
        action: 'RATE_LIMIT_TRIGGERED',
        createdAt: { gte: oneHourAgo },
      },
    }),
    prisma.systemAuditLog.count({
      where: {
        action: 'PERMISSION_DENIED_PROBE',
        createdAt: { gte: oneHourAgo },
      },
    }),
    prisma.systemAuditLog.count({
      where: {
        action: 'PASSWORD_RESET_REQUESTED',
        createdAt: { gte: oneHourAgo },
      },
    }),
  ]);

  const roleCountMap = new Map<string, number>(
    roleGroups.map((g) => [g.role, g._count._all])
  );
  const statusCountMap = new Map<string, number>(
    statusGroups.map((g) => [g.status, g._count._all])
  );

  const usersByRole = (Object.values(ROLES) as Role[]).map((role) => ({
    role,
    count: roleCountMap.get(role) ?? 0,
  }));

  const usersByStatus = (Object.values(USER_STATUSES) as UserStatus[]).map(
    (status) => ({
      status,
      count: statusCountMap.get(status) ?? 0,
    })
  );

  // Build 7-day daily bucket map
  const dailyMap = new Map<string, DailyAuthMetric>();
  for (let i = 6; i >= 0; i -= 1) {
    const day = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const key = day.toISOString().slice(0, 10);
    dailyMap.set(key, {
      date: key,
      loginSuccess: 0,
      loginFailed: 0,
      passwordResets: 0,
    });
  }

  let loginSuccessTotal = 0;
  let loginFailedTotal = 0;
  let passwordResetsTotal = 0;

  for (const log of recentLogs) {
    const key = log.createdAt.toISOString().slice(0, 10);
    const bucket = dailyMap.get(key);
    if (log.action === 'LOGIN_SUCCESS') {
      loginSuccessTotal += 1;
      if (bucket) bucket.loginSuccess += 1;
    } else if (log.action === 'LOGIN_FAILED') {
      loginFailedTotal += 1;
      if (bucket) bucket.loginFailed += 1;
    } else if (
      log.action === 'PASSWORD_RESET_REQUESTED' ||
      log.action === 'PASSWORD_RESET_COMPLETED'
    ) {
      passwordResetsTotal += 1;
      if (bucket) bucket.passwordResets += 1;
    }
  }

  const securityAlerts: SecurityAlertItem[] = [];
  if (rateLimitHits1h >= 1) {
    securityAlerts.push({
      id: 'dos-rate-limit-1h',
      severity: rateLimitHits1h >= 3 ? 'HIGH' : 'MEDIUM',
      title: 'Potential DoS / Rate-limit spike detected',
      description: `${rateLimitHits1h} rate-limit block event(s) triggered in the last hour. Review Audit Logs for offending IPs.`,
      count: rateLimitHits1h,
    });
  }
  if (permissionDenied1h >= 2) {
    securityAlerts.push({
      id: 'rbac-probe-1h',
      severity: permissionDenied1h >= 5 ? 'HIGH' : 'MEDIUM',
      title: 'Repeated unauthorized access probes (403)',
      description: `${permissionDenied1h} permission-denied probe(s) recorded in the last hour.`,
      count: permissionDenied1h,
    });
  }
  if (failedLogins24h >= 5) {
    securityAlerts.push({
      id: 'failed-logins-24h',
      severity: failedLogins24h >= 15 ? 'HIGH' : 'MEDIUM',
      title: 'Elevated failed login attempts',
      description: `${failedLogins24h} failed sign-in attempts recorded in the last 24 hours.`,
      count: failedLogins24h,
    });
  }
  if (resetFlood1h >= 5) {
    securityAlerts.push({
      id: 'password-reset-flood-1h',
      severity: 'MEDIUM',
      title: 'Unusual password reset volume',
      description: `${resetFlood1h} password reset requests submitted in the last hour.`,
      count: resetFlood1h,
    });
  }
  if (expiredLoginProbes24h > 0) {
    securityAlerts.push({
      id: 'expired-access-probes-24h',
      severity: 'INFO',
      title: 'Expired defense account login attempts',
      description: `${expiredLoginProbes24h} login attempt(s) blocked due to expired defense committee access.`,
      count: expiredLoginProbes24h,
    });
  }
  if (stalePendingUsers > 0) {
    securityAlerts.push({
      id: 'stale-pending-accounts',
      severity: 'MEDIUM',
      title: 'Unactivated accounts older than 7 days',
      description: `${stalePendingUsers} provisioned account(s) are still awaiting initial password setup.`,
      count: stalePendingUsers,
    });
  }

  return {
    totalUsers,
    activeSessions,
    usersByRole,
    usersByStatus,
    entityCounts: {
      companies,
      placements,
      reports,
      tasks,
      defenseSchedules,
    },
    authSummaryLast7Days: {
      loginSuccess: loginSuccessTotal,
      loginFailed: loginFailedTotal,
      passwordResets: passwordResetsTotal,
      daily: Array.from(dailyMap.values()),
    },
    securityAlerts,
  };
}

export async function listAuditLogs(query: AuditLogsQueryDTO): Promise<{
  items: AuditLogItem[];
  pagination: PaginationMeta;
}> {
  const where: Prisma.SystemAuditLogWhereInput = {};

  if (query.action) {
    where.action = query.action;
  }
  if (query.outcome) {
    where.outcome = query.outcome;
  }
  if (query.from || query.to) {
    where.createdAt = {
      ...(query.from ? { gte: new Date(query.from) } : {}),
      ...(query.to ? { lte: new Date(query.to) } : {}),
    };
  }
  if (query.search) {
    where.OR = [
      { action: { contains: query.search, mode: 'insensitive' } },
      { ipAddress: { contains: query.search, mode: 'insensitive' } },
      { actorId: { contains: query.search, mode: 'insensitive' } },
      { targetUserId: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const skip = (query.page - 1) * query.limit;
  const [totalItems, rows] = await Promise.all([
    prisma.systemAuditLog.count({ where }),
    prisma.systemAuditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: query.limit,
    }),
  ]);

  const actorIds = Array.from(
    new Set(
      rows
        .map((r) => r.actorId)
        .filter((id): id is string => typeof id === 'string' && id.length > 0)
    )
  );

  const actors =
    actorIds.length > 0
      ? await prisma.user.findMany({
          where: { id: { in: actorIds } },
          select: { id: true, name: true, email: true },
        })
      : [];

  const actorMap = new Map(actors.map((a) => [a.id, a]));

  const items: AuditLogItem[] = rows.map((row) => {
    const actor = row.actorId ? actorMap.get(row.actorId) : undefined;
    return {
      id: row.id,
      action: row.action,
      outcome: row.outcome,
      actorId: row.actorId,
      actorName: actor?.name ?? null,
      actorEmail: actor?.email ?? null,
      targetUserId: row.targetUserId,
      ipAddress: row.ipAddress,
      userAgent: row.userAgent,
      metadata:
        row.metadata && typeof row.metadata === 'object' && !Array.isArray(row.metadata)
          ? (row.metadata as Record<string, unknown>)
          : null,
      createdAt: row.createdAt.toISOString(),
    };
  });

  return {
    items,
    pagination: buildPaginationMeta(query.page, query.limit, totalItems),
  };
}

export async function listAdminUsers(query: UsersQueryDTO): Promise<{
  items: AdminUserListItem[];
  pagination: PaginationMeta;
}> {
  const where: Prisma.UserWhereInput = {};

  if (query.role) where.role = query.role;
  if (query.portalType) where.portalType = query.portalType;
  if (query.status) where.status = query.status;
  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { email: { contains: query.search, mode: 'insensitive' } },
      { identifier: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const skip = (query.page - 1) * query.limit;
  const [totalItems, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: query.limit,
      select: {
        id: true,
        name: true,
        email: true,
        identifier: true,
        role: true,
        portalType: true,
        status: true,
        phoneNumber: true,
        accessExpiresAt: true,
        createdAt: true,
      },
    }),
  ]);

  const items: AdminUserListItem[] = users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    identifier: u.identifier,
    role: u.role as Role,
    portalType: u.portalType as PortalType,
    status: u.status as UserStatus,
    phoneNumber: u.phoneNumber,
    accessExpiresAt: u.accessExpiresAt ? u.accessExpiresAt.toISOString() : null,
    createdAt: u.createdAt.toISOString(),
  }));

  return {
    items,
    pagination: buildPaginationMeta(query.page, query.limit, totalItems),
  };
}

export async function createDepartmentHeadAccount(
  adminId: string,
  dto: CreateDepartmentHeadDTO,
  headers: IncomingHttpHeaders,
  ipAddress?: string | null
): Promise<CreateDepartmentHeadResult> {
  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ email: dto.email }, { identifier: dto.identifier }],
    },
    select: { email: true, identifier: true },
  });

  if (existing) {
    const field =
      existing.email === dto.email ? 'email address' : 'staff identifier';
    throw new AppError(
      `An account with this ${field} already exists.`,
      409,
      'CONFLICT'
    );
  }

  const temporaryPassword = `Dh#${crypto.randomBytes(5).toString('hex')}9`;
  const passwordHash = await hashPassword(temporaryPassword);
  const fullName = [dto.firstName, dto.middleName, dto.lastName]
    .map((part) => part.trim())
    .join(' ');

  const createdUser = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name: fullName,
        email: dto.email,
        emailVerified: true,
        identifier: dto.identifier,
        role: ROLES.DEPARTMENT_HEAD,
        portalType: PORTAL_TYPES.INSIDER,
        status: USER_STATUSES.PENDING_PASSWORD_CHANGE,
        phoneNumber: dto.phoneNumber ?? null,
        createdById: adminId,
      },
      select: {
        id: true,
        name: true,
        email: true,
        identifier: true,
        role: true,
        portalType: true,
        status: true,
        phoneNumber: true,
        accessExpiresAt: true,
        createdAt: true,
      },
    });

    await tx.account.create({
      data: {
        accountId: user.id,
        providerId: 'credential',
        userId: user.id,
        password: passwordHash,
      },
    });

    return user;
  });

  await recordSystemAuditLog({
    action: 'DEPT_HEAD_CREATED',
    outcome: 'SUCCESS',
    actorId: adminId,
    targetUserId: createdUser.id,
    headers,
    ipAddress,
    metadata: {
      identifier: createdUser.identifier,
      role: createdUser.role,
    },
  });

  return {
    user: {
      id: createdUser.id,
      name: createdUser.name,
      email: createdUser.email,
      identifier: createdUser.identifier,
      role: createdUser.role as Role,
      portalType: createdUser.portalType as PortalType,
      status: createdUser.status as UserStatus,
      phoneNumber: createdUser.phoneNumber,
      accessExpiresAt: createdUser.accessExpiresAt
        ? createdUser.accessExpiresAt.toISOString()
        : null,
      createdAt: createdUser.createdAt.toISOString(),
    },
    temporaryPassword,
  };
}

export async function updateAdminUserStatus(
  adminId: string,
  targetUserId: string,
  nextStatus: 'ACTIVE' | 'INACTIVE',
  headers: IncomingHttpHeaders,
  ipAddress?: string | null
): Promise<AdminUserListItem> {
  if (adminId === targetUserId && nextStatus === USER_STATUSES.INACTIVE) {
    throw new AppError(
      'You cannot deactivate your own System Admin account.',
      400,
      'VALIDATION_ERROR'
    );
  }

  const target = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true, status: true, role: true },
  });

  if (!target) {
    throw new AppError('User account not found.', 404, 'NOT_FOUND');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id: targetUserId },
      data: { status: nextStatus },
      select: {
        id: true,
        name: true,
        email: true,
        identifier: true,
        role: true,
        portalType: true,
        status: true,
        phoneNumber: true,
        accessExpiresAt: true,
        createdAt: true,
      },
    });

    if (nextStatus === USER_STATUSES.INACTIVE) {
      await tx.session.deleteMany({ where: { userId: targetUserId } });
    }

    return user;
  });

  await recordSystemAuditLog({
    action:
      nextStatus === USER_STATUSES.INACTIVE
        ? 'USER_DEACTIVATED'
        : 'USER_ACTIVATED',
    outcome: 'SUCCESS',
    actorId: adminId,
    targetUserId,
    headers,
    ipAddress,
    metadata: {
      previousStatus: target.status,
      newStatus: nextStatus,
      targetRole: target.role,
    },
  });

  return {
    id: updated.id,
    name: updated.name,
    email: updated.email,
    identifier: updated.identifier,
    role: updated.role as Role,
    portalType: updated.portalType as PortalType,
    status: updated.status as UserStatus,
    phoneNumber: updated.phoneNumber,
    accessExpiresAt: updated.accessExpiresAt
      ? updated.accessExpiresAt.toISOString()
      : null,
    createdAt: updated.createdAt.toISOString(),
  };
}

export async function listActiveAdminSessions(
  currentSessionId: string,
  query: SessionsQueryDTO
): Promise<{
  items: AdminSessionListItem[];
  pagination: PaginationMeta;
}> {
  const now = new Date();
  const where: Prisma.SessionWhereInput = {
    expiresAt: { gt: now },
  };

  if (query.search) {
    where.user = {
      OR: [
        { name: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
        { identifier: { contains: query.search, mode: 'insensitive' } },
      ],
    };
  }

  const skip = (query.page - 1) * query.limit;
  const [totalItems, sessions] = await Promise.all([
    prisma.session.count({ where }),
    prisma.session.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: query.limit,
      select: {
        id: true,
        userId: true,
        ipAddress: true,
        userAgent: true,
        createdAt: true,
        expiresAt: true,
        user: {
          select: {
            name: true,
            email: true,
            role: true,
          },
        },
      },
    }),
  ]);

  const items: AdminSessionListItem[] = sessions.map((s) => ({
    id: s.id,
    userId: s.userId,
    userName: s.user.name,
    userEmail: s.user.email,
    userRole: s.user.role as Role,
    ipAddress: s.ipAddress,
    userAgent: s.userAgent,
    createdAt: s.createdAt.toISOString(),
    expiresAt: s.expiresAt.toISOString(),
    isCurrent: s.id === currentSessionId,
  }));

  return {
    items,
    pagination: buildPaginationMeta(query.page, query.limit, totalItems),
  };
}

export async function revokeAdminSession(
  adminId: string,
  sessionId: string,
  currentSessionId: string,
  headers: IncomingHttpHeaders,
  ipAddress?: string | null
): Promise<void> {
  if (sessionId === currentSessionId) {
    throw new AppError(
      'You cannot revoke your own active session from this panel. Use Sign Out instead.',
      400,
      'VALIDATION_ERROR'
    );
  }

  const existing = await prisma.session.findUnique({
    where: { id: sessionId },
    select: { id: true, userId: true },
  });

  if (!existing) {
    throw new AppError('Session not found or already expired.', 404, 'NOT_FOUND');
  }

  await prisma.session.delete({ where: { id: sessionId } });

  await recordSystemAuditLog({
    action: 'SESSION_REVOKED_BY_ADMIN',
    outcome: 'SUCCESS',
    actorId: adminId,
    targetUserId: existing.userId,
    headers,
    ipAddress,
    metadata: { revokedSessionId: sessionId },
  });
}

export async function getCycleRolloverPreview(
  query: RolloverPreviewQueryDTO
): Promise<CycleRolloverPreviewData> {
  const batchStudents = await prisma.studentProfile.findMany({
    where: {
      batch: query.closingBatch,
      enrollmentStatus: 'ACTIVE',
    },
    select: { userId: true },
  });
  const batchStudentUserIds = batchStudents.map((s) => s.userId);

  const activePlacementsWhere: Prisma.PlacementWhereInput = {
    status: { in: ['ASSIGNED', 'ACTIVE'] },
    OR: [
      { academicYear: query.academicYear },
      ...(batchStudentUserIds.length > 0
        ? [{ studentId: { in: batchStudentUserIds } }]
        : []),
    ],
  };

  const activePlacementsList = await prisma.placement.findMany({
    where: activePlacementsWhere,
    select: { id: true, studentId: true },
  });
  const placementIds = activePlacementsList.map((p) => p.id);
  const affectedStudentIds = Array.from(
    new Set([
      ...batchStudentUserIds,
      ...activePlacementsList.map((p) => p.studentId),
    ])
  );

  const [
    activeMentorAssignments,
    activeSupervisorAssignments,
    openCapacities,
    activeDefenseCommitteeAccounts,
    unpublishedGradesCount,
    openAppealsCount,
  ] = await Promise.all([
    affectedStudentIds.length > 0
      ? prisma.studentMentorAssignment.count({
          where: {
            studentId: { in: affectedStudentIds },
            status: 'ACTIVE',
          },
        })
      : Promise.resolve(0),
    placementIds.length > 0
      ? prisma.studentSupervisorAssignment.count({
          where: {
            placementId: { in: placementIds },
            status: 'ACTIVE',
          },
        })
      : Promise.resolve(0),
    prisma.companyCapacity.count({
      where: {
        academicYear: query.academicYear,
        status: { not: 'CLOSED' },
      },
    }),
    prisma.user.count({
      where: {
        role: ROLES.DEFENSE_COMMITTEE,
        status: { not: USER_STATUSES.INACTIVE },
      },
    }),
    placementIds.length > 0
      ? prisma.placement.count({
          where: {
            id: { in: placementIds },
            OR: [
              { departmentalGrade: { is: null } },
              { departmentalGrade: { is: { isPublished: false } } },
            ],
          },
        })
      : Promise.resolve(0),
    affectedStudentIds.length > 0
      ? prisma.appeal.count({
          where: {
            studentId: { in: affectedStudentIds },
            status: 'OPEN',
          },
        })
      : Promise.resolve(0),
  ]);

  return {
    closingBatch: query.closingBatch,
    academicYear: query.academicYear,
    counts: {
      activePlacements: placementIds.length,
      activeMentorAssignments,
      activeSupervisorAssignments,
      activeBatchStudents: batchStudentUserIds.length,
      openCapacities,
      activeDefenseCommitteeAccounts,
    },
    warnings: {
      unpublishedGradesCount,
      openAppealsCount,
    },
  };
}

export async function executeCycleRollover(
  adminId: string,
  dto: ExecuteRolloverDTO,
  headers: IncomingHttpHeaders,
  ipAddress?: string | null
): Promise<CycleRolloverExecuteResult> {
  const now = new Date();

  const archivedCounts = await prisma.$transaction(async (tx) => {
    const batchStudents = await tx.studentProfile.findMany({
      where: {
        batch: dto.closingBatch,
        enrollmentStatus: 'ACTIVE',
      },
      select: { userId: true },
    });
    const batchStudentUserIds = batchStudents.map((s) => s.userId);

    const activePlacementsList = await tx.placement.findMany({
      where: {
        status: { in: ['ASSIGNED', 'ACTIVE'] },
        OR: [
          { academicYear: dto.academicYear },
          ...(batchStudentUserIds.length > 0
            ? [{ studentId: { in: batchStudentUserIds } }]
            : []),
        ],
      },
      select: { id: true, studentId: true },
    });
    const placementIds = activePlacementsList.map((p) => p.id);
    const affectedStudentIds = Array.from(
      new Set([
        ...batchStudentUserIds,
        ...activePlacementsList.map((p) => p.studentId),
      ])
    );

    const placementsResult =
      placementIds.length > 0
        ? await tx.placement.updateMany({
            where: { id: { in: placementIds } },
            data: { status: 'COMPLETED', endDate: now },
          })
        : { count: 0 };

    const mentorAssignmentsResult =
      affectedStudentIds.length > 0
        ? await tx.studentMentorAssignment.updateMany({
            where: {
              studentId: { in: affectedStudentIds },
              status: 'ACTIVE',
            },
            data: { status: 'ENDED', endedAt: now },
          })
        : { count: 0 };

    const supervisorAssignmentsResult =
      placementIds.length > 0
        ? await tx.studentSupervisorAssignment.updateMany({
            where: {
              placementId: { in: placementIds },
              status: 'ACTIVE',
            },
            data: { status: 'ENDED', endedAt: now },
          })
        : { count: 0 };

    const studentsResult =
      batchStudentUserIds.length > 0
        ? await tx.studentProfile.updateMany({
            where: {
              userId: { in: batchStudentUserIds },
              enrollmentStatus: 'ACTIVE',
            },
            data: { enrollmentStatus: 'GRADUATED' },
          })
        : { count: 0 };

    let studentAccountsDeactivated = 0;
    if (dto.deactivateGraduatedStudents && batchStudentUserIds.length > 0) {
      const deactivated = await tx.user.updateMany({
        where: {
          id: { in: batchStudentUserIds },
          status: { not: USER_STATUSES.INACTIVE },
        },
        data: { status: USER_STATUSES.INACTIVE },
      });
      await tx.session.deleteMany({
        where: { userId: { in: batchStudentUserIds } },
      });
      studentAccountsDeactivated = deactivated.count;
    }

    const capacitiesResult = await tx.companyCapacity.updateMany({
      where: {
        academicYear: dto.academicYear,
        status: { not: 'CLOSED' },
      },
      data: {
        status: 'CLOSED',
        remainingSlots: 0,
      },
    });

    const defenseUsers = await tx.user.findMany({
      where: {
        role: ROLES.DEFENSE_COMMITTEE,
        status: { not: USER_STATUSES.INACTIVE },
      },
      select: { id: true },
    });
    const defenseUserIds = defenseUsers.map((u) => u.id);
    const defenseResult =
      defenseUserIds.length > 0
        ? await tx.user.updateMany({
            where: { id: { in: defenseUserIds } },
            data: { status: USER_STATUSES.INACTIVE },
          })
        : { count: 0 };

    if (defenseUserIds.length > 0) {
      await tx.session.deleteMany({
        where: { userId: { in: defenseUserIds } },
      });
    }

    await tx.internshipApplicationCycleSetting.upsert({
      where: { id: 'global' },
      create: {
        id: 'global',
        isOpen: false,
        eligibleBatches: [dto.nextBatch],
      },
      update: {
        isOpen: false,
        eligibleBatches: [dto.nextBatch],
      },
    });

    return {
      placementsCompleted: placementsResult.count,
      mentorAssignmentsEnded: mentorAssignmentsResult.count,
      supervisorAssignmentsEnded: supervisorAssignmentsResult.count,
      studentsGraduated: studentsResult.count,
      studentAccountsDeactivated,
      capacitiesClosed: capacitiesResult.count,
      defenseCommitteeDeactivated: defenseResult.count,
    };
  });

  await recordSystemAuditLog({
    action: 'ACADEMIC_CYCLE_ROLLED_OVER',
    outcome: 'SUCCESS',
    actorId: adminId,
    headers,
    ipAddress,
    metadata: {
      closingBatch: dto.closingBatch,
      academicYear: dto.academicYear,
      nextBatch: dto.nextBatch,
      deactivateGraduatedStudents: dto.deactivateGraduatedStudents,
      archivedCounts,
    },
  });

  return {
    closingBatch: dto.closingBatch,
    academicYear: dto.academicYear,
    nextBatch: dto.nextBatch,
    rolledOverAt: now.toISOString(),
    archivedCounts,
  };
}
