import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { generatePlacementMatching } from '../services/placement-matching.engine';
import type {
  PlacementMatchingApplicationInput,
  PlacementMatchingInput,
  PlacementMatchingOpportunityInput,
  PlacementMatchingStudentInput,
} from '../services/placement-matching.types';

const futureDeadline = '2099-12-31T23:59:59.000Z';

function student(
  userId: string,
  gender: PlacementMatchingStudentInput['gender'] = 'FEMALE',
  cgpa: number | null = 4
): PlacementMatchingStudentInput {
  return {
    userId,
    userUpdatedAt: '2026-01-01T00:00:00.000Z',
    studentId: `student-${userId}`,
    fullName: `Student ${userId}`,
    email: `${userId}@example.test`,
    role: 'STUDENT',
    portalType: 'INSIDER',
    accountStatus: 'ACTIVE',
    profileAvailable: true,
    profileUpdatedAt: '2026-01-01T00:00:00.000Z',
    gender,
    enrollmentStatus: 'ACTIVE',
    cgpa,
    department: 'Engineering',
    program: 'Software Engineering',
    batch: '2022',
  };
}

function opportunity(
  capacityId: string,
  overrides: Partial<PlacementMatchingOpportunityInput> = {}
): PlacementMatchingOpportunityInput {
  return {
    capacityId,
    title: `Opportunity ${capacityId}`,
    companyId: `company-${capacityId}`,
    companyName: `Company ${capacityId}`,
    companyStatus: 'ACTIVE',
    academicYear: '2026/27',
    status: 'APPROVED',
    totalSlots: 1,
    remainingSlots: 1,
    maleCapacity: null,
    femaleCapacity: null,
    minimumGpa: null,
    requiredSkills: ['TypeScript'],
    applicationDeadline: futureDeadline,
    location: 'Addis Ababa',
    capacityUpdatedAt: '2026-01-01T00:00:00.000Z',
    companyUpdatedAt: '2026-01-01T00:00:00.000Z',
    genderUsage: {
      known: true,
      maleUsed: 0,
      femaleUsed: 0,
      reasons: [],
    },
    ...overrides,
  };
}

