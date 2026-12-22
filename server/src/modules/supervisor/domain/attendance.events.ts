import type { AttendanceWarningEventPayload } from '../types/attendance.types';

type AttendanceEventListener = (event: AttendanceWarningEventPayload) => void;

/**
 * GoF Observer Pattern (#157 / FR-5.5):
 * Decouples attendance threshold domain events from downstream consumers
 * (such as the shared Notifications module once implemented).
 */
class SupervisorAttendanceEventBus {
  private readonly listeners = new Set<AttendanceEventListener>();

  subscribe(listener: AttendanceEventListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  emit(event: AttendanceWarningEventPayload): void {
    for (const listener of this.listeners) {
      listener(event);
    }
  }
}

export const supervisorAttendanceEventBus = new SupervisorAttendanceEventBus();
