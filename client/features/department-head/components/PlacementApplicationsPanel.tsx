'use client';

import { useEffect, useMemo, useState } from 'react';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { fetchPlacementApplicationStudentGroups } from '../api/placement-management.api';
import type {
  PlacementApplication,
  PlacementApplicationsFilters,
  PlacementApplicationParticipation,
  PlacementApplicationStudentGroupsFilters,
  PlacementApplicationStudentGroupsResult,
  PlacementMatchingResult,
} from '../types/placement-management.types';

const PAGE_SIZE = 10;

const APPLICATION_STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'WITHDRAWN', label: 'Withdrawn' },
];

const APPLICATION_PARTICIPATION_OPTIONS = [
  { value: 'APPLIED', label: 'Students who applied' },
  { value: 'NOT_APPLIED', label: 'Students who did not apply' },
];

type ApplicationListState =
  | { key: string; status: 'loading' }
  | {
      key: string;
      status: 'success';
      data: PlacementApplicationStudentGroupsResult;
    }
  | { key: string; status: 'error'; errorMessage: string };

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'The request could not be completed.';
}

function formatDate(value: string | null): string {
  if (!value) return 'Not recorded';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Invalid date' : date.toLocaleString();
}

function formatStatus(status: PlacementApplication['status']): string {
  return status.charAt(0) + status.slice(1).toLowerCase();
}

function isApplicationStatus(
  value: string
): value is NonNullable<PlacementApplicationsFilters['status']> {
  return (
    value === 'PENDING' ||
    value === 'APPROVED' ||
    value === 'REJECTED' ||
    value === 'WITHDRAWN'
  );
}

function isApplicationParticipation(
  value: string
): value is PlacementApplicationParticipation {
  return value === 'APPLIED' || value === 'NOT_APPLIED';
}

function statusVariant(status: PlacementApplication['status']) {
  if (status === 'APPROVED') return 'success';
  if (status === 'REJECTED') return 'destructive';
  if (status === 'PENDING') return 'warning';
  return 'outline';
}

function matchingStatusForApplication(
  application: PlacementApplication,
  matchingResult: PlacementMatchingResult | null | undefined
): { label: string; variant: 'success' | 'warning' | 'destructive' | 'outline' } | null {
  if (!matchingResult) return null;
  const studentResults = matchingResult.applications.filter(
    (item) => item.student.userId === application.student.userId
  );
  const allocated = studentResults.find(
    (item) =>
      item.applicationId === application.id &&
      item.allocation.status === 'ALLOCATED' &&
      item.allocation.selected
  );
  if (allocated) return { label: 'Allocated', variant: 'success' };

  const studentIsAllocated = studentResults.some(
    (item) =>
      item.allocation.status === 'ALLOCATED' &&
      item.allocation.selected
  );
  if (studentIsAllocated) {
    return { label: 'Not selected', variant: 'outline' };
  }

  const studentNeedsReview = studentResults.some(
    (item) =>
      item.eligibility.status === 'MANUAL_REVIEW' ||
      item.allocation.status === 'MANUAL_REVIEW'
  );
  if (studentNeedsReview) {
    return { label: 'Manual review', variant: 'warning' };
  }

  return { label: 'Unallocated', variant: 'outline' };
}

