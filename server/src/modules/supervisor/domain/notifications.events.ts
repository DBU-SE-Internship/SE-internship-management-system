import type { Response } from 'express';
import { supervisorAttendanceEventBus } from './attendance.events';
import type { SupervisorDomainNotificationEvent } from '../types/notifications.types';

type NotificationListener = (event: SupervisorDomainNotificationEvent) => void;

const sseNotificationClients = new Map<string, Set<Response>>();
const recentEventsBySupervisor = new Map<
  string,
  SupervisorDomainNotificationEvent[]
>();

const MAX_RECENT_EVENTS = 25;

/**
 * GoF Observer Pattern (FR-10.1–FR-10.4):
 * Collects supervisor domain events (including 5-day attendance warnings)
 * and broadcasts them over SSE without cross-module coupling.
 */
class SupervisorNotificationEventBus {
  private readonly listeners = new Set<NotificationListener>();

  subscribe(listener: NotificationListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  emit(event: SupervisorDomainNotificationEvent): void {
    const existing = recentEventsBySupervisor.get(event.supervisorId) ?? [];
    const next = [event, ...existing].slice(0, MAX_RECENT_EVENTS);
    recentEventsBySupervisor.set(event.supervisorId, next);

    for (const listener of this.listeners) {
      listener(event);
    }

    const clients = sseNotificationClients.get(event.supervisorId);
    if (!clients || clients.size === 0) {
      return;
    }

    const formatted = `event: notification:new\ndata: ${JSON.stringify(event)}\n\n`;
    for (const res of clients) {
      try {
        res.write(formatted);
      } catch {
        clients.delete(res);
      }
    }
  }

  getRecentEvents(supervisorId: string): SupervisorDomainNotificationEvent[] {
    return recentEventsBySupervisor.get(supervisorId) ?? [];
  }
}

export const supervisorNotificationEventBus =
  new SupervisorNotificationEventBus();

// Automatically bridge FR-5.5 5-day ABSENT events into the Notification Observer bus
supervisorAttendanceEventBus.subscribe((warning) => {
  if (warning.eventType !== 'ATTENDANCE_WARNING_5_ABSENT') {
    return;
  }
  const exceededFailLimit = warning.totalAbsentDays > warning.threshold;
  supervisorNotificationEventBus.emit({
    supervisorId: warning.supervisorId,
    type: 'ABSENCE_THRESHOLD_5',
    category: 'ATTENDANCE',
    title: exceededFailLimit
      ? 'Absence Limit Exceeded (> 5 Days — Department Head Review)'
      : '5-Day Absence Final Warning',
    message: exceededFailLimit
      ? `${warning.studentName} (${warning.studentIdentifier}) reached ${warning.totalAbsentDays} ABSENT days (exceeded 5-day limit as of ${warning.date}; fail decision rests with the Department Head).`
      : `${warning.studentName} (${warning.studentIdentifier}) reached 5 ABSENT days as of ${warning.date} (final warning only — must not be absent above 5 days).`,
    actionUrl: `/supervisor/attendance?studentId=${encodeURIComponent(warning.studentId)}`,
    entityId: warning.placementId,
    studentId: warning.studentId,
    occurredAt: warning.occurredAt,
  });
});

export function registerNotificationSseClient(
  supervisorId: string,
  res: Response
): () => void {
  let clients = sseNotificationClients.get(supervisorId);
  if (!clients) {
    clients = new Set();
    sseNotificationClients.set(supervisorId, clients);
  }
  clients.add(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(
        `event: ping\ndata: ${JSON.stringify({ ts: Date.now() })}\n\n`
      );
    } catch {
      clearInterval(heartbeat);
    }
  }, 20_000);

  return () => {
    clearInterval(heartbeat);
    const currentSet = sseNotificationClients.get(supervisorId);
    if (currentSet) {
      currentSet.delete(res);
      if (currentSet.size === 0) {
        sseNotificationClients.delete(supervisorId);
      }
    }
  };
}
