import { AppError } from '../../../shared/utils/AppError';
import type { ISupervisorPlacementRepository } from '../repositories/placement.repository';
import type { SupervisorPlacementRecord } from '../types/supervisor.records';

/**
 * FR-2.2: Enforces that an authenticated supervisor can only access students
 * assigned to them through a valid placement.
 */
export async function verifySupervisorPlacementAccess(
  supervisorId: string,
  studentId: string,
  repository: ISupervisorPlacementRepository
): Promise<SupervisorPlacementRecord> {
  const placement = await repository.findPlacementBySupervisorAndStudent(
    supervisorId,
    studentId
  );

  if (!placement) {
    throw new AppError(
      'You are not authorized to access this student or no placement assignment exists.',
      403,
      'FORBIDDEN'
    );
  }

  return placement;
}
