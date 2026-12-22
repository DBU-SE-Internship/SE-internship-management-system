import assert from 'node:assert/strict';
import test from 'node:test';
import { AppError } from '../../../shared/utils/AppError';
import {
  listDepartmentHeadMonthlyReportsQuerySchema,
  monthlyEvaluationActionSchema,
  monthlyEvaluationParamsSchema,
  parseStoredAttendanceSnapshot,
  parseStoredDbuScores,
  parseStoredDigitalSignature,
} from '../validations/evaluations.validation';
import {
  DBU_EVALUATION_CRITERIA,
  EMPTY_DBU_SCORES,
  aggregateDbuMonthlyEvaluations,
  buildEmptyMonthlyEvaluations,
  buildMonthlyAttendanceSnapshot,
  computeDbuRubricTotals,
} from './dbu-evaluation.policy';
import { buildCombinedMonthlyReportPdf } from './monthly-report.pdf';

test('DBU_EVALUATION_CRITERIA weights total exactly 100% (25% + 25% + 50%)', () => {
  const sumByCategory = (cat: string) =>
    DBU_EVALUATION_CRITERIA.filter((c) => c.category === cat).reduce(
      (acc, c) => acc + c.maxWeight,
      0
    );

  assert.equal(DBU_EVALUATION_CRITERIA.length, 14);
  assert.equal(sumByCategory('GENERAL_PERFORMANCE'), 25);
  assert.equal(sumByCategory('PERSONAL_SKILLS'), 25);
  assert.equal(sumByCategory('PROFESSIONAL_SKILLS'), 50);
});

test('computeDbuRubricTotals calculates section subtotals and rejects out-of-range scores', () => {
  const totals = computeDbuRubricTotals({
    ethicalBehavior: 4.5,
    reliability: 4,
    dedication: 5,
    effectiveCommunication: 4.5,
    teamCooperation: 4,
    professionalTools: 4,
    taskCompletion: 5,
    problemSolving: 4.5,
    professionalDevelopment: 4,
    innovationAwareness: 3.5,
    technicalSkills: 4.5,
    organizationalSkills: 4,
    timelyProjectDelivery: 13.5,
    projectQuality: 22,
  });

  assert.equal(totals.generalSubtotal, 22);
  assert.equal(totals.personalSubtotal, 21);
  assert.equal(totals.professionalSubtotal, 44);
  assert.equal(totals.totalPercentage, 87);

  assert.throws(
    () =>
      computeDbuRubricTotals({
        ...EMPTY_DBU_SCORES,
        timelyProjectDelivery: 16,
      }),
    (err: unknown) => err instanceof AppError && err.statusCode === 422
  );
});

test('aggregateDbuMonthlyEvaluations averages submitted months and computes task/attendance suggestions', () => {
  const months = buildEmptyMonthlyEvaluations();
  months[0] = {
    ...months[0],
    status: 'SUBMITTED',
    generalSubtotal: 20,
    personalSubtotal: 22,
    professionalSubtotal: 40,
    totalPercentage: 82,
  };
  months[1] = {
    ...months[1],
    status: 'SUBMITTED',
    generalSubtotal: 24,
    personalSubtotal: 24,
    professionalSubtotal: 46,
    totalPercentage: 94,
  };
  months[2] = {
    ...months[2],
    status: 'DRAFT',
    generalSubtotal: 10,
    personalSubtotal: 10,
    professionalSubtotal: 10,
    totalPercentage: 30,
  };

  const summary = aggregateDbuMonthlyEvaluations(
    months,
    [
      {
        id: 't-1',
        placementId: 'p-1',
        supervisorId: 's-1',
        studentId: 'stu-1',
        studentName: 'Student',
        studentIdentifier: 'DBU-1',
        taskType: 'PROJECT',
        projectName: 'Core',
        title: 'API',
        instructions: 'Build',
        maxScore: 50,
        awardedScore: 45,
        dueDate: null,
        attachmentName: null,
        attachmentUrl: null,
        attachmentMimeType: null,
        attachmentSizeBytes: null,
        status: 'REVIEWED',
        createdAt: '2026-08-01T00:00:00.000Z',
        updatedAt: '2026-08-02T00:00:00.000Z',
        cancelledAt: null,
        cancelReason: null,
      },
    ],
    [
      {
        id: 'a-1',
        placementId: 'p-1',
        supervisorId: 's-1',
        date: '2026-08-01',
        status: 'PRESENT',
        remark: null,
      },
    ]
  );

  assert.equal(summary.monthsStartedCount, 3);
  assert.equal(summary.monthsSubmittedCount, 2);
  assert.equal(summary.generalPerformanceAvg, 22);
  assert.equal(summary.personalSkillsAvg, 23);
  assert.equal(summary.professionalSkillsAvg, 43);
  assert.equal(summary.overallPercentage, 88);
  assert.equal(summary.suggestedScores.reliability, 5);
  assert.equal(summary.suggestedScores.projectQuality, 22.5);
});

