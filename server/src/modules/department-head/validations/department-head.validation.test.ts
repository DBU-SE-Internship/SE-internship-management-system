import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createCompanyCapacitySchema,
  mentorAssignedStudentsQuerySchema,
  mentorListQuerySchema,
  mentorParamsSchema,
  mentorWorkloadQuerySchema,
  updateMentorCapacitySchema,
  updateCapacityStatusSchema,
  updateCompanyProfileSchema,
} from './department-head.validation';

const validCapacity = {
  title: 'Software Engineering Internship',
  description: 'Work with the engineering team on a supervised project.',
  specialization: 'Web Development',
  academicYear: '2026/27',
  capacity: 4,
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
  it('accepts a complete opportunity with a positive capacity and ISO date', () => {
    assert.equal(createCompanyCapacitySchema.safeParse(validCapacity).success, true);
  });

  it('rejects zero capacity and invalid dates', () => {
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
