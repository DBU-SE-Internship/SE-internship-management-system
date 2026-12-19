import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { generatePlacementMatching } from '../services/placement-matching.engine';
import {
  buildPlacementRunReversalPlan,
  parseFinalizedResults,
  type ReversalApplicationLink,
  type ReversalPlacementRecord,
} from '../services/placement-run-reversal';

const generatedAt = '2026-02-01T10:00:00.000Z';
const finalizedAt = '2026-03-01T10:00:00.000Z';
const placementEndDate = '2026-07-01T10:00:00.000Z';

const matchingResult = generatePlacementMatching({
  academicYear: '2026',
  generatedAt,
  applications: [
    {
      candidateId: 'application-1',
      applicationId: 'application-1',
      student: {
        userId: 'student-1',
        userUpdatedAt: generatedAt,
        studentId: 'student-number-1',
        fullName: 'Student One',
        email: 'student@example.test',
        role: 'STUDENT',
        portalType: 'INSIDER',
        accountStatus: 'ACTIVE',
        profileAvailable: true,
        profileUpdatedAt: generatedAt,
        gender: 'FEMALE',
        enrollmentStatus: 'ACTIVE',
        cgpa: 4,
        department: 'Engineering',
        program: 'Software Engineering',
        batch: '2022',
      },
      capacityId: 'capacity-1',
      preferenceRank: 1,
      preferredPosition: 'Developer',
      preferredLocation: 'Addis Ababa',
      skills: ['TypeScript'],
      status: 'PENDING',
      createdAt: generatedAt,
      updatedAt: generatedAt,
    },
  ],
  opportunities: [
    {
      capacityId: 'capacity-1',
      title: 'Software Intern',
      companyId: 'company-1',
      companyName: 'Company One',
      companyStatus: 'ACTIVE',
      academicYear: '2026',
      status: 'APPROVED',
      totalSlots: 1,
      remainingSlots: 1,
      maleCapacity: null,
      femaleCapacity: null,
      minimumGpa: null,
      requiredSkills: ['TypeScript'],
      applicationDeadline: '2099-12-31T23:59:59.000Z',
      location: 'Addis Ababa',
      capacityUpdatedAt: generatedAt,
      companyUpdatedAt: generatedAt,
      genderUsage: {
        known: true,
        maleUsed: 0,
        femaleUsed: 0,
        reasons: [],
      },
    },
  ],
  existingPlacementStudentIds: new Set(),
});

const run = {
  academicYear: '2026',
  status: 'FINALIZED' as const,
  reviewStatus: 'APPROVED' as const,
  finalizedAt: new Date(finalizedAt),
  finalizedById: 'department-head-1',
};

function finalizedResults(
  placementId = 'placement-1',
  applicationId: string | null = 'application-1'
) {
  return parseFinalizedResults({
    matchingResult,
    finalizedAt,
    placements: [
      {
        applicationId: applicationId ?? 'application-1',
        placementId,
        startDate: finalizedAt,
        endDate: placementEndDate,
      },
    ],
  });
}

function placementRecord(
  overrides: Partial<ReversalPlacementRecord> = {}
): ReversalPlacementRecord {
  return {
    id: 'placement-1',
    studentId: 'student-1',
    companyId: 'company-1',
    capacityId: 'capacity-1',
    applicationId: 'application-1',
    academicYear: '2026',
    startDate: new Date(finalizedAt),
    endDate: new Date(placementEndDate),
    status: 'ASSIGNED',
    assignedById: 'department-head-1',
    ...overrides,
  };
}

