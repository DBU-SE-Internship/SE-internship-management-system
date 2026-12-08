import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  finalizePlacementRunSchema,
  updatePlacementRunStatusSchema,
} from '../validations/placement-management.validation';
import {
  canFinalizePlacementRun,
  canReviewPlacementRun,
  canUpdatePlacementRunStatus,
} from '../services/placement-run-lifecycle';

describe('placement run validation', () => {
  it('accepts exact-date finalization payloads, including no allocations', () => {
    const validDates = finalizePlacementRunSchema.safeParse({
      placements: [
        {
          applicationId: 'application-1',
          startDate: '2026-01-01T00:00:00.000Z',
          endDate: '2026-06-30T00:00:00.000Z',
        },
      ],
    });
    const noMatches = finalizePlacementRunSchema.safeParse({ placements: [] });

    assert.equal(validDates.success, true);
    assert.equal(noMatches.success, true);
  });

  it('rejects duplicate applications and placements with an end date before start', () => {
    const duplicateApplication = finalizePlacementRunSchema.safeParse({
      placements: [
        {
          applicationId: 'application-1',
          startDate: '2026-01-01T00:00:00.000Z',
          endDate: '2026-06-30T00:00:00.000Z',
        },
        {
          applicationId: 'application-1',
          startDate: '2026-01-01T00:00:00.000Z',
          endDate: '2026-06-30T00:00:00.000Z',
        },
      ],
    });
    const reversedDates = finalizePlacementRunSchema.safeParse({
      placements: [
        {
          applicationId: 'application-2',
          startDate: '2026-06-30T00:00:00.000Z',
          endDate: '2026-01-01T00:00:00.000Z',
        },
      ],
    });

    assert.equal(duplicateApplication.success, false);
    assert.equal(reversedDates.success, false);
  });

  it('only allows explicitly marking a run as failed', () => {
    assert.equal(updatePlacementRunStatusSchema.safeParse({ status: 'FAILED' }).success, true);
    assert.equal(updatePlacementRunStatusSchema.safeParse({ status: 'RUNNING' }).success, false);
  });

  it('enforces run execution, review, and finalization transitions', () => {
    assert.equal(canUpdatePlacementRunStatus('PENDING', 'RUNNING'), true);
    assert.equal(canUpdatePlacementRunStatus('COMPLETED', 'RUNNING'), false);
    assert.equal(canReviewPlacementRun('COMPLETED', 'PENDING'), true);
    assert.equal(canReviewPlacementRun('RUNNING', 'PENDING'), false);
    assert.equal(canFinalizePlacementRun('COMPLETED', 'APPROVED', null), true);
    assert.equal(canFinalizePlacementRun('COMPLETED', 'REJECTED', null), false);
    assert.equal(
      canFinalizePlacementRun('FINALIZED', 'APPROVED', new Date()),
      false
    );
  });
});
