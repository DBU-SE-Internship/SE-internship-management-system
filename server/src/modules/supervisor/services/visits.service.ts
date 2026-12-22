import type { PaginationMeta } from '../../../shared/types/common.types';
import { AppError } from '../../../shared/utils/AppError';
import { supervisorNotificationEventBus } from '../domain/notifications.events';
import { VISIT_STATE_POLICY } from '../domain/visit.state';
import {
  supervisorVisitRepository,
  type ISupervisorVisitRepository,
} from '../repositories/visit.repository';
import type {
  ListVisitsQueryInput,
  RespondToVisitInput,
  SupervisorVisitItemDTO,
  VisitPersistenceRecord,
} from '../types/visits.types';

function toVisitDTO(record: VisitPersistenceRecord): SupervisorVisitItemDTO {
  return {
    id: record.id,
    placementId: record.placementId,
    studentId: record.studentId,
    studentName: record.studentName,
    studentIdentifier: record.studentIdentifier,
    advisorId: record.advisorId,
    advisorName: record.advisorName,
    advisorEmail: record.advisorEmail,
    advisorPhoneNumber: record.advisorPhoneNumber,
    companyName: record.companyName,
    scheduledAt: record.scheduledAt,
    purpose: record.purpose,
    location: record.location,
    status: record.status,
    supervisorNote: record.supervisorNote,
    proposedRescheduleAt: record.proposedRescheduleAt,
    respondedAt: record.respondedAt,
    observations: record.observations,
    recommendations: record.recommendations,
    canRespond: VISIT_STATE_POLICY.canRespond(record.status),
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export class SupervisorVisitsService {
  constructor(
    private readonly visitRepo: ISupervisorVisitRepository = supervisorVisitRepository
  ) {}

  async listVisits(
    supervisorId: string,
    query: ListVisitsQueryInput
  ): Promise<{ items: SupervisorVisitItemDTO[]; pagination: PaginationMeta }> {
    const { items, totalItems } = await this.visitRepo.findVisitsBySupervisor(
      supervisorId,
      query
    );

    const totalPages = Math.max(1, Math.ceil(totalItems / query.limit));

    return {
      items: items.map(toVisitDTO),
      pagination: {
        page: query.page,
        limit: query.limit,
        totalItems,
        totalPages,
        hasNextPage: query.page < totalPages,
        hasPrevPage: query.page > 1,
      },
    };
  }

  async respondToVisit(
    supervisorId: string,
    visitId: string,
    input: RespondToVisitInput
  ): Promise<SupervisorVisitItemDTO> {
    const existing = await this.visitRepo.findVisitById(visitId);
    if (!existing) {
      throw new AppError('Supervision visit not found.', 404, 'NOT_FOUND');
    }

    const isOwner =
      existing.supervisorId === supervisorId ||
      existing.placementSupervisorId === supervisorId;
    if (!isOwner) {
      throw new AppError(
        'You are not authorized to respond to this supervision visit.',
        403,
        'FORBIDDEN'
      );
    }

    VISIT_STATE_POLICY.assertRespondable(existing.status);
    const validated = VISIT_STATE_POLICY.validateDecision(input);

    const updated = await this.visitRepo.updateVisitResponse({
      visitId: existing.id,
      status: validated.status,
      supervisorNote: validated.supervisorNote,
      proposedRescheduleAt: validated.proposedRescheduleAt,
      respondedAt: new Date(),
    });

    supervisorNotificationEventBus.emit({
      supervisorId,
      type: 'VISIT_RESPONDED',
      category: 'VISIT',
      title:
        updated.status === 'CONFIRMED'
          ? 'Supervision Visit Confirmed'
          : 'Visit Reschedule Proposed',
      message: `${updated.advisorName} notified of ${updated.status.toLowerCase().replace('_', ' ')} for ${updated.studentName}.`,
      actionUrl: '/supervisor/visits',
      entityId: updated.id,
      studentId: updated.studentId,
      occurredAt: new Date().toISOString(),
    });

    return toVisitDTO(updated);
  }
}

export const supervisorVisitsService = new SupervisorVisitsService();
