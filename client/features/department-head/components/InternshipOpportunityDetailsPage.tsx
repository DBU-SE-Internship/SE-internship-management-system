'use client';

import { useState, type FormEvent } from 'react';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { YearPicker } from '@/components/ui/year-picker';
import {
  updateCompanyOpportunity,
  updateCompanyOpportunityStatus,
} from '../api/company-management.api';
import { useManagedCompany } from '../hooks/useCompanyManagement';
import {
  validateOpportunityForm,
  type OpportunityFormErrors,
} from '@/components/createopportinuty/opportunity-form.validation';
import { DepartmentHeadBackLink } from './DepartmentHeadBackLink';
import type {
  CompanyStatus,
  InternshipOpportunityStatus,
  UpdateInternshipOpportunityPayload,
} from '../types/company-management.types';

interface InternshipOpportunityDetailsPageProps {
  companyId: string;
  opportunityId: string;
}

const OPPORTUNITY_STATUS_OPTIONS = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'SUBMITTED', label: 'Submitted' },
  { value: 'APPROVED', label: 'Approved / published' },
  { value: 'REVISION_REQUESTED', label: 'Revision requested' },
  { value: 'CLOSED', label: 'Closed' },
];

const INTERNSHIP_TYPE_OPTIONS = [
  { value: 'ACADEMIC', label: 'Academic' },
  { value: 'PAID', label: 'Paid' },
];

function statusBadgeVariant(status: CompanyStatus | InternshipOpportunityStatus) {
  if (status === 'ACTIVE') return 'success';
  if (
    status === 'SUSPENDED' ||
    status === 'EXPIRED' ||
    status === 'CLOSED'
  ) return 'warning';
  if (status === 'DRAFT') return 'outline';
  return 'secondary';
}

function statusLabel(status: CompanyStatus | InternshipOpportunityStatus): string {
  if (status === 'APPROVED') return 'Active (approved)';
  return status.replaceAll('_', ' ').toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase());
}

function displayValue(value: string | number | null | undefined): string {
  return value === null || value === undefined || value === '' ? 'Not provided' : String(value);
}

function formatDeadline(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Not provided' : date.toLocaleDateString();
}

