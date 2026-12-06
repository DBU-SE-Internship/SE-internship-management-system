import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createCompanyCapacitySchema,
  availableMentorListQuerySchema,
  createStudentMentorAssignmentSchema,
  mentorAssignedStudentsQuerySchema,
  mentorListQuerySchema,
  mentorParamsSchema,
  mentorWorkloadQuerySchema,
  studentListQuerySchema,
  studentParamsSchema,
  updateMentorCapacitySchema,
  updateCapacityStatusSchema,
  updateCompanyCapacitySchema,
  updateCompanyProfileSchema,
} from './department-head.validation';

const validCapacity = {
  title: 'Software Engineering Internship',
  description: 'Work with the engineering team on a supervised project.',
  internshipType: 'ACADEMIC',
  availablePositions: ['Frontend Developer', 'Backend Developer'],
  academicYear: '2026/27',
  capacity: 5,
  maleCapacity: 3,
  femaleCapacity: 2,
  minimumGpa: 4,
  requiredSkills: ['React', 'TypeScript'],
  applicationDeadline: '2026-12-31',
  duration: '12 weeks',
  location: 'Debre Birhan',
  action: 'SAVE_DRAFT',
};

describe('mentorListQuerySchema', () => {
  it('defaults pagination and accepts each supported account status', () => {
    assert.deepEqual(mentorListQuerySchema.parse({}), {
      page: 1,
      limit: 10,
    });
    assert.equal(
      mentorListQuerySchema.safeParse({
        search: 'STAFF-TEST-1',
        status: 'PENDING_PASSWORD_CHANGE',
      }).success,
      true
    );
  });

  it('rejects invalid statuses and out-of-range pagination', () => {
    assert.equal(
      mentorListQuerySchema.safeParse({ status: 'SUSPENDED' }).success,
      false
    );
    assert.equal(mentorListQuerySchema.safeParse({ limit: 101 }).success, false);
  });
});

describe('mentorParamsSchema', () => {
  it('requires a non-empty mentor identifier', () => {
    assert.equal(mentorParamsSchema.safeParse({ mentorId: 'mentor-user-id' }).success, true);
    assert.equal(mentorParamsSchema.safeParse({ mentorId: '  ' }).success, false);
  });
});

describe('studentListQuerySchema', () => {
  it('defaults pagination and mentor assignment status', () => {
    assert.deepEqual(studentListQuerySchema.parse({}), {
      page: 1,
      limit: 10,
      mentorAssignmentStatus: 'ALL',
    });
    assert.equal(
      studentListQuerySchema.safeParse({
        search: 'DBU1601321',
        academicYear: '2022',
        mentorAssignmentStatus: 'NOT_ASSIGNED',
        page: '2',
        limit: '20',
      }).success,
      true
    );
  });

  it('rejects invalid filters and pagination', () => {
    assert.equal(
      studentListQuerySchema.safeParse({
        mentorAssignmentStatus: 'PENDING',
      }).success,
      false
    );
    assert.equal(studentListQuerySchema.safeParse({ page: 0 }).success, false);
    assert.equal(studentListQuerySchema.safeParse({ limit: 101 }).success, false);
  });
});

describe('studentParamsSchema', () => {
  it('requires a non-empty student identifier', () => {
    assert.equal(
      studentParamsSchema.safeParse({ studentId: 'DBU1601321' }).success,
      true
    );
    assert.equal(studentParamsSchema.safeParse({ studentId: '  ' }).success, false);
  });
});

describe('availableMentorListQuerySchema', () => {
  it('defaults pagination and accepts a name or staff-ID search', () => {
    assert.deepEqual(availableMentorListQuerySchema.parse({}), {
      page: 1,
      limit: 10,
    });
    assert.equal(
      availableMentorListQuerySchema.safeParse({
        search: 'STAFF-MENTOR',
        page: '2',
        limit: '25',
      }).success,
      true
    );
  });

  it('rejects invalid pagination and oversized search values', () => {
    assert.equal(availableMentorListQuerySchema.safeParse({ page: 0 }).success, false);
    assert.equal(
      availableMentorListQuerySchema.safeParse({ search: 'x'.repeat(101) }).success,
      false
    );
  });
});