test('monthly evaluation validation schemas enforce month range 1-4 and criterion limits', () => {
  assert.equal(
    monthlyEvaluationParamsSchema.safeParse({
      studentId: 'stu-1',
      monthNumber: '1',
    }).success,
    true
  );
  assert.equal(
    monthlyEvaluationParamsSchema.safeParse({
      studentId: 'stu-1',
      monthNumber: '5',
    }).success,
    false
  );

  assert.equal(
    monthlyEvaluationActionSchema.safeParse({
      monthLabel: 'Month 1',
      scores: { ...EMPTY_DBU_SCORES, projectQuality: 25 },
    }).success,
    true
  );

  assert.equal(
    monthlyEvaluationActionSchema.safeParse({
      scores: { ...EMPTY_DBU_SCORES, organizationalSkills: 6 },
    }).success,
    false
  );
});

test('buildMonthlyAttendanceSnapshot builds 4-week Mon-Fri snapshot and tracks cumulative absences', () => {
  const snapshot = buildMonthlyAttendanceSnapshot(
    '2026-09-01',
    '2026-12-21',
    [
      {
        id: 'a-1',
        placementId: 'p-1',
        supervisorId: 's-1',
        date: '2026-09-01',
        status: 'PRESENT',
        remark: null,
      },
      {
        id: 'a-2',
        placementId: 'p-1',
        supervisorId: 's-1',
        date: '2026-09-02',
        status: 'ABSENT',
        remark: 'Unexcused',
      },
      {
        id: 'a-3',
        placementId: 'p-1',
        supervisorId: 's-1',
        date: '2026-10-05',
        status: 'ABSENT',
        remark: 'Month 2 absence',
      },
    ],
    1,
    '2026-09-29'
  );

  assert.equal(snapshot.periodNumber, 1);
  assert.equal(snapshot.periodStartDate, '2026-09-01');
  assert.equal(snapshot.periodEndDate, '2026-09-28');
  assert.equal(snapshot.isPeriodComplete, true);
  assert.equal(snapshot.weeks.length, 4);
  assert.equal(snapshot.totalPresentInMonth, 1);
  assert.equal(snapshot.totalAbsentInMonth, 1);
  assert.equal(snapshot.cumulativeAbsentDays, 2);
  assert.equal(snapshot.absenceStatus, 'NORMAL');

  const shortPlacementMonth3 = buildMonthlyAttendanceSnapshot(
    '2026-09-01',
    '2026-09-20',
    [],
    3,
    '2026-09-29'
  );
  assert.equal(shortPlacementMonth3.weeks.length, 0);
  assert.equal(shortPlacementMonth3.isPeriodComplete, false);
});

test('listDepartmentHeadMonthlyReportsQuerySchema validates filter query inputs', () => {
  const valid = listDepartmentHeadMonthlyReportsQuerySchema.safeParse({
    page: '1',
    limit: '10',
    monthNumber: '2',
    search: 'Abebe',
  });
  assert.equal(valid.success, true);

  const invalidMonth = listDepartmentHeadMonthlyReportsQuerySchema.safeParse({
    monthNumber: '5',
  });
  assert.equal(invalidMonth.success, false);
});