export function InternshipOpportunityDetailsPage({
  companyId,
  opportunityId,
}: InternshipOpportunityDetailsPageProps) {
  const { company, isLoading, errorMessage, refresh } = useManagedCompany(companyId);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [statusSuccess, setStatusSuccess] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] =
    useState<InternshipOpportunityStatus | null>(null);
  const [isEditingOpportunity, setIsEditingOpportunity] = useState(false);
  const [opportunityForm, setOpportunityForm] =
    useState<UpdateInternshipOpportunityPayload | null>(null);
  const [formErrors, setFormErrors] = useState<OpportunityFormErrors>({});
  const [editError, setEditError] = useState<string | null>(null);
  const [editSuccess, setEditSuccess] = useState<string | null>(null);
  const [isSavingOpportunity, setIsSavingOpportunity] = useState(false);
  const opportunity = company?.opportunities.find((item) => item.id === opportunityId);

  if (isLoading) {
    return <PageLoader message="Loading internship opportunity..." />;
  }

  if (errorMessage || !company) {
    return (
      <Alert variant="error" title="Could not load opportunity details">
        <p>{errorMessage ?? 'The selected company was not found.'}</p>
        <Button className="mt-3" size="sm" variant="outline" onClick={refresh}>
          Retry
        </Button>
      </Alert>
    );
  }

  if (!opportunity || opportunity.companyId !== company.id) {
    return (
      <div className="space-y-4">
        <DepartmentHeadBackLink
          href={`/department-head/companies/${encodeURIComponent(company.id)}`}
          label={company.name}
        />
        <EmptyState
          title="Opportunity not found for this company"
          description="Only opportunities associated with the selected company can be viewed here."
        />
      </div>
    );
  }

  const selectedCompany = company;
  const selectedOpportunity = opportunity;

  function startOpportunityEdit() {
    setOpportunityForm({
      title: selectedOpportunity.title,
      description: selectedOpportunity.description,
      specialization: selectedOpportunity.specialization,
      internshipType: selectedOpportunity.internshipType,
      availablePositions: selectedOpportunity.availablePositions,
      academicYear: selectedOpportunity.academicYear,
      capacity: selectedOpportunity.capacity,
      maleCapacity: selectedOpportunity.maleCapacity,
      femaleCapacity: selectedOpportunity.femaleCapacity,
      minimumGpa: selectedOpportunity.minimumGpa,
      requiredSkills: selectedOpportunity.requiredSkills,
      applicationDeadline: selectedOpportunity.applicationDeadline.slice(0, 10),
      duration: selectedOpportunity.duration,
      location: selectedOpportunity.location,
    });
    setFormErrors({});
    setEditError(null);
    setEditSuccess(null);
    setIsEditingOpportunity(true);
  }

  function updateOpportunityField<K extends keyof UpdateInternshipOpportunityPayload>(
    field: K,
    value: UpdateInternshipOpportunityPayload[K]
  ) {
    setOpportunityForm((current) => (current ? { ...current, [field]: value } : current));
    setFormErrors((current) => ({ ...current, [field]: undefined }));
  }

  function updateOpportunityGenderCapacity(
    field: 'maleCapacity' | 'femaleCapacity',
    value: string
  ) {
    setOpportunityForm((current) => {
      if (!current) return current;
      const parsed = value === '' ? null : Number(value);
      const next = { ...current, [field]: parsed };
      if (
        next.maleCapacity !== null &&
        next.maleCapacity !== undefined &&
        next.femaleCapacity !== null &&
        next.femaleCapacity !== undefined
      ) {
        next.capacity = next.maleCapacity + next.femaleCapacity;
      }
      return next;
    });
    setFormErrors((current) => ({ ...current, capacity: undefined }));
  }

  function cancelOpportunityEdit() {
    setIsEditingOpportunity(false);
    setOpportunityForm(null);
    setFormErrors({});
    setEditError(null);
  }

  async function saveOpportunity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!opportunityForm) return;

    const validationErrors = validateOpportunityForm(opportunityForm);
    setFormErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setEditError(null);
    setEditSuccess(null);
    setIsSavingOpportunity(true);
    try {
      await updateCompanyOpportunity(selectedCompany.id, selectedOpportunity.id, {
        ...opportunityForm,
        title: opportunityForm.title.trim(),
        description: opportunityForm.description.trim(),
        specialization: opportunityForm.specialization.trim(),
        academicYear: opportunityForm.academicYear.trim(),
        duration: opportunityForm.duration.trim(),
        location: opportunityForm.location.trim(),
      });
      setEditSuccess('Internship opportunity updated successfully.');
      setIsEditingOpportunity(false);
      setOpportunityForm(null);
      refresh();
    } catch (error: unknown) {
      setEditError(
        error instanceof Error ? error.message : 'Unable to update this opportunity.'
      );
    } finally {
      setIsSavingOpportunity(false);
    }
  }

  async function changeOpportunityStatus(status: InternshipOpportunityStatus) {
    if (status === selectedOpportunity.status) return;
    const isClosing = status === 'CLOSED';
    const isReopening =
      selectedOpportunity.status === 'CLOSED' && status !== 'CLOSED';
    const action = isClosing
      ? 'close this opportunity'
      : isReopening
        ? `reopen this opportunity as ${statusLabel(status)}`
        : `change the status to ${statusLabel(status)}`;
    if (!window.confirm(`Are you sure you want to ${action}?`)) {
      return;
    }

    setStatusError(null);
    setStatusSuccess(null);
    setIsUpdatingStatus(true);
    try {
      await updateCompanyOpportunityStatus(selectedCompany.id, selectedOpportunity.id, status);
      setStatusSuccess(`Opportunity status changed to ${statusLabel(status)}.`);
      setSelectedStatus(null);
      refresh();
    } catch (error: unknown) {
      setStatusError(
        error instanceof Error ? error.message : 'Unable to update opportunity status.'
      );
    } finally {
      setIsUpdatingStatus(false);
    }
  }

  const details: Array<[string, string | number | null | undefined]> = [
    ['Academic year', opportunity.academicYear],
    ['Internship type', opportunity.internshipType],
    [
      'Available positions',
      opportunity.availablePositions.length > 0
        ? opportunity.availablePositions.join(', ')
        : opportunity.specialization,
    ],
    ['Student capacity', opportunity.capacity],
    ['Male capacity', opportunity.maleCapacity],
    ['Female capacity', opportunity.femaleCapacity],
    ['Available slots', opportunity.remainingSlots],
    ['Minimum GPA', opportunity.minimumGpa],
    [
      'Required skills',
      opportunity.requiredSkills.length > 0
        ? opportunity.requiredSkills.join(', ')
        : null,
    ],
    ['Application deadline', formatDeadline(opportunity.applicationDeadline)],
    ['Duration', opportunity.duration],
    ['Location', opportunity.location],
  ];

  return (
    <div className="w-full min-w-0 space-y-6">
      <DepartmentHeadBackLink
        href={`/department-head/companies/${encodeURIComponent(company.id)}`}
        label={company.name}
      />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {opportunity.title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Associated company: {company.name}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant={statusBadgeVariant(opportunity.status)}>
            {statusLabel(opportunity.status)}
          </Badge>
          {!isEditingOpportunity && (
            <Button size="sm" variant="outline" onClick={startOpportunityEdit}>
              Edit opportunity
            </Button>
          )}
        </div>
      </div>

      {editError && (
        <Alert variant="error" title="Opportunity update failed">
          {editError}
        </Alert>
      )}
      {editSuccess && (
        <Alert variant="success" title="Opportunity updated">
          {editSuccess}
        </Alert>
      )}
      {statusError && (
        <Alert variant="error" title="Opportunity status update failed">
          {statusError}
        </Alert>
      )}
      {statusSuccess && (
        <Alert variant="success" title="Opportunity updated">
          {statusSuccess}
        </Alert>
      )}

      {isEditingOpportunity && opportunityForm ? (
        <form
          onSubmit={saveOpportunity}
          noValidate
          className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6"
        >
          <h2 className="text-lg font-semibold text-foreground">Edit opportunity information</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label="Opportunity title"
              required
              value={opportunityForm.title}
              onChange={(event) => updateOpportunityField('title', event.target.value)}
              error={formErrors.title}
            />
            <Select
              label="Internship type"
              options={INTERNSHIP_TYPE_OPTIONS}
              value={opportunityForm.internshipType ?? 'ACADEMIC'}
              onChange={(event) =>
                updateOpportunityField(
                  'internshipType',
                  event.target.value === 'PAID' ? 'PAID' : 'ACADEMIC'
                )
              }
            />
            <YearPicker
              label="Academic year"
              required
              value={opportunityForm.academicYear}
              onChange={(year) => updateOpportunityField('academicYear', year)}
              error={formErrors.academicYear}
            />
            {opportunityForm.maleCapacity !== null &&
            opportunityForm.maleCapacity !== undefined &&
            opportunityForm.femaleCapacity !== null &&
            opportunityForm.femaleCapacity !== undefined ? (
              <>
                <Input
                  label="Male capacity"
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={opportunityForm.maleCapacity}
                  onChange={(event) =>
                    updateOpportunityGenderCapacity('maleCapacity', event.target.value)
                  }
                  error={formErrors.capacity}
                />
                <Input
                  label="Female capacity"
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={opportunityForm.femaleCapacity}
                  onChange={(event) =>
                    updateOpportunityGenderCapacity('femaleCapacity', event.target.value)
                  }
                />
                <p className="text-sm font-medium text-foreground sm:col-span-2">
                  Total capacity: {opportunityForm.capacity} students
                </p>
              </>
            ) : (
              <Input
                label="Student capacity"
                type="number"
                min="1"
                step="1"
                required
                value={opportunityForm.capacity > 0 ? String(opportunityForm.capacity) : ''}
                onChange={(event) => {
                  const value = event.target.value;
                  updateOpportunityField('capacity', value === '' ? 0 : Number(value));
                }}
                error={formErrors.capacity}
              />
            )}
            <Input
              label="Application deadline"
              type="date"
              required
              value={opportunityForm.applicationDeadline}
              onChange={(event) =>
                updateOpportunityField('applicationDeadline', event.target.value)
              }
              error={formErrors.applicationDeadline}
            />
            <Input
              label="Internship duration"
              required
              value={opportunityForm.duration}
              onChange={(event) => updateOpportunityField('duration', event.target.value)}
              error={formErrors.duration}
            />
            <Input
              label="Internship location"
              required
              value={opportunityForm.location}
              onChange={(event) => updateOpportunityField('location', event.target.value)}
              error={formErrors.location}
            />
            <Input
              label="Minimum GPA (Optional)"
              type="number"
              min="0"
              max="4"
              step="0.01"
              value={
                opportunityForm.minimumGpa === null ||
                opportunityForm.minimumGpa === undefined
                  ? ''
                  : String(opportunityForm.minimumGpa)
              }
              onChange={(event) =>
                updateOpportunityField(
                  'minimumGpa',
                  event.target.value === '' ? null : Number(event.target.value)
                )
              }
              error={formErrors.minimumGpa}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="edit-opportunity-description" className="text-sm font-medium text-foreground">
              Description<span className="ml-1 text-destructive">*</span>
            </label>
            <textarea
              id="edit-opportunity-description"
              rows={5}
              required
              value={opportunityForm.description}
              onChange={(event) => updateOpportunityField('description', event.target.value)}
              className={[
                'w-full rounded-md border border-border bg-background px-3 py-2',
                'text-sm text-foreground placeholder:text-muted-foreground',
                'focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent',
                formErrors.description ? 'border-destructive focus:ring-destructive' : '',
              ].join(' ')}
            />
            {formErrors.description && (
              <p className="text-xs text-destructive">{formErrors.description}</p>
            )}
          </div>
          <div className="flex justify-end gap-3 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={cancelOpportunityEdit}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSavingOpportunity}>
              Save changes
            </Button>
          </div>
        </form>
      ) : (
        <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-foreground">Opportunity information</h2>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
            {opportunity.description}
          </p>
          <dl className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {details.map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {label}
                </dt>
                <dd className="mt-1 text-sm text-foreground">{displayValue(value)}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-foreground">Opportunity status</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Change, close, or reopen this opportunity. Status changes take effect immediately.
        </p>
        <div className="mt-4 grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <Select
            label="Status"
            options={OPPORTUNITY_STATUS_OPTIONS}
            value={selectedStatus ?? opportunity.status}
            className="min-w-0"
            onChange={(event) =>
              setSelectedStatus(event.target.value as InternshipOpportunityStatus)
            }
          />
          <Button
            className="sm:shrink-0"
            variant={
              (selectedStatus ?? opportunity.status) === 'CLOSED'
                ? 'destructive'
                : 'primary'
            }
            disabled={
              isUpdatingStatus ||
              (selectedStatus ?? opportunity.status) === opportunity.status
            }
            isLoading={isUpdatingStatus}
            onClick={() =>
              void changeOpportunityStatus(selectedStatus ?? opportunity.status)
            }
          >
            Update status
          </Button>
        </div>
      </section>
    </div>
  );
}
