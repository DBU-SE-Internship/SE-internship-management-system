import assert from 'node:assert/strict';
import test from 'node:test';
import { AppError } from '../../../shared/utils/AppError';
import { recordAttendanceSchema } from '../validations/attendance.validation';
import { supervisorAttendanceEventBus } from './attendance.events';
import { ATTENDANCE_POLICY } from './attendance.policy';
import type { AttendanceWarningEventPayload } from '../types/attendance.types';

test('ATTENDANCE_POLICY enforces valid calendar dates and rejects future dates', () => {
  ATTENDANCE_POLICY.assertValidAttendanceDate('2026-12-01', '2026-12-07');

  assert.throws(
    () => ATTENDANCE_POLICY.assertValidAttendanceDate('2026-02-30', '2026-12-07'),
    (err: unknown) => err instanceof AppError && err.statusCode === 422
  );

  assert.throws(
    () => ATTENDANCE_POLICY.assertValidAttendanceDate('2026-12-10', '2026-12-07'),
    (err: unknown) => err instanceof AppError && err.statusCode === 422
  );
});

test('ATTENDANCE_POLICY strictly counts ABSENT >= 5 and excludes LATE and EXCUSED', () => {
  const fourAbsentPlusLateAndExcused = [
    { date: '2026-11-23', status: 'ABSENT' as const },
    { date: '2026-11-24', status: 'ABSENT' as const },
    { date: '2026-11-25', status: 'ABSENT' as const },
    { date: '2026-11-26', status: 'ABSENT' as const },
    { date: '2026-11-27', status: 'LATE' as const },
    { date: '2026-11-28', status: 'LATE' as const },
    { date: '2026-11-30', status: 'EXCUSED' as const },
    { date: '2026-12-01', status: 'PRESENT' as const },
  ];

  const below = ATTENDANCE_POLICY.summarize(fourAbsentPlusLateAndExcused);
  assert.equal(below.absentDays, 4);
  assert.equal(below.lateDays, 2);
  assert.equal(below.excusedDays, 1);
  assert.equal(below.presentDays, 1);
  assert.equal(below.absenceThresholdReached, false);
  assert.equal(below.remainingBeforeThreshold, 1);
  assert.equal(below.weeklySummaries.length, 2);
  assert.equal(below.monthlySummaries.length, 2);

  const reached = ATTENDANCE_POLICY.summarize([
    ...fourAbsentPlusLateAndExcused,
    { date: '2026-12-02', status: 'ABSENT' as const },
  ]);
  assert.equal(reached.absentDays, 5);
  assert.equal(reached.absenceThresholdReached, true);
  assert.equal(reached.remainingBeforeThreshold, 0);
});

test('ATTENDANCE_POLICY blocks mutations on SUBMITTED evaluation or COMPLETED placements', () => {
  ATTENDANCE_POLICY.assertMutable('ACTIVE', 'DRAFT');

  assert.throws(
    () => ATTENDANCE_POLICY.assertMutable('ACTIVE', 'SUBMITTED'),
    (err: unknown) => err instanceof AppError && err.statusCode === 409
  );

  assert.throws(
    () => ATTENDANCE_POLICY.assertMutable('COMPLETED', 'DRAFT'),
    (err: unknown) => err instanceof AppError && err.statusCode === 409
  );
});

test('recordAttendanceSchema supports single/batch inputs and prevents duplicate students per date', () => {
  const single = recordAttendanceSchema.parse({
    studentId: 'stu-01',
    date: '2026-12-07',
    status: 'PRESENT',
    remark: 'On time',
  });
  assert.equal(single.entries.length, 1);
  assert.equal(single.entries[0]?.studentId, 'stu-01');

  assert.throws(() =>
    recordAttendanceSchema.parse({
      date: '2026-12-07',
      entries: [
        { studentId: 'stu-01', status: 'PRESENT' },
        { studentId: 'stu-01', status: 'ABSENT' },
      ],
    })
  );
});

test('supervisorAttendanceEventBus notifies subscribed observers on 5-day warning', () => {
  const received: AttendanceWarningEventPayload[] = [];
  const unsubscribe = supervisorAttendanceEventBus.subscribe((event) => {
    received.push(event);
  });

  try {
    supervisorAttendanceEventBus.emit({
      eventType: 'ATTENDANCE_WARNING_5_ABSENT',
      placementId: 'plc-1',
      supervisorId: 'sup-1',
      studentId: 'stu-1',
      studentName: 'Abebe Bikila',
      studentIdentifier: 'UGR/1401/14',
      advisorId: 'adv-1',
      date: '2026-12-07',
      status: 'ABSENT',
      totalAbsentDays: 5,
      threshold: 5,
      crossedThresholdNow: true,
      occurredAt: '2026-12-07T10:00:00.000Z',
    });

    assert.equal(received.length, 1);
    assert.equal(received[0]?.eventType, 'ATTENDANCE_WARNING_5_ABSENT');
    assert.equal(received[0]?.totalAbsentDays, 5);
  } finally {
    unsubscribe();
  }
});
