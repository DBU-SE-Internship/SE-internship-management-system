import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { summarizeDepartmentHeadAttendance } from '../services/attendance-management.service';
import {
  attendanceMonthlyRosterQuerySchema,
  attendanceManagementListQuerySchema,
  studentAttendanceSummaryQuerySchema,
} from '../validations/attendance-management.validation';

describe('Department Head attendance validation', () => {
  it('normalizes list defaults and accepts supported filters', () => {
    const result = attendanceManagementListQuerySchema.parse({
      page: '2',
      limit: '25',
      student: '  DBU1601  ',
      company: '  Company  ',
      from: '2026-10-01',
      to: '2026-10-31',
      status: 'ABSENT',
    });

    assert.deepEqual(result, {
      page: 2,
      limit: 25,
      order: 'desc',
      student: 'DBU1601',
      company: 'Company',
      from: '2026-10-01',
      to: '2026-10-31',
      status: 'ABSENT',
    });
  });

  it('rejects invalid calendar dates and reversed date ranges', () => {
    assert.throws(() =>
      attendanceManagementListQuerySchema.parse({ date: '2026-02-30' })
    );
    assert.throws(() =>
      studentAttendanceSummaryQuerySchema.parse({
        from: '2026-10-02',
        to: '2026-10-01',
      })
    );
  });

  it('accepts a calendar month and rejects invalid month values', () => {
    assert.deepEqual(
      attendanceMonthlyRosterQuerySchema.parse({
        month: '2026-12',
        search: '  DBU1601  ',
      }),
      { month: '2026-12', search: 'DBU1601' }
    );
    assert.throws(() =>
      attendanceMonthlyRosterQuerySchema.parse({ month: '2026-13' })
    );
    assert.throws(() =>
      attendanceMonthlyRosterQuerySchema.parse({ month: '2026-00' })
    );
  });
});

describe('Department Head attendance summaries', () => {
  it('uses the supervisor attendance contract for effective attendance rate', () => {
    const summary = summarizeDepartmentHeadAttendance([
      { date: new Date('2026-10-01T00:00:00.000Z'), status: 'PRESENT' },
      { date: new Date('2026-10-02T00:00:00.000Z'), status: 'ABSENT' },
      { date: new Date('2026-10-03T00:00:00.000Z'), status: 'LATE' },
      { date: new Date('2026-10-04T00:00:00.000Z'), status: 'EXCUSED' },
    ]);

    assert.deepEqual(summary, {
      totalRecords: 4,
      presentDays: 1,
      absentDays: 1,
      lateDays: 1,
      excusedDays: 1,
      effectiveAttendedDays: 2.5,
      attendanceRate: 62.5,
    });
  });

  it('returns zero totals when a student has no attendance records', () => {
    assert.deepEqual(summarizeDepartmentHeadAttendance([]), {
      totalRecords: 0,
      presentDays: 0,
      absentDays: 0,
      lateDays: 0,
      excusedDays: 0,
      effectiveAttendedDays: 0,
      attendanceRate: 0,
    });
  });
});