function application(
  applicationId: string,
  studentInput: PlacementMatchingStudentInput,
  capacityId: string,
  preferenceRank = 1,
  overrides: Partial<PlacementMatchingApplicationInput> = {}
): PlacementMatchingApplicationInput {
  return {
    candidateId: applicationId,
    applicationId,
    student: studentInput,
    capacityId,
    preferenceRank,
    preferredPosition: 'Developer',
    preferredLocation: ' addis   ababa ',
    skills: ['typescript'],
    status: 'PENDING',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function matchingInput(
  applications: PlacementMatchingApplicationInput[],
  opportunities: PlacementMatchingOpportunityInput[],
  existingPlacementStudentIds: ReadonlySet<string> = new Set()
): PlacementMatchingInput {
  return {
    academicYear: '2026/27',
    generatedAt: '2026-02-01T00:00:00.000Z',
    applications,
    opportunities,
    existingPlacementStudentIds,
  };
}

function resultFor(
  result: ReturnType<typeof generatePlacementMatching>,
  applicationId: string
) {
  const applicationResult = result.applications.find(
    (item) => item.applicationId === applicationId
  );
  assert.ok(applicationResult);
  return applicationResult;
}

describe('placement matching engine', () => {
  it('scores and allocates an eligible application using GPA only', () => {
    const result = generatePlacementMatching(
      matchingInput(
        [
          application('application-1', student('student-1'), 'capacity-1', 1, {
            preferredLocation: 'Different location',
            skills: [],
          }),
        ],
        [opportunity('capacity-1')]
      )
    );
    const matched = resultFor(result, 'application-1');

    assert.equal(matched.eligibility.status, 'ELIGIBLE');
    assert.equal(matched.score.gpaScore, 100);
    assert.equal(matched.score.skillMatchScore, null);
    assert.equal(matched.score.locationMatchScore, null);
    assert.equal(matched.score.finalScore, 100);
    assert.deepEqual(matched.score.unavailableCriteria, []);
    assert.equal(result.scoring.formula, 'GPA * 1.00');
    assert.deepEqual(result.scoring.weights, { gpa: 1, skills: 0, location: 0 });
    assert.equal(matched.allocation.status, 'ALLOCATED');
  });

  it('rejects below-minimum GPA and imposes no minimum when none is configured', () => {
    const belowMinimum = generatePlacementMatching(
      matchingInput(
        [
          application(
            'application-low',
            student('student-low', 'FEMALE', 2.5),
            'capacity-min'
          ),
        ],
        [opportunity('capacity-min', { minimumGpa: 3 })]
      )
    );
    const noMinimum = generatePlacementMatching(
      matchingInput(
        [
          application(
            'application-no-minimum',
            student('student-no-minimum', 'FEMALE', 2.5),
            'capacity-no-minimum'
          ),
        ],
        [opportunity('capacity-no-minimum')]
      )
    );

    assert.equal(resultFor(belowMinimum, 'application-low').eligibility.status, 'INELIGIBLE');
    assert.equal(
      resultFor(noMinimum, 'application-no-minimum').eligibility.status,
      'ELIGIBLE'
    );
    assert.equal(
      resultFor(noMinimum, 'application-no-minimum').allocation.status,
      'ALLOCATED'
    );
  });

  it('uses a lower-ranked opportunity when that maximizes placements', () => {
    const result = generatePlacementMatching(
      matchingInput(
        [
          application('application-a-first', student('student-a'), 'capacity-a'),
          application(
            'application-a-second',
            student('student-a'),
            'capacity-b',
            2
          ),
          application('application-b-first', student('student-b'), 'capacity-a'),
        ],
        [
          opportunity('capacity-a'),
          opportunity('capacity-b'),
        ]
      )
    );

    assert.equal(resultFor(result, 'application-a-first').allocation.status, 'NOT_ALLOCATED');
    assert.equal(resultFor(result, 'application-a-second').allocation.status, 'ALLOCATED');
    assert.equal(resultFor(result, 'application-b-first').allocation.status, 'ALLOCATED');
    assert.equal(result.summary.allocatedStudentCount, 2);
  });

  it('enforces total and gender-specific capacity and allocates each student once', () => {
    const result = generatePlacementMatching(
      matchingInput(
        [
          application('application-male-a', student('male-a', 'MALE'), 'capacity-gender'),
          application('application-male-b', student('male-b', 'MALE'), 'capacity-gender'),
          application(
            'application-female',
            student('female-a', 'FEMALE'),
            'capacity-gender'
          ),
        ],
        [
          opportunity('capacity-gender', {
            totalSlots: 2,
            remainingSlots: 2,
            maleCapacity: 1,
            femaleCapacity: 1,
          }),
        ]
      )
    );
    const allocated = result.applications.filter(
      (item) => item.allocation.status === 'ALLOCATED'
    );

    assert.equal(allocated.length, 2);
    assert.equal(
      allocated.filter((item) => item.student.gender === 'MALE').length,
      1
    );
    assert.equal(
      allocated.filter((item) => item.student.gender === 'FEMALE').length,
      1
    );
    assert.equal(new Set(allocated.map((item) => item.student.userId)).size, 2);
  });

  it('uses matching score to decide who receives the last total-capacity slot', () => {
    const result = generatePlacementMatching(
      matchingInput(
        [
          application(
            'application-low-score',
            student('student-low-score', 'FEMALE', 2),
            'capacity-one',
            1,
            {
              skills: ['TypeScript'],
              preferredLocation: 'Addis Ababa',
            }
          ),
          application(
            'application-high-score',
            student('student-high-score', 'FEMALE', 4),
            'capacity-one',
            1,
            {
              skills: [],
              preferredLocation: 'Different location',
            }
          ),
        ],
        [opportunity('capacity-one')]
      )
    );

    assert.equal(
      resultFor(result, 'application-high-score').allocation.status,
      'ALLOCATED'
    );
    assert.equal(
      resultFor(result, 'application-low-score').allocation.status,
      'NOT_ALLOCATED'
    );
  });

  it('ignores skills and location while requiring review for missing GPA and quota evidence', () => {
    const differentSkillsAndLocation = generatePlacementMatching(
      matchingInput(
        [
          application(
            'application-skills',
            student('student-skills'),
            'capacity-skills',
            1,
            { skills: [], preferredLocation: '' }
          ),
        ],
        [opportunity('capacity-skills')]
      )
    );
    const missingGender = generatePlacementMatching(
      matchingInput(
        [
          application(
            'application-gender',
            student('student-gender', null),
            'capacity-gender'
          ),
        ],
        [
          opportunity('capacity-gender', {
            maleCapacity: 1,
            femaleCapacity: 0,
          }),
        ]
      )
    );
    const unknownQuotaUsage = generatePlacementMatching(
      matchingInput(
        [
          application(
            'application-quota',
            student('student-quota', 'FEMALE'),
            'capacity-quota'
          ),
        ],
        [
          opportunity('capacity-quota', {
            maleCapacity: 1,
            femaleCapacity: 0,
            genderUsage: {
              known: false,
              maleUsed: 0,
              femaleUsed: 0,
              reasons: ['Legacy placements need reconciliation.'],
            },
          }),
        ]
      )
    );
    const missingGpa = generatePlacementMatching(
      matchingInput(
        [
          application(
            'application-gpa',
            student('student-gpa', 'FEMALE', null),
            'capacity-gpa'
          ),
        ],
        [opportunity('capacity-gpa')]
      )
    );

    const ignoredCriteriaResult = resultFor(
      differentSkillsAndLocation,
      'application-skills'
    );
    assert.equal(ignoredCriteriaResult.score.skillMatchScore, null);
    assert.equal(ignoredCriteriaResult.score.locationMatchScore, null);
    assert.equal(ignoredCriteriaResult.score.finalScore, 100);
    assert.deepEqual(ignoredCriteriaResult.score.unavailableCriteria, []);
    assert.equal(ignoredCriteriaResult.allocation.status, 'ALLOCATED');
    assert.equal(resultFor(missingGender, 'application-gender').allocation.status, 'MANUAL_REVIEW');
    assert.equal(resultFor(unknownQuotaUsage, 'application-quota').allocation.status, 'MANUAL_REVIEW');
    assert.equal(resultFor(missingGpa, 'application-gpa').score.finalScore, null);
    assert.equal(resultFor(missingGpa, 'application-gpa').allocation.status, 'MANUAL_REVIEW');
  });

  it('includes a non-applicant once and allocates through any available opportunity', () => {
    const result = generatePlacementMatching(
      matchingInput(
        [
          application(
            'non-applicant-student-capacity-a',
            student('non-applicant-student'),
            'capacity-a',
            5,
            {
              candidateId: 'non-applicant:student:capacity-a',
              applicationId: null,
              preferredLocation: '',
              skills: [],
              status: 'NOT_SUBMITTED',
            }
          ),
          application(
            'non-applicant-student-capacity-b',
            student('non-applicant-student'),
            'capacity-b',
            5,
            {
              candidateId: 'non-applicant:student:capacity-b',
              applicationId: null,
              preferredLocation: '',
              skills: [],
              status: 'NOT_SUBMITTED',
            }
          ),
        ],
        [opportunity('capacity-a'), opportunity('capacity-b')]
      )
    );

    assert.equal(result.applications.length, 1);
    assert.equal(result.applications[0].applicationId, null);
    assert.equal(result.applications[0].score.finalScore, 100);
    assert.equal(result.applications[0].allocation.status, 'ALLOCATED');
    assert.equal(result.summary.applicationCount, 0);
    assert.equal(result.summary.studentsWithoutApplications, 1);
    assert.equal(result.summary.totalStudentsProcessed, 1);
  });

  it('uses GPA to rank non-applicants for limited opportunity capacity', () => {
    const result = generatePlacementMatching(
      matchingInput(
        [
          application(
            'non-applicant-low-gpa',
            student('non-applicant-low-gpa', 'FEMALE', 2),
            'capacity-limited',
            5,
            {
              candidateId: 'non-applicant:low-gpa',
              applicationId: null,
              preferredLocation: '',
              skills: [],
              status: 'NOT_SUBMITTED',
            }
          ),
          application(
            'non-applicant-high-gpa',
            student('non-applicant-high-gpa', 'FEMALE', 4),
            'capacity-limited',
            5,
            {
              candidateId: 'non-applicant:high-gpa',
              applicationId: null,
              preferredLocation: '',
              skills: [],
              status: 'NOT_SUBMITTED',
            }
          ),
        ],
        [opportunity('capacity-limited')]
      )
    );

    const highGpaStudent = result.applications.find(
      (item) => item.student.userId === 'non-applicant-high-gpa'
    );
    const lowGpaStudent = result.applications.find(
      (item) => item.student.userId === 'non-applicant-low-gpa'
    );
    assert.ok(highGpaStudent);
    assert.ok(lowGpaStudent);
    assert.equal(highGpaStudent.score.finalScore, 100);
    assert.equal(highGpaStudent.allocation.status, 'ALLOCATED');
    assert.equal(lowGpaStudent.score.finalScore, 50);
    assert.equal(lowGpaStudent.allocation.status, 'NOT_ALLOCATED');
  });

  it('sends a non-applicant with missing GPA to manual review', () => {
    const result = generatePlacementMatching(
      matchingInput(
        [
          application(
            'non-applicant-missing-gpa',
            student('non-applicant-missing-gpa', 'FEMALE', null),
            'capacity-no-applicant',
            5,
            {
              candidateId: 'non-applicant:missing-gpa',
              applicationId: null,
              preferredLocation: '',
              skills: [],
              status: 'NOT_SUBMITTED',
            }
          ),
        ],
        [opportunity('capacity-no-applicant')]
      )
    );

    assert.equal(result.applications.length, 1);
    assert.equal(result.applications[0].score.finalScore, null);
    assert.equal(result.applications[0].allocation.status, 'MANUAL_REVIEW');
    assert.equal(result.summary.manualReviewStudentCount, 1);
  });

  it('does not allocate when a student already has a placement or the opportunity is full', () => {
    const existingPlacement = generatePlacementMatching(
      matchingInput(
        [application('application-existing', student('student-existing'), 'capacity-existing')],
        [opportunity('capacity-existing')],
        new Set(['student-existing'])
      )
    );
    const fullCapacity = generatePlacementMatching(
      matchingInput(
        [application('application-full', student('student-full'), 'capacity-full')],
        [opportunity('capacity-full', { remainingSlots: 0 })]
      )
    );

    assert.equal(resultFor(existingPlacement, 'application-existing').eligibility.status, 'INELIGIBLE');
    assert.equal(resultFor(fullCapacity, 'application-full').eligibility.status, 'INELIGIBLE');
    assert.equal(resultFor(fullCapacity, 'application-full').allocation.selected, false);
  });

  it('allocates a previously placed student again when no current placement blocks eligibility', () => {
    const result = generatePlacementMatching(
      matchingInput(
        [
          application(
            'application-terminated-history',
            student('student-terminated-history'),
            'capacity-terminated-history'
          ),
        ],
        [opportunity('capacity-terminated-history')]
      )
    );

    assert.equal(
      resultFor(result, 'application-terminated-history').eligibility.status,
      'ELIGIBLE'
    );
    assert.equal(
      resultFor(result, 'application-terminated-history').allocation.status,
      'ALLOCATED'
    );
  });

  it('holds lower preferences when a higher preference needs manual review', () => {
    const result = generatePlacementMatching(
      matchingInput(
        [
          application(
            'application-first-review',
            student('student-review', 'FEMALE', null),
            'capacity-review'
          ),
          application(
            'application-second-choice',
            student('student-review', 'FEMALE', null),
            'capacity-available',
            2
          ),
        ],
        [
          opportunity('capacity-review'),
          opportunity('capacity-available'),
        ]
      )
    );

    assert.equal(
      resultFor(result, 'application-first-review').allocation.status,
      'MANUAL_REVIEW'
    );
    assert.equal(
      resultFor(result, 'application-second-choice').allocation.status,
      'MANUAL_REVIEW'
    );
  });

  it('returns deterministic allocations for tied scores and input order', () => {
    const applications = [
      application('application-b', student('student-b'), 'capacity-tie'),
      application('application-a', student('student-a'), 'capacity-tie'),
    ];
    const opportunities = [
      opportunity('capacity-tie', { totalSlots: 1, remainingSlots: 1 }),
    ];
    const forward = generatePlacementMatching(
      matchingInput(applications, opportunities)
    );
    const reversed = generatePlacementMatching(
      matchingInput([...applications].reverse(), opportunities)
    );
    const allocatedForward = forward.applications
      .filter((item) => item.allocation.selected)
      .map((item) => item.applicationId);
    const allocatedReversed = reversed.applications
      .filter((item) => item.allocation.selected)
      .map((item) => item.applicationId);

    assert.deepEqual(allocatedForward, allocatedReversed);
    assert.equal(allocatedForward.length, 1);
  });

  it('returns an unallocated result when all applications are ineligible', () => {
    const result = generatePlacementMatching(
      matchingInput(
        [
          application(
            'application-rejected',
            student('student-rejected'),
            'capacity-rejected',
            1,
            { status: 'REJECTED' }
          ),
        ],
        [opportunity('capacity-rejected')]
      )
    );

    assert.equal(result.summary.allocatedStudentCount, 0);
    assert.equal(
      resultFor(result, 'application-rejected').eligibility.status,
      'INELIGIBLE'
    );
  });
});