describe('createStudentMentorAssignmentSchema', () => {
  it('requires a non-empty mentor identifier', () => {
    assert.equal(
      createStudentMentorAssignmentSchema.safeParse({
        mentorId: 'mentor-user-id',
      }).success,
      true
    );
    assert.equal(
      createStudentMentorAssignmentSchema.safeParse({ mentorId: '  ' }).success,
      false
    );
  });
});

describe('mentorAssignedStudentsQuerySchema', () => {
  it('defaults pagination and accepts assignment filters', () => {
    assert.deepEqual(mentorAssignedStudentsQuerySchema.parse({}), {
      page: 1,
      limit: 10,
    });
    assert.equal(
      mentorAssignedStudentsQuerySchema.safeParse({
        search: 'DBU-123',
        academicYear: '2026/27',
        status: 'ACTIVE',
        currentOnly: 'true',
        page: '2',
        limit: '20',
      }).success,
      true
    );
  });

  it('rejects unsupported assignment statuses and invalid pagination', () => {
    assert.equal(
      mentorAssignedStudentsQuerySchema.safeParse({ status: 'SUBMITTED' }).success,
      false
    );
    assert.equal(
      mentorAssignedStudentsQuerySchema.safeParse({ page: 0 }).success,
      false
    );
  });
});

describe('mentorWorkloadQuerySchema', () => {
  it('defaults pagination and accepts a name or staff-ID search', () => {
    assert.deepEqual(mentorWorkloadQuerySchema.parse({}), {
      page: 1,
      limit: 10,
    });
    assert.equal(
      mentorWorkloadQuerySchema.safeParse({
        search: 'STAFF-MENTOR',
        accountStatus: 'INACTIVE',
        page: '2',
        limit: '25',
      }).success,
      true
    );
  });

  it('rejects invalid pagination and oversized search values', () => {
    assert.equal(mentorWorkloadQuerySchema.safeParse({ page: 0 }).success, false);
    assert.equal(
      mentorWorkloadQuerySchema.safeParse({ search: 'x'.repeat(101) }).success,
      false
    );
    assert.equal(
      mentorWorkloadQuerySchema.safeParse({ accountStatus: 'SUSPENDED' }).success,
      false
    );
  });
});

describe('updateMentorCapacitySchema', () => {
  it('accepts disabled capacity by default and a positive enabled capacity', () => {
    assert.equal(
      updateMentorCapacitySchema.safeParse({ capacityEnabled: false }).success,
      true
    );
    assert.equal(
      updateMentorCapacitySchema.safeParse({
        capacityEnabled: true,
        maximumStudents: 5,
      }).success,
      true
    );
  });

  it('rejects non-positive, fractional, and non-numeric maximums', () => {
    for (const maximumStudents of [0, -1, 1.5, 2_147_483_648, '5']) {
      assert.equal(
        updateMentorCapacitySchema.safeParse({
          capacityEnabled: true,
          maximumStudents,
        }).success,
        false
      );
    }
  });
});

