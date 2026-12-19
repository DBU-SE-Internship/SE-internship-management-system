'use client';

import React, { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { BackLink } from '@/components/ui/back-link';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { YearPicker } from '@/components/ui/year-picker';
import { formatDate, formatEnum } from '@/lib/utils';
import {
  createCapacity,
  deleteMyCapacityDraft,
  submitMyCapacity,
} from '../api/capacity.api';
import { useCompanyCapacities } from '../hooks/useCompanyCapacities';
import {
  createCapacityFormSchema,
  type CreateCapacityFormValues,
} from '../schemas/criteria.schema';
import type { CapacityStatus, Semester } from '../types/capacity.types';
import { ConfirmActionModal } from './ConfirmActionModal';

const PAGE_SIZE = 10;
const CURRENT_YEAR = String(new Date().getFullYear());

const SEMESTER_OPTIONS = [
  { value: 'FIRST', label: 'First Semester' },
  { value: 'SECOND', label: 'Second Semester' },
  { value: 'SUMMER', label: 'Summer' },
];

const FILTER_STATUS_OPTIONS = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'SUBMITTED', label: 'Submitted' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REVISION_REQUESTED', label: 'Revision requested' },
];

const FILTER_SEMESTER_OPTIONS = [
  { value: 'ALL', label: 'All semesters' },
  ...SEMESTER_OPTIONS,
];

function statusBadgeVariant(
  status: CapacityStatus
): 'success' | 'warning' | 'secondary' | 'outline' {
  if (status === 'APPROVED') return 'success';
  if (status === 'SUBMITTED' || status === 'REVISION_REQUESTED') return 'secondary';
  if (status === 'CLOSED') return 'warning';
  return 'outline';
}

