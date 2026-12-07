import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  savePlacementRunResultsSchema,
  updatePlacementRunStatusSchema,
} from '../validations/placement-management.validation';
import {
  canFinalizePlacementRun,
  canReviewPlacementRun,
  canUpdatePlacementRunStatus,
} from '../services/placement-run-lifecycle';

describe('placement run validation', () => {
  it('accepts a valid result list and an empty result list', () => {
    const validResults = savePlacementRunResultsSchema.safeParse({
      results: [
        {
          studentUserId: 'student-user-1',
          capacityId: 'capacity-1',
          startDate: '2026-01-01T00:00:00.000Z',
          endDate: '2026-06-30T00:00:00.000Z',
        },
      ],
    });
    const noMatches = savePlacementRunResultsSchema.safeParse({ results: [] });

    assert.equal(validResults.success, true);
    assert.equal(noMatches.success, true);
  });

  it('rejects duplicate students and placements with an end date before start', () => {
    const duplicateStudent = savePlacementRunResultsSchema.safeParse({
      results: [
        {
          studentUserId: 'student-user-1',
          capacityId: 'capacity-1',
          startDate: '2026-01-01T00:00:00.000Z',
          endDate: '2026-06-30T00:00:00.000Z',
        },
        {
          studentUserId: 'student-user-1',
          capacityId: 'capacity-2',
          startDate: '2026-01-01T00:00:00.000Z',
          endDate: '2026-06-30T00:00:00.000Z',
        },
      ],
    });
    const reversedDates = savePlacementRunResultsSchema.safeParse({
      results: [
        {
          studentUserId: 'student-user-2',
          capacityId: 'capacity-1',
          startDate: '2026-06-30T00:00:00.000Z',
          endDate: '2026-01-01T00:00:00.000Z',
        },
      ],
    });

    assert.equal(duplicateStudent.success, false);
    assert.equal(reversedDates.success, false);
  });

  it('limits execution status updates to RUNNING or FAILED', () => {
    assert.equal(updatePlacementRunStatusSchema.safeParse({ status: 'RUNNING' }).success, true);
    assert.equal(updatePlacementRunStatusSchema.safeParse({ status: 'FINALIZED' }).success, false);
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
