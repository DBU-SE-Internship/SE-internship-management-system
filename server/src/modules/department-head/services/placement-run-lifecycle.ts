import type {
  PlacementRunExecutionStatus,
  PlacementRunReviewStatus,
} from '../types/placement-management.types';

export function canUpdatePlacementRunStatus(
  current: PlacementRunExecutionStatus,
  target: 'RUNNING' | 'FAILED'
): boolean {
  if (target === 'RUNNING') {
    return current === 'PENDING' || current === 'FAILED';
  }
  return current === 'PENDING' || current === 'RUNNING';
}

export function canReviewPlacementRun(
  status: PlacementRunExecutionStatus,
  reviewStatus: PlacementRunReviewStatus
): boolean {
  return status === 'COMPLETED' && reviewStatus === 'PENDING';
}

export function canFinalizePlacementRun(
  status: PlacementRunExecutionStatus,
  reviewStatus: PlacementRunReviewStatus,
  finalizedAt: Date | null
): boolean {
  return (
    status === 'COMPLETED' &&
    reviewStatus === 'APPROVED' &&
    finalizedAt === null
  );
}

export function canDeleteRejectedPlacementRun(
  status: PlacementRunExecutionStatus,
  reviewStatus: PlacementRunReviewStatus,
  finalizedAt: Date | null
): boolean {
  return (
    status === 'COMPLETED' &&
    reviewStatus === 'REJECTED' &&
    finalizedAt === null
  );
}