export function CapacityManagementWorkspace() {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [yearInput, setYearInput] = useState('');
  const [academicYearFilter, setAcademicYearFilter] = useState('');
  const [semesterFilter, setSemesterFilter] = useState<Semester | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<
    Exclude<CapacityStatus, 'CLOSED'> | 'ALL'
  >('ALL');
  const [page, setPage] = useState(1);

  const [mutationError, setMutationError] = useState<string | null>(null);
  const [mutationSuccess, setMutationSuccess] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingDeleteDraft, setPendingDeleteDraft] = useState<{
    id: string;
    academicYear: string;
    semester: string;
  } | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const { capacities, pagination, isLoading, errorMessage, refresh } =
    useCompanyCapacities({
      page,
      limit: PAGE_SIZE,
      ...(academicYearFilter ? { academicYear: academicYearFilter } : {}),
      ...(semesterFilter !== 'ALL' ? { semester: semesterFilter } : {}),
      ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
    });

  const createForm = useForm<CreateCapacityFormValues>({
    resolver: zodResolver(createCapacityFormSchema),
    defaultValues: {
      academicYear: CURRENT_YEAR,
      semester: 'FIRST',
      totalCapacity: '',
    },
  });

  async function handleCreateSubmit(
    values: CreateCapacityFormValues,
    targetStatus: 'DRAFT' | 'APPROVED'
  ) {
    setMutationError(null);
    setMutationSuccess(null);
    setIsCreating(true);
    try {
      const created = await createCapacity({
        academicYear: values.academicYear.trim(),
        semester: values.semester,
        totalCapacity: Number(values.totalCapacity),
        status: targetStatus,
      });
      setMutationSuccess(
        targetStatus === 'APPROVED'
          ? `Capacity announcement for ${created.academicYear} (${formatEnum(created.semester)}) published and approved.`
          : `Draft capacity announcement for ${created.academicYear} (${formatEnum(created.semester)}) created.`
      );
      createForm.reset({
        academicYear: CURRENT_YEAR,
        semester: 'FIRST',
        totalCapacity: '',
      });
      setShowCreateForm(false);
      refresh();
    } catch (error: unknown) {
      setMutationError(
        error instanceof Error
          ? error.message
          : 'Unable to create capacity announcement.'
      );
    } finally {
      setIsCreating(false);
    }
  }

  async function handleQuickPublish(capacityId: string) {
    setMutationError(null);
    setMutationSuccess(null);
    setBusyId(capacityId);
    try {
      await submitMyCapacity(capacityId);
      setMutationSuccess('Capacity announcement published and approved.');
      refresh();
    } catch (error: unknown) {
      setMutationError(
        error instanceof Error
          ? error.message
          : 'Unable to submit capacity announcement.'
      );
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDeleteDraft() {
    if (!pendingDeleteDraft) return;
    const capacityId = pendingDeleteDraft.id;
    setMutationError(null);
    setMutationSuccess(null);
    setBusyId(capacityId);
    try {
      await deleteMyCapacityDraft(capacityId);
      setPendingDeleteDraft(null);
      setMutationSuccess('Draft capacity announcement deleted.');
      refresh();
    } catch (error: unknown) {
      setPendingDeleteDraft(null);
      setMutationError(
        error instanceof Error
          ? error.message
          : 'Unable to delete draft announcement.'
      );
    } finally {
      setBusyId(null);
    }
  }

  function handleFilterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setAcademicYearFilter(yearInput.trim());
  }

  function clearFilters() {
    setYearInput('');
    setAcademicYearFilter('');
    setSemesterFilter('ALL');
    setStatusFilter('ALL');
    setPage(1);
  }

  return (
    <RoleGuard
      allowedRoles={['COMPANY_REP']}
      fallback={
        <div className="rounded-xl border border-border bg-card p-6 text-sm text-destructive">
          Access restricted. Company Representative privileges are required.
        </div>
      }
    >
      <div className="space-y-6">
        <div>
          <BackLink href="/company-rep" label="dashboard" />
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Capacity & Selection Criteria
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Publish internship slot capacities and define student selection criteria
                per announcement.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/company-rep/capacities/new"
                className={buttonVariants({ variant: 'primary' })}
              >
                Create internship opportunity
              </Link>
              <Button
                variant={showCreateForm ? 'outline' : 'secondary'}
                onClick={() => setShowCreateForm((current) => !current)}
              >
                {showCreateForm ? 'Close form' : 'Quick capacity'}
              </Button>
            </div>
          </div>
        </div>

        {mutationError && (
          <Alert variant="error" title="Action failed">
            {mutationError}
          </Alert>
        )}
        {mutationSuccess && (
          <Alert variant="success" title="Success">
            {mutationSuccess}
          </Alert>
        )}

        {showCreateForm && (
          <section
            aria-labelledby="create-capacity-heading"
            className="rounded-xl border border-border bg-card shadow-sm"
          >
            <div className="rounded-t-xl border-b-4 border-primary px-6 py-5">
              <h2
                id="create-capacity-heading"
                className="text-lg font-semibold text-foreground"
              >
                New capacity announcement
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Save as a draft to configure student selection criteria before publishing.
                Published capacity is approved under your pre-approved partnership.
              </p>
            </div>

            <form
              onSubmit={createForm.handleSubmit((values) =>
                void handleCreateSubmit(values, 'DRAFT')
              )}
              noValidate
              className="space-y-5 px-6 py-6"
            >
              <div className="grid gap-4 sm:grid-cols-3">
                <Controller
                  control={createForm.control}
                  name="academicYear"
                  render={({ field, fieldState }) => (
                    <YearPicker
                      label="Academic year"
                      value={field.value}
                      onChange={field.onChange}
                      required
                      className="sm:col-span-1"
                      error={fieldState.error?.message}
                    />
                  )}
                />
                <Select
                  label="Semester"
                  options={SEMESTER_OPTIONS}
                  required
                  disabled={isCreating}
                  error={createForm.formState.errors.semester?.message}
                  {...createForm.register('semester')}
                />
                <Input
                  label="Total student capacity"
                  type="number"
                  min={1}
                  max={1000}
                  placeholder="e.g. 8"
                  required
                  disabled={isCreating}
                  error={createForm.formState.errors.totalCapacity?.message}
                  {...createForm.register('totalCapacity')}
                />
              </div>

              <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-4">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isCreating}
                  onClick={() => setShowCreateForm(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="outline" isLoading={isCreating}>
                  Save as draft
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  isLoading={isCreating}
                  onClick={createForm.handleSubmit((values) =>
                    void handleCreateSubmit(values, 'APPROVED')
                  )}
                >
                  Save & publish
                </Button>
              </div>
            </form>
          </section>
        )}

        <form
          onSubmit={handleFilterSubmit}
          className="grid items-end gap-4 sm:grid-cols-[minmax(0,1fr)_200px_220px_auto]"
        >
          <Input
            label="Academic year"
            type="number"
            step="1"
            placeholder={CURRENT_YEAR}
            value={yearInput}
            onChange={(event) => setYearInput(event.target.value)}
          />
          <Select
            label="Semester"
            options={FILTER_SEMESTER_OPTIONS}
            value={semesterFilter}
            onChange={(event) => {
              setSemesterFilter(event.target.value as Semester | 'ALL');
              setPage(1);
            }}
          />
          <Select
            label="Status"
            options={FILTER_STATUS_OPTIONS}
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(
                event.target.value as Exclude<CapacityStatus, 'CLOSED'> | 'ALL'
              );
              setPage(1);
            }}
          />
          <Button type="submit" variant="outline">
            Filter
          </Button>
        </form>

        {isLoading ? (
          <PageLoader message="Loading capacity announcements..." />
        ) : errorMessage ? (
          <Alert variant="error" title="Could not load capacity announcements">
            <p>{errorMessage}</p>
            <Button className="mt-3" size="sm" variant="outline" onClick={refresh}>
              Retry
            </Button>
          </Alert>
        ) : capacities.length === 0 ? (
          <EmptyState
            title={
              pagination?.totalItems === 0
                ? 'No capacity announcements yet'
                : 'No matching capacity announcements'
            }
            description={
              pagination?.totalItems === 0
                ? 'Create a capacity announcement to specify available slots and selection criteria.'
                : 'Try changing your academic year, semester, or status filter.'
            }
            action={
              academicYearFilter ||
              semesterFilter !== 'ALL' ||
              statusFilter !== 'ALL' ? (
                <Button variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto rounded-xl border border-border bg-card">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Academic year / semester
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">Slots</th>
                    <th scope="col" className="px-4 py-3 font-medium">Status</th>
                    <th scope="col" className="px-4 py-3 font-medium">Created</th>
                    <th scope="col" className="px-4 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {capacities.map((capacity) => (
                    <tr key={capacity.id} className="align-middle">
                      <td className="px-4 py-4">
                        <p className="font-medium text-foreground">
                          {capacity.academicYear}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {formatEnum(capacity.semester)} semester
                        </p>
                      </td>
                      <td className="px-4 py-4 text-muted-foreground">
                        {capacity.remainingSlots} available / {capacity.totalCapacity}{' '}
                        total
                      </td>
                      <td className="px-4 py-4">
                        <Badge variant={statusBadgeVariant(capacity.status)}>
                          {formatEnum(capacity.status)}
                        </Badge>
                      </td>
                      <td className="px-4 py-4 text-muted-foreground">
                        {formatDate(capacity.createdAt)}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            className={buttonVariants({
                              variant: 'outline',
                              size: 'sm',
                            })}
                            href={`/company-rep/capacities/${encodeURIComponent(capacity.id)}`}
                          >
                            Manage criteria
                          </Link>
                          {capacity.status === 'DRAFT' && (
                            <>
                              <Button
                                size="sm"
                                variant="primary"
                                isLoading={busyId === capacity.id}
                                onClick={() => void handleQuickPublish(capacity.id)}
                              >
                                Publish
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                isLoading={busyId === capacity.id}
                                onClick={() =>
                                  setPendingDeleteDraft({
                                    id: capacity.id,
                                    academicYear: capacity.academicYear,
                                    semester: formatEnum(capacity.semester),
                                  })
                                }
                              >
                                Delete
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                Showing {capacities.length} of {pagination?.totalItems ?? 0}{' '}
                announcements
              </p>
              {pagination && pagination.totalPages > 1 && (
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!pagination.hasPrevPage}
                    onClick={() => setPage((current) => current - 1)}
                  >
                    Previous
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!pagination.hasNextPage}
                    onClick={() => setPage((current) => current + 1)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          </>
        )}

        <ConfirmActionModal
          open={Boolean(pendingDeleteDraft)}
          title="Delete Draft Announcement"
          subtitle={
            pendingDeleteDraft
              ? `${pendingDeleteDraft.academicYear} · ${pendingDeleteDraft.semester} Semester`
              : undefined
          }
          question="Are you sure you want to delete this draft announcement?"
          description="This permanently removes the draft capacity announcement and any unsaved draft settings associated with it."
          confirmLabel="Delete draft"
          tone="destructive"
          icon="trash"
          isLoading={Boolean(pendingDeleteDraft && busyId === pendingDeleteDraft.id)}
          onCancel={() => setPendingDeleteDraft(null)}
          onConfirm={confirmDeleteDraft}
        />
      </div>
    </RoleGuard>
  );
}
