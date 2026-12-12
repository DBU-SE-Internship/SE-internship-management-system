import type {
  CreateInternshipOpportunityFormState,
  UpdateInternshipOpportunityPayload,
  OpportunityFormErrors,
} from './types';

export type { OpportunityFormErrors } from './types';

export function validateOpportunityForm(
  form: UpdateInternshipOpportunityPayload
): OpportunityFormErrors {
  const errors: OpportunityFormErrors = {};
  if (!form.title.trim()) errors.title = 'Opportunity title is required.';
  if (!form.description.trim()) errors.description = 'Description is required.';
  if (!/^\d{4}$/.test(form.academicYear.trim())) {
    errors.academicYear = 'Enter a four-digit calendar year, such as 2026.';
  }
  if (!Number.isInteger(form.capacity) || form.capacity <= 0) {
    errors.capacity = 'Capacity must be a positive whole number.';
  }
  const maleCapacity = form.maleCapacity;
  const femaleCapacity = form.femaleCapacity;
  const maleCapacityMissing = maleCapacity === undefined || maleCapacity === null;
  const femaleCapacityMissing =
    femaleCapacity === undefined || femaleCapacity === null;
  if (maleCapacityMissing !== femaleCapacityMissing) {
    errors.capacity = 'Enter both male and female capacity values.';
  } else if (
    maleCapacity !== undefined &&
    maleCapacity !== null &&
    femaleCapacity !== undefined &&
    femaleCapacity !== null &&
    (!Number.isInteger(maleCapacity) ||
      !Number.isInteger(femaleCapacity) ||
      maleCapacity < 0 ||
      femaleCapacity < 0 ||
      maleCapacity + femaleCapacity !== form.capacity)
  ) {
    errors.capacity = 'Total capacity must equal male capacity plus female capacity.';
  }
  if (
    form.minimumGpa !== undefined &&
    form.minimumGpa !== null &&
    (!Number.isFinite(form.minimumGpa) || form.minimumGpa < 0 || form.minimumGpa > 4)
  ) {
    errors.minimumGpa = 'Minimum GPA must be between 0 and 4.0.';
  }
  if (!form.applicationDeadline) {
    errors.applicationDeadline = 'Application deadline is required.';
  } else if (Number.isNaN(Date.parse(`${form.applicationDeadline}T00:00:00.000Z`))) {
    errors.applicationDeadline = 'Enter a valid application deadline.';
  } else if (form.applicationDeadline < new Date().toISOString().slice(0, 10)) {
    errors.applicationDeadline = 'Application deadline must be today or later.';
  }
  if (!form.duration.trim()) errors.duration = 'Internship duration is required.';
  if (!form.location.trim()) errors.location = 'Internship location is required.';
  return errors;
}

export function validateCreateOpportunityForm(
  form: CreateInternshipOpportunityFormState
): OpportunityFormErrors {
  const errors: OpportunityFormErrors = {};
  if (!form.title.trim()) errors.title = 'Opportunity title is required.';
  if (!form.description.trim()) errors.description = 'Description is required.';
  if (!/^\d{4}$/.test(form.academicYear.trim())) {
    errors.academicYear = 'Enter a four-digit calendar year, such as 2026.';
  }

  const maleCapacity = Number(form.maleCapacity);
  const femaleCapacity = Number(form.femaleCapacity);
  if (form.maleCapacity.trim() === '' || !Number.isInteger(maleCapacity) || maleCapacity < 0) {
    errors.maleCapacity = 'Enter a non-negative whole number.';
  }
  if (
    form.femaleCapacity.trim() === '' ||
    !Number.isInteger(femaleCapacity) ||
    femaleCapacity < 0
  ) {
    errors.femaleCapacity = 'Enter a non-negative whole number.';
  }
  if (
    !errors.maleCapacity &&
    !errors.femaleCapacity &&
    maleCapacity + femaleCapacity <= 0
  ) {
    errors.capacity = 'Total capacity must be greater than zero.';
  }

  if (form.minimumGpa.trim() !== '') {
    const minimumGpa = Number(form.minimumGpa);
    if (!Number.isFinite(minimumGpa) || minimumGpa < 0 || minimumGpa > 4) {
      errors.minimumGpa = 'Minimum GPA must be between 0 and 4.0.';
    }
  }

  if (!form.applicationDeadline) {
    errors.applicationDeadline = 'Application deadline is required.';
  } else if (Number.isNaN(Date.parse(`${form.applicationDeadline}T00:00:00.000Z`))) {
    errors.applicationDeadline = 'Enter a valid application deadline.';
  } else if (form.applicationDeadline < new Date().toISOString().slice(0, 10)) {
    errors.applicationDeadline = 'Application deadline must be today or later.';
  }
  if (!form.duration.trim()) errors.duration = 'Internship duration is required.';
  if (!form.location.trim()) errors.location = 'Internship location is required.';
  return errors;
}
