import type { CreateInternshipOpportunityPayload } from '../types/company-management.types';

export type OpportunityFormErrors = Partial<
  Record<keyof CreateInternshipOpportunityPayload, string>
>;

export function validateOpportunityForm(
  form: CreateInternshipOpportunityPayload
): OpportunityFormErrors {
  const errors: OpportunityFormErrors = {};
  if (!form.title.trim()) errors.title = 'Opportunity title is required.';
  if (!form.description.trim()) errors.description = 'Description is required.';
  if (!form.specialization.trim()) errors.specialization = 'Specialization is required.';
  if (!form.academicYear.trim()) errors.academicYear = 'Academic year is required.';
  if (!Number.isInteger(form.capacity) || form.capacity <= 0) {
    errors.capacity = 'Capacity must be a positive whole number.';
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
