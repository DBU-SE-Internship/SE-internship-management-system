import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createPlacementRunSchema,
  placementApplicationStudentGroupsQuerySchema,
  placementApplicationSummaryQuerySchema,
  updatePlacementRunStatusSchema,
} from '../validations/placement-management.validation';
import {
  canDeleteRejectedPlacementRun,
  canReviewPlacementRun,
  canUpdatePlacementRunStatus,
} from '../services/placement-run-lifecycle';
import { addCalendarMonths } from '../services/placement-runs.service';

describe('placement run validation', () => {
  it('calculates the automatic four-month placement end date without month overflow', () => {
    const startDate = new Date('2027-10-31T12:00:00.000Z');
    const originalStartDate = startDate.toISOString();

    assert.equal(
      addCalendarMonths(startDate, 4).toISOString(),
      '2028-02-29T12:00:00.000Z'
    );
    assert.equal(startDate.toISOString(), originalStartDate);
  });

  it('accepts a single four-digit calendar year and rejects academic-year ranges', () => {
    assert.equal(
      createPlacementRunSchema.safeParse({ academicYear: '2026' }).success,
      true
    );
    assert.equal(
      createPlacementRunSchema.safeParse({ academicYear: '2026/27' }).success,
      false
    );
  });

  describe('placement application participation validation', () => {
    it('defaults the grouped list to students with applications for the selected year', () => {
      const parsed = placementApplicationStudentGroupsQuerySchema.safeParse({
        academicYear: '2026',
      });

      assert.equal(parsed.success, true);
      if (parsed.success) {
        assert.equal(parsed.data.participation, 'APPLIED');
      }
    });

    it('accepts students without applications and requires a calendar year for summaries', () => {
      assert.equal(
        placementApplicationStudentGroupsQuerySchema.safeParse({
          academicYear: '2026',
          participation: 'NOT_APPLIED',
        }).success,
        true
      );
      assert.equal(
        placementApplicationSummaryQuerySchema.safeParse({
          academicYear: '2026',
        }).success,
        true
      );
      assert.equal(
        placementApplicationSummaryQuerySchema.safeParse({
          academicYear: '2026/27',
        }).success,
        false
      );
    });
  });
  it('only allows explicitly marking a run as failed', () => {
    assert.equal(updatePlacementRunStatusSchema.safeParse({ status: 'FAILED' }).success, true);
    assert.equal(updatePlacementRunStatusSchema.safeParse({ status: 'RUNNING' }).success, false);
  });

  it('enforces run execution, review, and rejection transitions', () => {
    assert.equal(canUpdatePlacementRunStatus('PENDING', 'RUNNING'), true);
    assert.equal(canUpdatePlacementRunStatus('COMPLETED', 'RUNNING'), false);
    assert.equal(canReviewPlacementRun('COMPLETED', 'PENDING'), true);
    assert.equal(canReviewPlacementRun('RUNNING', 'PENDING'), false);
    assert.equal(
      canDeleteRejectedPlacementRun('COMPLETED', 'REJECTED', null),
      true
    );
    assert.equal(
      canDeleteRejectedPlacementRun('COMPLETED', 'PENDING', null),
      false
    );
    assert.equal(
      canDeleteRejectedPlacementRun('FINALIZED', 'REJECTED', new Date()),
      false
    );
  });
});
