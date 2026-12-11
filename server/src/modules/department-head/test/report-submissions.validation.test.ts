import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  reportSubmissionParamsSchema,
  reportSubmissionsArchiveQuerySchema,
  reportSubmissionsQuerySchema,
} from '../validations/report-submissions.validation';

describe('Department Head report submissions validation', () => {
  it('defaults pagination and source for mentor submissions', () => {
    const result = reportSubmissionsQuerySchema.parse({});

    assert.equal(result.source, 'MENTOR');
    assert.equal(result.page, 1);
    assert.equal(result.limit, 20);
  });

  it('accepts a bounded student search and supervisor source', () => {
    const result = reportSubmissionsQuerySchema.parse({
      source: 'SUPERVISOR',
      search: 'DBU1601321',
      academicYear: '2026/27',
      mentorId: 'mentor-id',
      page: '2',
      limit: '50',
    });

    assert.equal(result.source, 'SUPERVISOR');
    assert.equal(result.search, 'DBU1601321');
    assert.equal(result.academicYear, '2026/27');
    assert.equal(result.mentorId, 'mentor-id');
    assert.equal(result.page, 2);
    assert.equal(result.limit, 50);
  });

  it('rejects invalid sources, oversized page limits, and empty report IDs', () => {
    assert.equal(
      reportSubmissionsQuerySchema.safeParse({ source: 'STUDENT' }).success,
      false
    );
    assert.equal(
      reportSubmissionsQuerySchema.safeParse({ limit: '101' }).success,
      false
    );
    assert.equal(
      reportSubmissionParamsSchema.safeParse({ reportId: '' }).success,
      false
    );
    assert.equal(
      reportSubmissionsArchiveQuerySchema.safeParse({}).success,
      false
    );
    assert.equal(
      reportSubmissionsArchiveQuerySchema.safeParse({
        academicYear: '2026/27',
        mentorId: 'mentor-id',
      }).success,
      true
    );
  });
});