export function PlacementApplicationsPanel({
  academicYear,
  matchingResult,
}: {
  academicYear: string;
  matchingResult?: PlacementMatchingResult | null;
}) {
  const [status, setStatus] = useState<PlacementApplicationsFilters['status']>();
  const [participation, setParticipation] =
    useState<PlacementApplicationParticipation>('APPLIED');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [listState, setListState] = useState<ApplicationListState>({
    key: '',
    status: 'loading',
  });

  const filters = useMemo<PlacementApplicationStudentGroupsFilters>(
    () => ({
      page,
      limit: PAGE_SIZE,
      academicYear,
      ...(status ? { status } : {}),
      participation,
    }),
    [page, academicYear, status, participation]
  );
  const listRequestKey = [
    filters.page,
    filters.limit,
    filters.academicYear ?? '',
    filters.status ?? '',
    filters.participation,
    reloadKey,
  ].join('|');

  useEffect(() => {
    let active = true;
    void fetchPlacementApplicationStudentGroups(filters)
      .then((result) => {
        if (!active) return;
        setListState({ key: listRequestKey, status: 'success', data: result });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setListState({
          key: listRequestKey,
          status: 'error',
          errorMessage: getErrorMessage(error),
        });
      });
    return () => {
      active = false;
    };
  }, [filters, listRequestKey]);

  const list =
    listState.key === listRequestKey && listState.status === 'success'
      ? listState.data
      : null;
  const listLoading =
    listState.key !== listRequestKey || listState.status === 'loading';
  const listError =
    listState.key === listRequestKey && listState.status === 'error'
      ? listState.errorMessage
      : null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Student applications</CardTitle>
        <CardDescription>
          Applications from eligible student batches for application year {academicYear}.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid items-end gap-3 sm:grid-cols-2">
          <Select
            label="Application status"
            options={APPLICATION_STATUS_OPTIONS}
            value={status ?? ''}
            onChange={(event) => {
              const nextStatus = event.target.value;
              setStatus(isApplicationStatus(nextStatus) ? nextStatus : undefined);
              setPage(1);
            }}
          />
          <Select
            label="Student application filter"
            options={APPLICATION_PARTICIPATION_OPTIONS}
            value={participation}
            onChange={(event) => {
              if (!isApplicationParticipation(event.target.value)) return;
              setParticipation(event.target.value);
              setPage(1);
            }}
          />
        </div>

        {listLoading ? (
          <PageLoader message="Loading student applications..." />
        ) : listError ? (
          <Alert variant="error" title="Could not load student applications">
            <p>{listError}</p>
            <Button
              className="mt-3"
              size="sm"
              variant="outline"
              onClick={() => setReloadKey((current) => current + 1)}
            >
              Retry
            </Button>
          </Alert>
        ) : !list || list.items.length === 0 ? (
          <EmptyState
            title={
              participation === 'APPLIED'
                ? 'No students who applied'
                : 'No students without applications'
            }
            description={`No active students match this filter for academic year ${academicYear}.`}
          />
        ) : (
          <>
            <div className="space-y-2">
              {list.items.map((group) => (
                <details
                  key={group.student.userId}
                  className="rounded-lg border border-border bg-card"
                >
                  <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-[220px] flex-1">
                      <p className="font-medium text-foreground">
                        {group.student.fullName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {group.student.studentId || 'No student ID'} ·{' '}
                        {group.student.email}
                      </p>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {group.applications.length === 0
                        ? `No application for ${academicYear}`
                        : `${group.applications.length} preference${group.applications.length === 1 ? '' : 's'} · expand to see company choices`}
                    </p>
                  </summary>
                  <div className="overflow-x-auto border-t border-border">
                    {group.applications.length === 0 ? (
                      <p className="px-4 py-4 text-sm text-muted-foreground">
                        This active student has not submitted an application for {academicYear}.
                      </p>
                    ) : (
                      <table className="w-full min-w-[760px] text-left text-sm">
                        <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                          <tr>
                            <th className="px-4 py-3 font-medium">Company / opportunity</th>
                            <th className="px-4 py-3 font-medium">Preference</th>
                            <th className="px-4 py-3 font-medium">Status</th>
                            <th className="px-4 py-3 font-medium">Submitted</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {group.applications.map((application) => (
                            <tr key={application.id}>
                              <td className="px-4 py-3">
                                <p className="font-medium text-foreground">
                                  {application.opportunity.companyName}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {application.opportunity.title}
                                </p>
                              </td>
                              <td className="px-4 py-3 text-foreground">
                                #{application.priority}
                              </td>
                              <td className="px-4 py-3">
                                {(() => {
                                  const placementStatus =
                                    matchingStatusForApplication(
                                      application,
                                      matchingResult
                                    );
                                  return (
                                    <Badge
                                      variant={
                                        placementStatus?.variant ??
                                        statusVariant(application.status)
                                      }
                                    >
                                      {placementStatus?.label ??
                                        formatStatus(application.status)}
                                    </Badge>
                                  );
                                })()}
                              </td>
                              <td className="px-4 py-3 text-muted-foreground">
                                {formatDate(application.createdAt)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </details>
              ))}
            </div>
            {list.pagination.totalPages > 1 && (
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-muted-foreground">
                  Page {list.pagination.page} of {list.pagination.totalPages}
                </p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!list.pagination.hasPrevPage}
                    onClick={() => setPage((current) => current - 1)}
                  >
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!list.pagination.hasNextPage}
                    onClick={() => setPage((current) => current + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
