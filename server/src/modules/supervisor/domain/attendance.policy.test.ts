import assert from 'node:assert/strict';
import test from 'node:test';
import { AppError } from '../../../shared/utils/AppError';
import {
  monthlyAttendanceSheetQuerySchema,
  monthlyMatrixQuerySchema,
  recordAttendanceSchema,
} from '../validations/attendance.validation';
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
  assert.equal(reached.absenceFailureReached, false);
  assert.equal(reached.absenceStatus, 'WARNING');
  assert.equal(reached.remainingBeforeThreshold, 0);

  const exceeded = ATTENDANCE_POLICY.summarize([
    ...fourAbsentPlusLateAndExcused,
    { date: '2026-12-02', status: 'ABSENT' as const },
    { date: '2026-12-03', status: 'ABSENT' as const },
  ]);
  assert.equal(exceeded.absentDays, 6);
  assert.equal(exceeded.absenceThresholdReached, true);
  assert.equal(exceeded.absenceFailureReached, true);
  assert.equal(exceeded.absenceStatus, 'FAIL');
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
      absenceFailureReached: false,
      absenceStatus: 'WARNING',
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

test('ATTENDANCE_POLICY enforces Monday-Friday working days and placement date bounds', () => {
  assert.equal(ATTENDANCE_POLICY.isWorkingDay('2026-09-02'), true); // Wed
  assert.equal(ATTENDANCE_POLICY.isWorkingDay('2026-09-05'), false); // Sat
  assert.equal(ATTENDANCE_POLICY.isWorkingDay('2026-09-06'), false); // Sun

  assert.throws(
    () => ATTENDANCE_POLICY.assertWorkingDay('2026-09-05'),
    (err: unknown) => err instanceof AppError && err.statusCode === 422
  );
  assert.throws(
    () =>
      ATTENDANCE_POLICY.assertWithinPlacementPeriod(
        '2026-09-01',
        '2026-09-02',
        '2026-12-22'
      ),
    (err: unknown) => err instanceof AppError && err.statusCode === 422
  );
});

test('ATTENDANCE_POLICY.buildDbuMonthlyGrid builds 4-week 7-day periods from placement startDate with Mon-Fri slots', () => {
  // Starts Wednesday 2026-09-02 -> Period 1 is 2026-09-02..2026-09-29, Period 2 starts 2026-09-30
  const period1 = ATTENDANCE_POLICY.buildDbuMonthlyGrid(
    '2026-09-02',
    '2026-12-22',
    [
      { id: '1', date: '2026-09-02', status: 'PRESENT', remark: null },
      { id: '2', date: '2026-09-07', status: 'ABSENT', remark: null },
      {
        id: '3',
        date: '2026-09-08',
        status: 'EXCUSED',
        remark: 'Doctor certificate verified',
      },
      // Saturday record should be ignored as non-working day
      { id: '4', date: '2026-09-05', status: 'ABSENT', remark: null },
      // Next period record belongs to Period 2, not Period 1
      { id: '5', date: '2026-09-30', status: 'ABSENT', remark: null },
    ],
    { period: 1, referenceTodayIso: '2026-09-29' }
  );

  assert.equal(period1.periodNumber, 1);
  assert.equal(period1.periodStartDate, '2026-09-02');
  assert.equal(period1.periodEndDate, '2026-09-29');
  assert.equal(period1.nextPeriodStartDate, '2026-09-30');
  assert.equal(period1.isPeriodComplete, true);
  assert.equal(period1.weeks.length, 4);
  // Week 1 (2026-09-02..2026-09-08): Wed, Thu, Fri, Mon, Tue
  assert.equal(period1.weeks[0]?.wednesday.date, '2026-09-02');
  assert.equal(period1.weeks[0]?.wednesday.status, 'PRESENT');
  assert.equal(period1.weeks[0]?.monday.date, '2026-09-07');
  assert.equal(period1.weeks[0]?.monday.status, 'ABSENT');
  assert.equal(period1.weeks[0]?.tuesday.date, '2026-09-08');
  assert.equal(period1.weeks[0]?.tuesday.status, 'EXCUSED');
  assert.equal(period1.totalAbsentInMonth, 1);
  assert.equal(period1.totalPresentInMonth, 1);
  assert.equal(period1.totalExcusedInMonth, 1);

  const period2 = ATTENDANCE_POLICY.buildDbuMonthlyGrid(
    '2026-09-02',
    '2026-12-22',
    [{ id: '5', date: '2026-09-30', status: 'ABSENT', remark: null }],
    { period: 2, referenceTodayIso: '2026-10-10' }
  );
  assert.equal(period2.periodNumber, 2);
  assert.equal(period2.periodStartDate, '2026-09-30');
  assert.equal(period2.periodEndDate, '2026-10-27');
  assert.equal(period2.nextPeriodStartDate, '2026-10-28');
  assert.equal(period2.isPeriodComplete, false);
  assert.equal(period2.weeks.length, 4);
  assert.equal(period2.weeks[0]?.wednesday.date, '2026-09-30');
  assert.equal(period2.totalAbsentInMonth, 1);

  assert.equal(
    monthlyAttendanceSheetQuerySchema.safeParse({
      studentId: 'stu-1',
      period: 1,
    }).success,
    true
  );
  assert.equal(
    monthlyAttendanceSheetQuerySchema.safeParse({
      studentId: 'stu-1',
      month: '2026-13',
    }).success,
    false
  );

  const matrixCols = ATTENDANCE_POLICY.buildMonthWeekdayColumns('2026-09');
  assert.equal(matrixCols.monthLabel, 'September 2026');
  assert.equal(matrixCols.days[0]?.date, '2026-09-01');
  assert.equal(matrixCols.days[0]?.dayLabel, 'Tue');
  assert.equal(matrixCols.days[0]?.displayDate, '01/09/2026');
  assert.equal(matrixCols.days.length, 22);
  assert.equal(
    monthlyMatrixQuerySchema.safeParse({ month: '2026-09', status: 'ABSENT' })
      .success,
    true
  );
});
