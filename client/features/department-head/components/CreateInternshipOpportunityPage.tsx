'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Alert } from '@/components/feedback/alert';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useManagedCompany } from '../hooks/useCompanyManagement';
import { createCompanyOpportunity } from '../api/company-management.api';
import {
  validateOpportunityForm,
  type OpportunityFormErrors,
} from '../utils/opportunity-form.validation';
import { DepartmentHeadBackLink } from './DepartmentHeadBackLink';
import type {
  CreateInternshipOpportunityPayload,
  OpportunityCreationAction,
} from '../types/company-management.types';

interface CreateInternshipOpportunityPageProps {
  companyId: string;
}

const INITIAL_FORM: CreateInternshipOpportunityPayload = {
  title: '',
  description: '',
  specialization: '',
  academicYear: '',
  capacity: 0,
  applicationDeadline: '',
  duration: '',
  location: '',
};

export function CreateInternshipOpportunityPage({
  companyId,
}: CreateInternshipOpportunityPageProps) {
  const { company, isLoading, errorMessage, refresh } = useManagedCompany(companyId);
  const [form, setForm] = useState<CreateInternshipOpportunityPayload>(INITIAL_FORM);
  const [errors, setErrors] = useState<OpportunityFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateField<K extends keyof CreateInternshipOpportunityPayload>(
    field: K,
    value: CreateInternshipOpportunityPayload[K]
  ) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function saveOpportunity(action: OpportunityCreationAction) {
    setSubmitError(null);
    setSuccessMessage(null);

    const validationErrors = validateOpportunityForm(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;
    if (!company) {
      setSubmitError('The selected company could not be loaded. Try again before saving.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await createCompanyOpportunity(company.id, {
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
        specialization: form.specialization.trim(),
        academicYear: form.academicYear.trim(),
        duration: form.duration.trim(),
        location: form.location.trim(),
      }, action);
      setSuccessMessage(
        created.status === 'APPROVED'
          ? `“${created.title}” was created and approved for publication.`
          : `“${created.title}” was saved as a draft.`
      );
      setForm(INITIAL_FORM);
    } catch (error: unknown) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'Unable to create the opportunity. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void saveOpportunity('PUBLISH');
  }

  if (isLoading) {
    return <PageLoader message="Loading selected company..." />;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <DepartmentHeadBackLink
          href={
            company
              ? `/department-head/companies/${encodeURIComponent(company.id)}`
              : '/department-head/companies'
          }
          label={company?.name ?? 'companies'}
        />
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Create internship opportunity
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {company
            ? `Create an opportunity under ${company.name}.`
            : `Selected company: ${companyId}. Company details could not be loaded.`}
        </p>
      </div>

      {errorMessage && (
        <Alert variant="error" title="Company details are unavailable">
          <p>{errorMessage}</p>
          <Button className="mt-3" size="sm" variant="outline" onClick={refresh}>
            Retry
          </Button>
        </Alert>
      )}
      {submitError && (
        <Alert variant="error" title="Could not save opportunity">
          {submitError}
        </Alert>
      )}
      {successMessage && (
        <Alert variant="success" title="Opportunity created">
          <p>{successMessage}</p>
          {company && (
            <Link
              className="mt-2 inline-block font-medium underline"
              href={`/department-head/companies/${encodeURIComponent(company.id)}`}
            >
              Return to {company.name}
            </Link>
          )}
        </Alert>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <Input
            label="Opportunity title"
            required
            value={form.title}
            onChange={(event) => updateField('title', event.target.value)}
            error={errors.title}
          />
          <Input
            label="Specialization / field"
            required
            value={form.specialization}
            onChange={(event) => updateField('specialization', event.target.value)}
            error={errors.specialization}
          />
          <Input
            label="Academic year"
            required
            placeholder="e.g. 2025/2026"
            value={form.academicYear}
            onChange={(event) => updateField('academicYear', event.target.value)}
            error={errors.academicYear}
          />
          <Input
            label="Student capacity"
            type="number"
            min="1"
            step="1"
            required
            value={form.capacity > 0 ? String(form.capacity) : ''}
            onChange={(event) => {
              const nextValue = event.target.value;
              updateField('capacity', nextValue === '' ? 0 : Number(nextValue));
            }}
            error={errors.capacity}
          />
          <Input
            label="Application deadline"
            type="date"
            required
            value={form.applicationDeadline}
            onChange={(event) => updateField('applicationDeadline', event.target.value)}
            error={errors.applicationDeadline}
          />
          <Input
            label="Internship duration"
            required
            placeholder="e.g. 12 weeks"
            value={form.duration}
            onChange={(event) => updateField('duration', event.target.value)}
            error={errors.duration}
          />
          <Input
            label="Internship location"
            required
            value={form.location}
            onChange={(event) => updateField('location', event.target.value)}
            error={errors.location}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="opportunity-description" className="text-sm font-medium text-foreground">
            Description<span className="ml-1 text-destructive">*</span>
          </label>
          <textarea
            id="opportunity-description"
            required
            rows={5}
            value={form.description}
            onChange={(event) => updateField('description', event.target.value)}
            className={[
              'w-full rounded-md border border-border bg-background px-3 py-2',
              'text-sm text-foreground placeholder:text-muted-foreground',
              'focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent',
              errors.description ? 'border-destructive focus:ring-destructive' : '',
            ].join(' ')}
          />
          {errors.description && (
            <p className="text-xs text-destructive">{errors.description}</p>
          )}
        </div>

        <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-5">
          <Link
            className="inline-flex h-10 items-center justify-center rounded-md border border-border px-4 text-sm font-medium text-foreground hover:bg-accent"
            href={
              company
                ? `/department-head/companies/${encodeURIComponent(company.id)}`
                : '/department-head/companies'
            }
          >
            Cancel
          </Link>
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={() => void saveOpportunity('SAVE_DRAFT')}
          >
            Save draft
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            Publish
          </Button>
        </div>
      </form>
    </div>
  );
}
