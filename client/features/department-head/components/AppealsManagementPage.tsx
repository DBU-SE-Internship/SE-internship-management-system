'use client';

import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { RoleGuard } from '@/components/auth/role-guard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { formatDate, formatEnum } from '@/lib/utils';
import {
  getAppealEvidenceDownloadUrl,
} from '../api/appeals.api';
import { useDepartmentHeadAppeals } from '../hooks/useDepartmentHeadAppeals';
import type {
  AppealCategory,
  AppealStatus,
  DepartmentHeadAppealDTO,
  ReviewDepartmentHeadAppealPayload,
} from '../types/appeals.types';

const resolutionFormSchema = z.object({
  status: z.enum(['RESOLVED', 'DISMISSED']),
  resolutionNote: z
    .string()
    .trim()
    .min(5, 'Enter a resolution note of at least 5 characters.'),
});

type ResolutionFormValues = z.infer<typeof resolutionFormSchema>;

const statusOptions = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'OPEN', label: 'Open' },
  { value: 'UNDER_REVIEW', label: 'Under review' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'DISMISSED', label: 'Dismissed' },
];

const categoryOptions = [
  { value: 'ALL', label: 'All categories' },
  { value: 'PLACEMENT', label: 'Placement' },
  { value: 'EVALUATION', label: 'Evaluation' },
  { value: 'ATTENDANCE', label: 'Attendance' },
  { value: 'OTHER', label: 'Other' },
];

function statusVariant(
  status: AppealStatus
): 'warning' | 'secondary' | 'success' | 'destructive' {
  if (status === 'OPEN') return 'warning';
  if (status === 'UNDER_REVIEW') return 'secondary';
  if (status === 'RESOLVED') return 'success';
  return 'destructive';
}

interface AppealCardProps {
  appeal: DepartmentHeadAppealDTO;
  isMutating: boolean;
  onReview: (
    appealId: string,
    payload: ReviewDepartmentHeadAppealPayload
  ) => Promise<void>;
}