test('buildCombinedMonthlyReportPdf creates valid PDF-1.4 with dynamic xref offsets and signature', () => {
  const snapshot = buildMonthlyAttendanceSnapshot(
    '2026-09-01',
    '2026-12-21',
    [
      {
        id: 'a-1',
        placementId: 'p-1',
        supervisorId: 's-1',
        date: '2026-09-01',
        status: 'PRESENT',
        remark: null,
      },
      {
        id: 'a-2',
        placementId: 'p-1',
        supervisorId: 's-1',
        date: '2026-09-02',
        status: 'ABSENT',
        remark: null,
      },
    ],
    1,
    '2026-09-29'
  );

  const month = buildEmptyMonthlyEvaluations()[0];
  month.status = 'SUBMITTED';
  month.generalSubtotal = 22;
  month.personalSubtotal = 21;
  month.professionalSubtotal = 44;
  month.totalPercentage = 87;
  month.submittedAt = '2026-09-29T10:00:00.000Z';

  const result = buildCombinedMonthlyReportPdf({
    studentName: 'Sara Mekonnen',
    studentIdentifier: 'UGR/1428/14',
    studentDepartment: 'Software Engineering',
    academicYear: '2026/27',
    companyName: 'Ethio Telecom',
    supervisorName: 'Dawit Tadesse',
    monthNumber: 1,
    evaluation: month,
    attendanceSheet: snapshot,
    digitalSignature: {
      signedByName: 'Dawit Tadesse',
      signedByIdentifier: 'SUP-01-170000',
      signedAt: '2026-09-29T10:00:00.000Z',
    },
  });

  const text = result.buffer.toString('latin1');
  assert.ok(text.startsWith('%PDF-1.4\n'));
  assert.ok(text.trimEnd().endsWith('%%EOF'));
  assert.ok(text.includes('Present'));
  assert.ok(text.includes('Absent'));
  assert.ok(text.includes('87.00%'));
  assert.ok(text.includes('Late: 0  |  Excused: 0  |  Cumulative Absences: 1'));
  assert.ok(!text.includes('/5 (NORMAL)'));
  assert.ok(text.includes('STUDENT INFORMATION'));
  assert.ok(text.includes('COMPANY / ORGANIZATION'));
  assert.ok(text.includes('SUPERVISOR INFORMATION'));
  assert.ok(!text.includes('Digitally Signed By:'));
  assert.ok(!text.includes('Submitted Timestamp:'));

  // Verify xref table byte offsets resolve exact PDF objects
  const xrefMatch = /xref\n0 7\n0000000000 65535 f \n((?:\d{10} 00000 n \n){6})/.exec(
    text
  );
  assert.ok(xrefMatch, 'Expected valid xref entry table');
  const offsets = xrefMatch[1]
    .trim()
    .split('\n')
    .map((line) => Number(line.slice(0, 10)));
  offsets.forEach((offset, index) => {
    assert.ok(
      text.slice(offset, offset + 10).startsWith(`${index + 1} 0 obj`),
      `Object ${index + 1} offset mismatch`
    );
  });
});

test('monthlyEvaluationActionSchema validates optional signatureName length', () => {
  assert.equal(
    monthlyEvaluationActionSchema.safeParse({
      signatureName: 'Dawit Tadesse',
      scores: { ...EMPTY_DBU_SCORES },
    }).success,
    true
  );
  assert.equal(
    monthlyEvaluationActionSchema.safeParse({
      signatureName: 'A',
      scores: { ...EMPTY_DBU_SCORES },
    }).success,
    false
  );
});

test('read-side Zod parsers safely normalize valid and malformed monthly JSON payloads', () => {
  const validScores = { ...EMPTY_DBU_SCORES, ethicalBehavior: 4.5, projectQuality: 22 };
  assert.deepEqual(parseStoredDbuScores(validScores), validScores);
  assert.deepEqual(
    parseStoredDbuScores({ ethicalBehavior: 999 }),
    EMPTY_DBU_SCORES
  );
  assert.deepEqual(
    parseStoredDbuScores({ ethicalBehavior: 4 }),
    { ...EMPTY_DBU_SCORES, ethicalBehavior: 4 }
  );

  assert.deepEqual(
    parseStoredDigitalSignature({
      signedByName: 'Dawit Tadesse',
      signedByIdentifier: 'SUP-01',
      signedAt: '2026-12-21T10:00:00.000Z',
    }),
    {
      signedByName: 'Dawit Tadesse',
      signedByIdentifier: 'SUP-01',
      signedAt: '2026-12-21T10:00:00.000Z',
    }
  );
  assert.equal(parseStoredDigitalSignature({ signedByName: 123 }), null);

  assert.equal(parseStoredAttendanceSnapshot({ periodNumber: 99 }), null);
  const validSnapshot = buildMonthlyAttendanceSnapshot(
    '2026-11-01',
    '2027-02-28',
    [],
    1,
    '2026-12-01'
  );
  assert.deepEqual(parseStoredAttendanceSnapshot(validSnapshot), validSnapshot);
});
