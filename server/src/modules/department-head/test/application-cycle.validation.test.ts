import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { updateInternshipApplicationCycleSchema } from '../validations/application-cycle.validation';

describe('internship application cycle settings validation', () => {
  it('accepts a closed cycle with no eligible batches', () => {
    assert.equal(
      updateInternshipApplicationCycleSchema.safeParse({
        isOpen: false,
        eligibleBatches: [],
      }).success,
      true
    );
  });

  it('requires an eligible batch before opening the cycle', () => {
    const result = updateInternshipApplicationCycleSchema.safeParse({
      isOpen: true,
      eligibleBatches: [],
    });

    assert.equal(result.success, false);
  });

  it('rejects duplicate or multiple batch selections', () => {
    const result = updateInternshipApplicationCycleSchema.safeParse({
      isOpen: true,
      eligibleBatches: ['2018', ' 2018 '],
    });

    assert.equal(result.success, false);
  });
});