function AppealCard({ appeal, isMutating, onReview }: AppealCardProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResolutionFormValues>({
    resolver: zodResolver(resolutionFormSchema),
    defaultValues: { status: 'RESOLVED', resolutionNote: '' },
  });

  const studentProfile = appeal.student.studentProfile;

  return (
    <Card>
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle>{appeal.subject}</CardTitle>
            <p className="text-sm text-muted-foreground">
              Submitted {formatDate(appeal.createdAt)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant={statusVariant(appeal.status)}>
              {formatEnum(appeal.status)}
            </Badge>
            <Badge variant="outline">{formatEnum(appeal.category)}</Badge>
          </div>
        </div>
        <div className="grid gap-1 text-sm text-muted-foreground sm:grid-cols-2">
          <p>
            <span className="font-medium text-foreground">{appeal.student.name}</span>
            {' · '}
            Student ID: {studentProfile?.studentId ?? appeal.student.identifier}
          </p>
          <p>
            {studentProfile
              ? `${studentProfile.department} · ${formatEnum(studentProfile.program)} · Batch ${studentProfile.batch}`
              : appeal.student.email}
          </p>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="whitespace-pre-wrap text-sm leading-6 text-foreground">
          {appeal.description}
        </p>

        {appeal.evidenceDownloadUrl && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 p-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">
                {appeal.evidenceFileName ?? 'Supporting evidence'}
              </p>
              <p className="text-xs text-muted-foreground">
                {appeal.evidenceMimeType ?? 'Appeal attachment'}
                {appeal.evidenceSizeBytes !== null
                  ? ` · ${(appeal.evidenceSizeBytes / (1024 * 1024)).toFixed(2)} MB`
                  : ''}
              </p>
            </div>
            <a
              className="text-sm font-medium text-primary underline-offset-4 hover:underline"
              href={getAppealEvidenceDownloadUrl(appeal.id)}
              target="_blank"
              rel="noopener noreferrer"
            >
              View / Download Evidence
            </a>
          </div>
        )}

        {appeal.resolutionNote && (
          <div className="rounded-lg border border-border bg-primary-light/40 p-3">
            <p className="text-sm font-semibold text-foreground">
              Official response
            </p>
            <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">
              {appeal.resolutionNote}
            </p>
            {appeal.reviewedBy && (
              <p className="mt-2 text-xs text-muted-foreground">
                Reviewed by {appeal.reviewedBy.name}
                {appeal.resolvedAt
                  ? ` · ${formatDate(appeal.resolvedAt)}`
                  : ''}
              </p>
            )}
          </div>
        )}

        {(appeal.status === 'OPEN' || appeal.status === 'UNDER_REVIEW') && (
          <div className="space-y-3 border-t border-border pt-4">
            {appeal.status === 'OPEN' && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                isLoading={isMutating}
                onClick={() =>
                  void onReview(appeal.id, { status: 'UNDER_REVIEW' })
                }
              >
                Mark Under Review
              </Button>
            )}
            <form
              className="grid gap-3"
              onSubmit={handleSubmit((values) =>
                onReview(appeal.id, values)
              )}
            >
              <label
                className="text-sm font-medium text-foreground"
                htmlFor={`resolution-status-${appeal.id}`}
              >
                Decision
              </label>
              <Select
                id={`resolution-status-${appeal.id}`}
                options={[
                  { value: 'RESOLVED', label: 'Resolve appeal' },
                  { value: 'DISMISSED', label: 'Dismiss appeal' },
                ]}
                {...register('status')}
              />
              <label
                className="text-sm font-medium text-foreground"
                htmlFor={`resolution-note-${appeal.id}`}
              >
                Resolution note
              </label>
              <textarea
                id={`resolution-note-${appeal.id}`}
                rows={3}
                aria-invalid={Boolean(errors.resolutionNote)}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring aria-invalid:border-destructive"
                placeholder="Write the official response the student will see."
                {...register('resolutionNote')}
              />
              {errors.resolutionNote && (
                <p className="text-xs text-destructive" role="alert">
                  {errors.resolutionNote.message}
                </p>
              )}
              <div>
                <Button type="submit" size="sm" isLoading={isMutating}>
                  Submit Decision
                </Button>
              </div>
            </form>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function AppealsManagementPage() {
  const {
    filters,
    appeals,
    summary,
    pagination,
    isLoading,
    isMutating,
    errorMessage,
    updateFilters,
    setPage,
    refresh,
    review,
  } = useDepartmentHeadAppeals();
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function handleReview(
    appealId: string,
    payload: ReviewDepartmentHeadAppealPayload
  ): Promise<void> {
    setActionMessage(null);
    setActionError(null);
    try {
      await review(appealId, payload);
      setActionMessage('Appeal review was updated successfully.');
    } catch (error: unknown) {
      setActionError(
        error instanceof Error
          ? error.message
          : 'Unable to update this appeal.'
      );
    }
  }

  return (
    <RoleGuard allowedRoles={['DEPARTMENT_HEAD']}>
      <main className="space-y-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Student Appeals
          </h1>
          <p className="text-sm text-muted-foreground">
            Review student concerns, supporting evidence, and official responses.
          </p>
        </header>

        {actionMessage && (
          <Alert variant="success" title="Review updated">
            {actionMessage}
          </Alert>
        )}
        {actionError && (
          <Alert variant="error" title="Could not update appeal">
            {actionError}
          </Alert>
        )}
        {errorMessage && (
          <Alert variant="error" title="Could not load appeals">
            <p>{errorMessage}</p>
            <Button className="mt-3" size="sm" variant="outline" onClick={refresh}>
              Retry
            </Button>
          </Alert>
        )}

        <section
          aria-label="Appeal summary"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <SummaryCard label="Total appeals" value={summary?.total} />
          <SummaryCard label="Open · Needs triage" value={summary?.open} />
          <SummaryCard label="Under review" value={summary?.underReview} />
          <SummaryCard
            label="Resolved / Dismissed"
            value={
              summary ? summary.resolved + summary.dismissed : undefined
            }
          />
        </section>

        <Card>
          <CardContent className="grid gap-4 pt-6 md:grid-cols-[1fr_220px_220px]">
            <Input
              label="Search student or subject"
              placeholder="Name, student ID, or subject"
              value={filters.search}
              onChange={(event) =>
                updateFilters({ search: event.currentTarget.value })
              }
            />
            <Select
              label="Status"
              options={statusOptions}
              value={filters.status}
              onChange={(event) =>
                updateFilters({
                  status: event.currentTarget.value as AppealStatus | 'ALL',
                })
              }
            />
            <Select
              label="Category"
              options={categoryOptions}
              value={filters.category}
              onChange={(event) =>
                updateFilters({
                  category: event.currentTarget.value as AppealCategory | 'ALL',
                })
              }
            />
          </CardContent>
        </Card>

        {isLoading ? (
          <PageLoader message="Loading student appeals..." />
        ) : appeals.length === 0 ? (
          <Card>
            <EmptyState
              title="No appeals found"
              description="Try changing the status, category, or search filters."
            />
          </Card>
        ) : (
          <section aria-label="Appeal queue" className="space-y-4">
            {appeals.map((appeal) => (
              <AppealCard
                key={appeal.id}
                appeal={appeal}
                isMutating={isMutating === appeal.id}
                onReview={handleReview}
              />
            ))}
          </section>
        )}

        {pagination && pagination.totalItems > 0 && (
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Page {pagination.page} of {pagination.totalPages} ·{' '}
              {pagination.totalItems} appeals
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!pagination.hasPrevPage || isLoading}
                onClick={() => setPage(pagination.page - 1)}
              >
                Previous
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!pagination.hasNextPage || isLoading}
                onClick={() => setPage(pagination.page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </main>
    </RoleGuard>
  );
}

function SummaryCard({ label, value }: { label: string; value?: number }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {value === undefined ? (
          <div className="h-9 w-12 animate-pulse rounded bg-muted" />
        ) : (
          <p className="text-3xl font-semibold text-foreground">{value}</p>
        )}
      </CardContent>
    </Card>
  );
}
