import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { canStudentAccessApplicationCycle } from '../../../shared/utils/internship-application-cycle';

describe('student application-cycle access policy', () => {
  it('allows access only when the cycle is open and the exact batch is eligible', () => {
    assert.equal(canStudentAccessApplicationCycle(true, '2018', ['2018']), true);
    assert.equal(canStudentAccessApplicationCycle(false, '2018', ['2018']), false);
    assert.equal(canStudentAccessApplicationCycle(true, '2019', ['2018']), false);
    assert.equal(canStudentAccessApplicationCycle(true, null, ['2018']), false);
  });
});