describe('placement run reversal planning', () => {
  it('terminates only the matching active placement and restores one capacity slot', () => {
    const plan = buildPlacementRunReversalPlan(
      run,
      finalizedResults(),
      [placementRecord()],
      [
        {
          id: 'placement-1',
          studentId: 'student-1',
          applicationId: 'application-1',
        },
      ]
    );

    assert.deepEqual(plan.placementIdsToTerminate, ['placement-1']);
    assert.equal(plan.capacitySlotsToRestore.get('capacity-1'), 1);
  });

  it('does not restore capacity for a placement already terminated elsewhere', () => {
    const plan = buildPlacementRunReversalPlan(
      run,
      finalizedResults(),
      [placementRecord({ status: 'TERMINATED' })],
      [
        {
          id: 'placement-1',
          studentId: 'student-1',
          applicationId: 'application-1',
        },
      ]
    );

    assert.deepEqual(plan.placementIdsToTerminate, []);
    assert.equal(plan.capacitySlotsToRestore.size, 0);
  });

  it('accepts a repeat allocation with no application link only when its history is present', () => {
    const result = buildPlacementRunReversalPlan(
      run,
      finalizedResults('placement-2', null),
      [placementRecord({ id: 'placement-2', applicationId: null })],
      [
        {
          id: 'placement-1',
          studentId: 'student-1',
          applicationId: 'application-1',
        },
        { id: 'placement-2', studentId: 'student-1', applicationId: null },
      ]
    );

    assert.deepEqual(result.placementIdsToTerminate, ['placement-2']);
  });

  it('reverses a placement made for a non-applicant without requiring application history', () => {
    const application = matchingResult.applications[0];
    const nonApplicantMatchingResult = {
      ...matchingResult,
      applications: [
        {
          ...application,
          candidateId: 'non-applicant:student-1:capacity-1',
          applicationId: null,
          applicationStatus: 'NOT_SUBMITTED' as const,
          preferenceRank: 5,
          preferredPosition: null,
          preferredLocation: '',
          skills: [],
          sourceSnapshot: {
            ...application.sourceSnapshot,
            applicationUpdatedAt: null,
          },
          score: {
            ...application.score,
            skillMatchScore: 0,
            locationMatchScore: 0,
            finalScore: 0,
          },
        },
      ],
    };
    const finalized = parseFinalizedResults({
      matchingResult: nonApplicantMatchingResult,
      finalizedAt,
      placements: [
        {
          candidateId: 'non-applicant:student-1:capacity-1',
          applicationId: null,
          sourceKind: 'NON_APPLICANT',
          placementId: 'placement-no-app',
          startDate: finalizedAt,
          endDate: placementEndDate,
        },
      ],
    });

    const result = buildPlacementRunReversalPlan(
      run,
      finalized,
      [
        placementRecord({
          id: 'placement-no-app',
          applicationId: null,
        }),
      ],
      []
    );

    assert.deepEqual(result.placementIdsToTerminate, ['placement-no-app']);
    assert.equal(result.capacitySlotsToRestore.get('capacity-1'), 1);
  });

  it('rejects a placement without a verifiable prior application link', () => {
    const applicationLinks: ReversalApplicationLink[] = [
      { id: 'placement-2', studentId: 'student-1', applicationId: null },
    ];

    assert.throws(
      () =>
        buildPlacementRunReversalPlan(
          run,
          finalizedResults('placement-2', null),
          [placementRecord({ id: 'placement-2', applicationId: null })],
          applicationLinks
        ),
      /matching historical application record/
    );
  });

  it('refuses to reverse a completed placement or a placement whose ownership data changed', () => {
    assert.throws(
      () =>
        buildPlacementRunReversalPlan(
          run,
          finalizedResults(),
          [placementRecord({ status: 'COMPLETED' })],
          [
            {
              id: 'placement-1',
              studentId: 'student-1',
              applicationId: 'application-1',
            },
          ]
        ),
      /already completed/
    );
    assert.throws(
      () =>
        buildPlacementRunReversalPlan(
          run,
          finalizedResults(),
          [placementRecord({ companyId: 'other-company' })],
          [
            {
              id: 'placement-1',
              studentId: 'student-1',
              applicationId: 'application-1',
            },
          ]
        ),
      /no longer matches/
    );
  });

  it('rejects incomplete or duplicated finalized placement references', () => {
    const missingReference = parseFinalizedResults({
      matchingResult,
      finalizedAt,
      placements: [],
    });

    assert.throws(
      () =>
        buildPlacementRunReversalPlan(
          run,
          missingReference,
          [],
          []
        ),
      /incomplete or duplicated/
    );
  });
});
