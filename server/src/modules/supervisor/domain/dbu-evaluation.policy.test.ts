import assert from 'node:assert/strict';
import test from 'node:test';
import { AppError } from '../../../shared/utils/AppError';
import {
  monthlyEvaluationActionSchema,
  monthlyEvaluationParamsSchema,
} from '../validations/evaluations.validation';
import {
  DBU_EVALUATION_CRITERIA,
  EMPTY_DBU_SCORES,
  aggregateDbuMonthlyEvaluations,
  buildEmptyMonthlyEvaluations,
  computeDbuRubricTotals,
} from './dbu-evaluation.policy';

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
