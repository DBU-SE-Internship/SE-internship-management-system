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
import { YearPicker } from '@/components/ui/year-picker';
import {
  fetchPlacementApplication,
  fetchPlacementApplicationStudentGroups,
  fetchPlacementApplicationSummary,
} from '../api/placement-management.api';
import type {
  PlacementApplication,
  PlacementApplicationsFilters,
  PlacementApplicationParticipation,
  PlacementApplicationStudentGroupsFilters,
  PlacementApplicationStudentGroupsResult,
  PlacementApplicationSummary,
} from '../types/placement-management.types';

const PAGE_SIZE = 10;
const CURRENT_YEAR = String(new Date().getFullYear());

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

type ApplicationSummaryState =
  | { key: string; status: 'loading' }
  | { key: string; status: 'success'; data: PlacementApplicationSummary }
  | { key: string; status: 'error'; errorMessage: string };

type ApplicationDetailState =
  | { key: string; status: 'loading' }
  | { key: string; status: 'success'; data: PlacementApplication }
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

function isSafeDocumentUrl(value: string): boolean {
  if (value.startsWith('/') && !value.startsWith('//')) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

function statusVariant(status: PlacementApplication['status']) {
  if (status === 'APPROVED') return 'success';
  if (status === 'REJECTED') return 'destructive';
  if (status === 'PENDING') return 'warning';
  return 'outline';
}

function DetailValue({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">{value}</p>
    </div>
  );
}

function ApplicationDetails({ application }: { application: PlacementApplication }) {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle>{application.student.fullName}</CardTitle>
            <CardDescription>
              {application.student.studentId || 'No student ID'} ·{' '}
              {application.student.email}
            </CardDescription>
          </div>
          <Badge variant={statusVariant(application.status)}>
            {formatStatus(application.status)}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <DetailValue label="Company" value={application.opportunity.companyName} />
          <DetailValue label="Opportunity" value={application.opportunity.title} />
          <DetailValue label="Academic year" value={application.opportunity.academicYear} />
          <DetailValue label="Preference rank" value={`#${application.priority}`} />
          <DetailValue label="Preferred position" value={application.preferredPosition || 'Not specified'} />
          <DetailValue label="Preferred location" value={application.preferredLocation} />
          <DetailValue
            label="CGPA (current / submission snapshot)"
            value={`${application.student.cgpa ?? 'Not recorded'} / ${application.cgpaSnapshot ?? 'Not recorded'}`}
          />
          <DetailValue
            label="Opportunity capacity"
            value={`${application.opportunity.remainingSlots} of ${application.opportunity.totalSlots} remaining`}
          />
          <DetailValue label="Department" value={application.student.department || 'Not recorded'} />
          <DetailValue label="Program" value={application.student.program || 'Not recorded'} />
          <DetailValue label="Batch" value={application.student.batch || 'Not recorded'} />
          <DetailValue label="Gender" value={application.student.gender || 'Not recorded'} />
          <DetailValue label="Minimum GPA" value={String(application.opportunity.minimumGpa ?? 'Not set')} />
          <DetailValue label="Submitted" value={formatDate(application.createdAt)} />
          <DetailValue label="Reviewed" value={formatDate(application.reviewedAt)} />
          <DetailValue label="Last updated" value={formatDate(application.updatedAt)} />
        </div>

        <DetailValue
          label="Skills"
          value={application.skills.length > 0 ? application.skills.join(', ') : 'None recorded'}
        />
        <DetailValue
          label="Required skills"
          value={
            application.opportunity.requiredSkills.length > 0
              ? application.opportunity.requiredSkills.join(', ')
              : 'None specified'
          }
        />
        <DetailValue
          label="Previous experience"
          value={application.previousExperience || 'Not provided'}
        />
        <DetailValue label="Cover note" value={application.coverNote || 'Not provided'} />
        {application.reviewNote && (
          <DetailValue label="Review note" value={application.reviewNote} />
        )}

        {(application.resumeUrl || application.certificateUrl) && (
          <div className="flex flex-wrap gap-4 text-sm">
            {application.resumeUrl && isSafeDocumentUrl(application.resumeUrl) && (
              <a
                className="text-primary underline underline-offset-2"
                href={application.resumeUrl}
                target="_blank"
                rel="noreferrer"
              >
                {application.resumeFileName || 'View resume'}
              </a>
            )}
            {application.certificateUrl &&
              isSafeDocumentUrl(application.certificateUrl) && (
                <a
                  className="text-primary underline underline-offset-2"
                  href={application.certificateUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  {application.certificateFileName || 'View certificate'}
                </a>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function PlacementApplicationsPanel() {
  const [academicYearInput, setAcademicYearInput] = useState(CURRENT_YEAR);
  const [academicYear, setAcademicYear] = useState(CURRENT_YEAR);
  const [status, setStatus] = useState<PlacementApplicationsFilters['status']>();
  const [participation, setParticipation] =
    useState<PlacementApplicationParticipation>('APPLIED');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedApplicationId, setSelectedApplicationId] = useState('');
  const [listState, setListState] = useState<ApplicationListState>({
    key: '',
    status: 'loading',
  });
  const [summaryState, setSummaryState] = useState<ApplicationSummaryState>({
    key: '',
    status: 'loading',
  });
  const [detailState, setDetailState] = useState<ApplicationDetailState>({
    key: '',
    status: 'loading',
  });
  const [detailReloadKey, setDetailReloadKey] = useState(0);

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
  const summaryRequestKey = `${academicYear}|${reloadKey}`;
  const detailRequestKey = `${selectedApplicationId}|${detailReloadKey}`;

  useEffect(() => {
    let active = true;
    void fetchPlacementApplicationStudentGroups(filters)
      .then((result) => {
        if (!active) return;
        setListState({ key: listRequestKey, status: 'success', data: result });
        setSelectedApplicationId(result.items[0]?.applications[0]?.id ?? '');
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

  useEffect(() => {
    let active = true;
    void fetchPlacementApplicationSummary(academicYear)
      .then((summary) => {
        if (!active) return;
        setSummaryState({
          key: summaryRequestKey,
          status: 'success',
          data: summary,
        });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setSummaryState({
          key: summaryRequestKey,
          status: 'error',
          errorMessage: getErrorMessage(error),
        });
      });
    return () => {
      active = false;
    };
  }, [academicYear, summaryRequestKey]);

  useEffect(() => {
    if (!selectedApplicationId) return;
    let active = true;
    void fetchPlacementApplication(selectedApplicationId)
      .then((application) => {
        if (!active) return;
        setDetailState({
          key: detailRequestKey,
          status: 'success',
          data: application,
        });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setDetailState({
          key: detailRequestKey,
          status: 'error',
          errorMessage: getErrorMessage(error),
        });
      });
    return () => {
      active = false;
    };
  }, [selectedApplicationId, detailRequestKey]);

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
  const summary =
    summaryState.key === summaryRequestKey && summaryState.status === 'success'
      ? summaryState.data
      : null;
  const summaryLoading =
    summaryState.key !== summaryRequestKey || summaryState.status === 'loading';
  const summaryError =
    summaryState.key === summaryRequestKey && summaryState.status === 'error'
      ? summaryState.errorMessage
      : null;
  const selectedApplication =
    detailState.key === detailRequestKey && detailState.status === 'success'
      ? detailState.data
      : null;
  const detailLoading =
    Boolean(selectedApplicationId) &&
    (detailState.key !== detailRequestKey || detailState.status === 'loading');
  const detailError =
    detailState.key === detailRequestKey && detailState.status === 'error'
      ? detailState.errorMessage
      : null;

  function applyFilters() {
    setPage(1);
    setAcademicYear(academicYearInput.trim());
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Student applications</CardTitle>
        <CardDescription>
          Browse and inspect persisted applications. Matching uses all eligible
          applications for the run&apos;s academic year, regardless of these
          display filters.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_200px_240px_auto]">
          <YearPicker
            label="Academic year"
            value={academicYearInput}
            onChange={setAcademicYearInput}
          />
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
          <Button variant="outline" onClick={applyFilters}>
            Apply filters
          </Button>
        </div>

        {summaryLoading ? (
          <PageLoader message="Loading application statistics..." />
        ) : summaryError ? (
          <Alert variant="error" title="Could not load application statistics">
            <p>{summaryError}</p>
            <Button
              className="mt-3"
              size="sm"
              variant="outline"
              onClick={() => setReloadKey((current) => current + 1)}
            >
              Retry
            </Button>
          </Alert>
        ) : summary ? (
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-border bg-card p-4">
              <p className="text-sm text-muted-foreground">
                Active students · {summary.academicYear}
              </p>
              <p className="mt-1 text-2xl font-semibold text-foreground">
                {summary.totalActiveStudents}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-card p-4">
              <p className="text-sm text-muted-foreground">
                Students who applied
              </p>
              <p className="mt-1 text-2xl font-semibold text-foreground">
                {summary.studentsWithApplications}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-card p-4">
              <p className="text-sm text-muted-foreground">
                Students who did not apply
              </p>
              <p className="mt-1 text-2xl font-semibold text-foreground">
                {summary.studentsWithoutApplications}
              </p>
            </div>
          </div>
        ) : null}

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
                            <th className="px-4 py-3 font-medium">Details</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {group.applications.map((application) => (
                            <tr
                              key={application.id}
                              className={
                                application.id === selectedApplicationId
                                  ? 'bg-primary-light/40'
                                  : ''
                              }
                            >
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
                                <Badge variant={statusVariant(application.status)}>
                                  {formatStatus(application.status)}
                                </Badge>
                              </td>
                              <td className="px-4 py-3 text-muted-foreground">
                                {formatDate(application.createdAt)}
                              </td>
                              <td className="px-4 py-3">
                                <Button
                                  size="sm"
                                  variant={
                                    application.id === selectedApplicationId
                                      ? 'primary'
                                      : 'outline'
                                  }
                                  onClick={() =>
                                    setSelectedApplicationId(application.id)
                                  }
                                >
                                  Inspect
                                </Button>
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
            {detailLoading ? (
              <PageLoader message="Loading application details..." />
            ) : detailError ? (
              <Alert variant="error" title="Could not load application details">
                <p>{detailError}</p>
                <Button
                  className="mt-3"
                  size="sm"
                  variant="outline"
                  onClick={() => setDetailReloadKey((current) => current + 1)}
                >
                  Retry
                </Button>
              </Alert>
            ) : selectedApplication ? (
              <ApplicationDetails application={selectedApplication} />
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  );
}
