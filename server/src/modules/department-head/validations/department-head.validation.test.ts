import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createCompanyCapacitySchema,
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
