import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { departmentHeadReportQuerySchema } from '../validations/reports.validation';

describe('Department Head report query validation', () => {
  it('accepts a supported report status and bounded pagination', () => {
    const result = departmentHeadReportQuerySchema.parse({
      reportType: 'APPLICATIONS',
      page: '2',
      limit: '50',
      status: 'APPROVED',
      academicYear: '2018',
      from: '2026-01-01',
      to: '2026-12-31',
    });

    assert.equal(result.page, 2);
    assert.equal(result.limit, 50);
    assert.equal(result.status, 'APPROVED');
  });

  it('rejects a status that does not belong to the selected report', () => {
    const result = departmentHeadReportQuerySchema.safeParse({
      reportType: 'PLACEMENTS',
      status: 'PRESENT',
    });

    assert.equal(result.success, false);
  });

  it('rejects inverted date ranges and oversized page limits', () => {
    assert.equal(
      departmentHeadReportQuerySchema.safeParse({
        reportType: 'ATTENDANCE',
        from: '2026-12-31',
        to: '2026-01-01',
      }).success,
      false
    );
    assert.equal(
      departmentHeadReportQuerySchema.safeParse({
        reportType: 'PLACEMENTS',
        limit: '101',
      }).success,
      false
    );
  });
});
