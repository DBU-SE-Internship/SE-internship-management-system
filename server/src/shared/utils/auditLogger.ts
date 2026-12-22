import type { IncomingHttpHeaders } from 'node:http';
import type { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';

export type AuditOutcome = 'SUCCESS' | 'FAILURE';

export type SystemAuditAction =
  | 'LOGIN_SUCCESS'
  | 'LOGIN_FAILED'
  | 'LOGOUT'
  | 'PASSWORD_CHANGED'
  | 'PASSWORD_RESET_REQUESTED'
  | 'PASSWORD_RESET_COMPLETED'
  | 'SESSION_REVOKED_BY_USER'
  | 'SESSION_REVOKED_BY_ADMIN'
  | 'DEPT_HEAD_CREATED'
  | 'USER_ACTIVATED'
  | 'USER_DEACTIVATED'
  | 'RATE_LIMIT_TRIGGERED'
  | 'PERMISSION_DENIED_PROBE'
  | 'ACADEMIC_CYCLE_ROLLED_OVER';

export interface SystemAuditLogInput {
  action: SystemAuditAction | string;
  outcome?: AuditOutcome;
  actorId?: string | null;
  targetUserId?: string | null;
  headers?: IncomingHttpHeaders;
  ipAddress?: string | null;
  userAgent?: string | null;
  metadata?: Record<string, unknown>;
}

const SENSITIVE_KEY_PATTERN = /password|token|secret|cookie|authorization/i;

function sanitizeMetadata(
  value: unknown
): Prisma.InputJsonValue | undefined {
  if (value === null || value === undefined) return undefined;
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeMetadata(item) ?? null);
  }
  if (typeof value === 'object') {
    const result: Record<string, Prisma.InputJsonValue> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) continue;
      const sanitized = sanitizeMetadata(entry);
      if (sanitized !== undefined) {
        result[key] = sanitized;
      }
    }
    return result;
  }
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) {
    return value;
  }
  return String(value);
}

function normalizeIp(ip: string | null | undefined): string | null {
  if (!ip) return null;
  const trimmed = ip.trim();
  if (!trimmed) return null;
  if (trimmed === '::1') return '127.0.0.1';
  if (trimmed.startsWith('::ffff:')) return trimmed.slice(7);
  return trimmed;
}

function extractIpFromHeaders(headers?: IncomingHttpHeaders): string | null {
  if (!headers) return null;
  const forwarded = headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    return normalizeIp(forwarded.split(',')[0]);
  }
  const realIp = headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim().length > 0) {
    return normalizeIp(realIp);
  }
  return null;
}

function extractUserAgentFromHeaders(
  headers?: IncomingHttpHeaders
): string | null {
  if (!headers) return null;
  const ua = headers['user-agent'];
  return typeof ua === 'string' && ua.trim().length > 0
    ? ua.trim().slice(0, 512)
    : null;
}

/**
 * Appends an immutable audit entry to SystemAuditLog.
 * Never throws so transient logging errors do not break user-facing flows.
 */
export async function recordSystemAuditLog(
  input: SystemAuditLogInput
): Promise<void> {
  try {
    const sanitizedMetadata = input.metadata
      ? sanitizeMetadata(input.metadata)
      : undefined;

    await prisma.systemAuditLog.create({
      data: {
        action: input.action,
        outcome: input.outcome ?? 'SUCCESS',
        actorId: input.actorId ?? null,
        targetUserId: input.targetUserId ?? null,
        ipAddress:
          normalizeIp(input.ipAddress) ?? extractIpFromHeaders(input.headers),
        userAgent:
          input.userAgent ?? extractUserAgentFromHeaders(input.headers),
        metadata: sanitizedMetadata,
      },
    });
  } catch (error) {
    console.error('[SystemAuditLog] Failed to persist audit entry:', error);
  }
}
