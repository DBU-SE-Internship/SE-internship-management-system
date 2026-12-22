import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  departmentHeadAppealListQuerySchema,
  updateAppealReviewSchema,
} from '../validations/appeals.validation';
import { canTransitionAppealStatus } from '../services/appeal-review-lifecycle';

describe('department head appeal review validation', () => {
  it('defaults pagination and accepts valid status, category, and search filters', () => {
    const result = departmentHeadAppealListQuerySchema.safeParse({
      status: 'UNDER_REVIEW',
      category: 'PLACEMENT',
      search: 'student',
    });

    assert.equal(result.success, true);
    if (result.success) {
      assert.equal(result.data.page, 1);
      assert.equal(result.data.limit, 10);
    }
  });

  it('requires a meaningful resolution note for final decisions', () => {
    assert.equal(
      updateAppealReviewSchema.safeParse({ status: 'RESOLVED' }).success,
      false
    );
    assert.equal(
      updateAppealReviewSchema.safeParse({
        status: 'DISMISSED',
        resolutionNote: '  No  ',
      }).success,
      false
    );
    assert.equal(
      updateAppealReviewSchema.safeParse({
        status: 'RESOLVED',
        resolutionNote: 'Reviewed and approved.',
      }).success,
      true
    );
    assert.equal(
      updateAppealReviewSchema.safeParse({ status: 'UNDER_REVIEW' }).success,
      true
    );
  });

  it('allows only forward review transitions', () => {
    assert.equal(canTransitionAppealStatus('OPEN', 'UNDER_REVIEW'), true);
    assert.equal(canTransitionAppealStatus('OPEN', 'RESOLVED'), true);
    assert.equal(canTransitionAppealStatus('UNDER_REVIEW', 'DISMISSED'), true);
    assert.equal(canTransitionAppealStatus('UNDER_REVIEW', 'UNDER_REVIEW'), false);
    assert.equal(canTransitionAppealStatus('RESOLVED', 'UNDER_REVIEW'), false);
    assert.equal(canTransitionAppealStatus('DISMISSED', 'RESOLVED'), false);
  });
});
