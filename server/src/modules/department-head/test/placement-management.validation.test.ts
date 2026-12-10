import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createPlacementRunSchema,
  placementApplicationStudentGroupsQuerySchema,
  placementApplicationSummaryQuerySchema,
  updatePlacementRunStatusSchema,
} from '../validations/placement-management.validation';
import {
  canDeletePlacementRun,
  canReviewPlacementRun,
  canUpdatePlacementRunStatus,
} from '../services/placement-run-lifecycle';
import { addCalendarMonths } from '../services/placement-runs.service';
import { getManualPlacementDates } from '../services/student-placement-adjustments.service';
import { applicationIdForFinalizedPlacement } from '../services/placement-run-reversal';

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

  it('uses the four-month period for a first manual placement and preserves existing dates on reassignment', () => {
    const assignedAt = new Date('2027-10-31T12:00:00.000Z');
    const initialDates = getManualPlacementDates(null, assignedAt);
    assert.equal(initialDates.startDate.toISOString(), assignedAt.toISOString());
    assert.equal(
      initialDates.endDate.toISOString(),
      '2028-02-29T12:00:00.000Z'
    );

    const previousDates = {
      startDate: new Date('2027-02-01T00:00:00.000Z'),
      endDate: new Date('2027-06-01T00:00:00.000Z'),
    };
    assert.deepEqual(
      getManualPlacementDates(previousDates, assignedAt),
      previousDates
    );
  });

  it('does not reuse a unique application link when a historical placement already owns it', () => {
    const history = new Set(['application-1']);
    assert.equal(
      applicationIdForFinalizedPlacement('application-1', history),
      null
    );
    assert.equal(
      applicationIdForFinalizedPlacement('application-2', history),
      'application-2'
    );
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
    assert.equal(canDeletePlacementRun('PENDING'), true);
    assert.equal(canDeletePlacementRun('RUNNING'), true);
    assert.equal(canDeletePlacementRun('COMPLETED'), true);
    assert.equal(canDeletePlacementRun('FAILED'), true);
    assert.equal(canDeletePlacementRun('FINALIZED'), false);
  });
});