describe('createCompanyCapacitySchema', () => {
  it('accepts the new fields, a GPA of 4.0, and a matching gender capacity total', () => {
    const result = createCompanyCapacitySchema.safeParse(validCapacity);
    assert.equal(result.success, true);
    if (result.success) {
      assert.equal(result.data.minimumGpa, 4);
      assert.deepEqual(result.data.availablePositions, [
        'Frontend Developer',
        'Backend Developer',
      ]);
    }
  });

  it('defaults the internship type and optional lists for legacy opportunity payloads', () => {
    const result = createCompanyCapacitySchema.safeParse({
      title: validCapacity.title,
      description: validCapacity.description,
      specialization: 'Web Development',
      academicYear: validCapacity.academicYear,
      capacity: 4,
      applicationDeadline: validCapacity.applicationDeadline,
      duration: validCapacity.duration,
      location: validCapacity.location,
      action: validCapacity.action,
    });

    assert.equal(result.success, true);
    if (result.success) {
      assert.equal(result.data.internshipType, 'ACADEMIC');
      assert.deepEqual(result.data.availablePositions, []);
      assert.deepEqual(result.data.requiredSkills, []);
    }
  });

  it('rejects inconsistent or invalid capacity, GPA, and dates', () => {
    assert.equal(
      createCompanyCapacitySchema.safeParse({
        ...validCapacity,
        capacity: 0,
      }).success,
      false
    );
    assert.equal(
      createCompanyCapacitySchema.safeParse({
        ...validCapacity,
        capacity: 6,
      }).success,
      false
    );
    assert.equal(
      createCompanyCapacitySchema.safeParse({
        ...validCapacity,
        maleCapacity: -1,
      }).success,
      false
    );
    assert.equal(
      createCompanyCapacitySchema.safeParse({
        ...validCapacity,
        minimumGpa: 4.1,
      }).success,
      false
    );
    assert.equal(
      createCompanyCapacitySchema.safeParse({
        ...validCapacity,
        applicationDeadline: 'not-a-date',
      }).success,
      false
    );
    assert.equal(
      createCompanyCapacitySchema.safeParse({
        ...validCapacity,
        applicationDeadline: '2020-01-01',
      }).success,
      false
    );
  });
});

describe('updateCompanyCapacitySchema', () => {
  const updateFields = {
    title: validCapacity.title,
    description: validCapacity.description,
    academicYear: validCapacity.academicYear,
    capacity: 5,
    applicationDeadline: validCapacity.applicationDeadline,
    duration: validCapacity.duration,
    location: validCapacity.location,
  };

  it('accepts a matching updated gender capacity breakdown', () => {
    assert.equal(
      updateCompanyCapacitySchema.safeParse({
        ...updateFields,
        maleCapacity: 3,
        femaleCapacity: 2,
        internshipType: 'PAID',
        availablePositions: ['Mobile Developer'],
        minimumGpa: 4,
        requiredSkills: ['React Native'],
      }).success,
      true
    );
  });

  it('allows legacy opportunities without a gender breakdown but rejects a partial one', () => {
    assert.equal(
      updateCompanyCapacitySchema.safeParse({
        ...updateFields,
        maleCapacity: null,
        femaleCapacity: null,
      }).success,
      true
    );
    assert.equal(
      updateCompanyCapacitySchema.safeParse({
        ...updateFields,
        maleCapacity: 5,
        femaleCapacity: null,
      }).success,
      false
    );
  });

  it('rejects updated gender capacities that do not match the total', () => {
    assert.equal(
      updateCompanyCapacitySchema.safeParse({
        ...updateFields,
        maleCapacity: 3,
        femaleCapacity: 1,
      }).success,
      false
    );
  });
});

describe('updateCompanyProfileSchema', () => {
  it('accepts nullable optional company profile fields', () => {
    const result = updateCompanyProfileSchema.safeParse({
      name: 'Example Company',
      industrySector: 'Software',
      tinNumber: null,
      address: 'Main Road',
      city: null,
      region: null,
      website: null,
      contactEmail: null,
      contactPhone: null,
    });

    assert.equal(result.success, true);
  });

  it('rejects invalid contact email addresses', () => {
    const result = updateCompanyProfileSchema.safeParse({
      name: 'Example Company',
      industrySector: 'Software',
      tinNumber: null,
      address: 'Main Road',
      city: null,
      region: null,
      website: null,
      contactEmail: 'not-an-email',
      contactPhone: null,
    });

    assert.equal(result.success, false);
  });
});

describe('updateCapacityStatusSchema', () => {
  it('allows reopening a closed opportunity as approved', () => {
    assert.equal(updateCapacityStatusSchema.safeParse({ status: 'APPROVED' }).success, true);
  });
});
