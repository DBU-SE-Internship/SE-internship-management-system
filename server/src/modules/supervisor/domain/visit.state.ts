import { AppError } from '../../../shared/utils/AppError';
import type { SupervisionVisitStatus } from '../types/dashboard.types';
import type { RespondToVisitInput, VisitDecision } from '../types/visits.types';

export interface ValidatedVisitDecision {
  status: VisitDecision;
  supervisorNote: string | null;
  proposedRescheduleAt: Date | null;
}

export const VISIT_STATE_POLICY = {
  canRespond(status: SupervisionVisitStatus): boolean {
    return status === 'SCHEDULED' || status === 'RESCHEDULE_REQUESTED';
  },

  assertRespondable(status: SupervisionVisitStatus): void {
    if (!this.canRespond(status)) {
      throw new AppError(
        `Cannot respond to a supervision visit that is already ${status.toLowerCase()}.`,
        409,
        'CONFLICT'
      );
    }
  },

  validateDecision(
    input: RespondToVisitInput,
    now: Date = new Date()
  ): ValidatedVisitDecision {
    const trimmedNote = input.supervisorNote?.trim() || null;

    if (input.decision === 'CONFIRMED') {
      return {
        status: 'CONFIRMED',
        supervisorNote: trimmedNote,
        proposedRescheduleAt: null,
      };
    }

    if (!input.proposedRescheduleAt) {
      throw new AppError(
        'Proposed reschedule date and time is required when requesting a reschedule.',
        400,
        'VALIDATION_ERROR'
      );
    }

    const parsedDate = new Date(input.proposedRescheduleAt);
    if (!Number.isFinite(parsedDate.getTime())) {
      throw new AppError(
        'Proposed reschedule date and time is invalid.',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (parsedDate.getTime() <= now.getTime()) {
      throw new AppError(
        'Proposed reschedule date and time must be in the future.',
        422,
        'VALIDATION_ERROR'
      );
    }

    return {
      status: 'RESCHEDULE_REQUESTED',
      supervisorNote: trimmedNote,
      proposedRescheduleAt: parsedDate,
    };
  },
};
