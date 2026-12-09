'use client';

import { useEffect, useMemo, useState } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { YearPicker } from '@/components/ui/year-picker';
import {
  createPlacementRun,
  deletePlacementRun,
  fetchPlacementRun,
  fetchPlacementRuns,
  finalizePlacementRun,
  generatePlacementRun,
  reviewPlacementRun,
} from '../api/placement-management.api';
import { PlacementApplicationsPanel } from './PlacementApplicationsPanel';
import {
  createPlacementRunSchema,
  finalizePlacementRunSchema,
  placementMatchingResultSchema,
  type CreatePlacementRunValues,
  type FinalizePlacementRunValues,
} from '../schemas/placement-management.schema';
import type {
  PlacementMatchingApplication,
  PlacementMatchingOpportunity,
  PlacementMatchingResult,
  PlacementRun,
  PlacementRunFilters,
  PlacementRunListResult,
  PlacementRunStatus,
  PlacementRunSummary,
} from '../types/placement-management.types';

const PAGE_SIZE = 10;
const CURRENT_YEAR = String(new Date().getFullYear());

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'PENDING', label: 'Ready to match' },
  { value: 'RUNNING', label: 'Processing' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'FAILED', label: 'Failed' },
  { value: 'FINALIZED', label: 'Finalized' },
];

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'The request could not be completed.';
}

function formatStatus(status: PlacementRunStatus): string {
  const labels: Record<PlacementRunStatus, string> = {
    PENDING: 'Ready to match',
    RUNNING: 'Processing',
    COMPLETED: 'Completed',
    FAILED: 'Failed',
    FINALIZED: 'Finalized',
  };
  return labels[status];
}

function statusVariant(status: PlacementRunStatus) {
  if (status === 'FINALIZED') return 'success';
  if (status === 'FAILED') return 'destructive';
  if (status === 'RUNNING') return 'primary';
  if (status === 'COMPLETED') return 'warning';
  return 'outline';
}

function runStateLabel(run: PlacementRunSummary): string {
  if (run.status === 'FAILED') return 'Matching failed';
  if (run.status === 'RUNNING') return 'Matching is processing';
  if (run.status === 'FINALIZED') return 'Finalized';
  if (run.status === 'COMPLETED' && run.reviewStatus === 'PENDING') {
    return 'Awaiting Department Head review';
  }
  if (run.status === 'COMPLETED' && run.reviewStatus === 'APPROVED') {
    return 'Approved; awaiting finalization';
  }
  if (run.status === 'COMPLETED' && run.reviewStatus === 'REJECTED') {
    return 'Review rejected';
  }
  return 'Ready to run matching';
}

function formatDateTime(value: string | null): string {
  if (!value) return 'Not recorded';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Invalid date' : date.toLocaleString();
}

function formatScore(value: number | null): string {
  return value === null ? 'Not available' : `${value.toFixed(1)} / 100`;
}

function parseMatchingResult(run: PlacementRun): PlacementMatchingResult | null {
  const parsed = placementMatchingResultSchema.safeParse(run.provisionalResults);
  return parsed.success ? parsed.data : null;
}

function isManualReview(application: PlacementMatchingApplication): boolean {
  return (
    application.eligibility.status === 'MANUAL_REVIEW' ||
    application.allocation.status === 'MANUAL_REVIEW'
  );
}

function decisionReasons(application: PlacementMatchingApplication): string[] {
  return [...application.eligibility.reasons, ...application.allocation.reasons];
}

function StudentSummary({
  application,
}: {
  application: PlacementMatchingApplication;
}) {
  const { student } = application;
  return (
    <div>
      <p className="font-medium text-foreground">{student.fullName}</p>
      <p className="text-xs text-muted-foreground">
        {student.studentId || 'No student ID'} · {student.department || 'Department not recorded'}
      </p>
    </div>
  );
}

interface StudentPreferenceGroup {
  studentId: string;
  applications: PlacementMatchingApplication[];
  allocatedApplication: PlacementMatchingApplication | null;
  hasManualReview: boolean;
}

function groupApplicationsByStudent(
  applications: PlacementMatchingApplication[]
): StudentPreferenceGroup[] {
  const grouped = new Map<string, PlacementMatchingApplication[]>();
  for (const application of applications) {
    const studentApplications = grouped.get(application.student.userId) ?? [];
    studentApplications.push(application);
    grouped.set(application.student.userId, studentApplications);
  }

  return Array.from(grouped, ([studentId, studentApplications]) => {
    const sortedApplications = [...studentApplications].sort(
      (left, right) => left.preferenceRank - right.preferenceRank
    );
    return {
      studentId,
      applications: sortedApplications,
      allocatedApplication:
        sortedApplications.find(
          (application) =>
            application.allocation.status === 'ALLOCATED' &&
            application.allocation.selected
        ) ?? null,
      hasManualReview: sortedApplications.some(isManualReview),
    };
  }).sort((left, right) =>
    left.applications[0].student.fullName.localeCompare(
      right.applications[0].student.fullName
    )
  );
}

function ApplicationDecisionTable({
  applications,
  showStudent = true,
}: {
  applications: PlacementMatchingApplication[];
  showStudent?: boolean;
}) {
  if (applications.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        No preferences to display.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[920px] text-left text-sm">
        <thead className="border-b border-border bg-muted/40 text-muted-foreground">
          <tr>
            {showStudent && <th className="px-4 py-3 font-medium">Student</th>}
            <th className="px-4 py-3 font-medium">Company / opportunity</th>
            <th className="px-4 py-3 font-medium">Preference</th>
            <th className="px-4 py-3 font-medium">Score</th>
            <th className="px-4 py-3 font-medium">Eligibility</th>
            <th className="px-4 py-3 font-medium">Decision and reasons</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {applications.map((application) => (
            <tr key={application.applicationId} className="align-top">
              {showStudent && (
                <td className="px-4 py-4">
                  <StudentSummary application={application} />
                </td>
              )}
              <td className="px-4 py-4">
                <p className="font-medium text-foreground">
                  {application.opportunity?.companyName || 'Opportunity unavailable'}
                </p>
                <p className="text-xs text-muted-foreground">
                  {application.opportunity?.title || 'No opportunity linked'}
                </p>
              </td>
              <td className="px-4 py-4 text-foreground">
                #{application.preferenceRank}
                {application.preferredPosition && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {application.preferredPosition}
                  </p>
                )}
              </td>
              <td className="px-4 py-4">
                <p className="font-medium text-foreground">
                  {formatScore(application.score.finalScore)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  GPA {formatScore(application.score.gpaScore)}
                  <br />
                  Skills {formatScore(application.score.skillMatchScore)}
                  <br />
                  Location {formatScore(application.score.locationMatchScore)}
                </p>
                {application.score.unavailableCriteria.length > 0 && (
                  <p className="mt-1 max-w-[190px] text-xs text-secondary-foreground">
                    Missing: {application.score.unavailableCriteria.join(', ')}
                  </p>
                )}
              </td>
              <td className="px-4 py-4">
                <Badge
                  variant={
                    application.eligibility.status === 'ELIGIBLE'
                      ? 'success'
                      : application.eligibility.status === 'INELIGIBLE'
                        ? 'destructive'
                        : 'warning'
                  }
                >
                  {application.eligibility.status.replace('_', ' ')}
                </Badge>
              </td>
              <td className="max-w-[360px] px-4 py-4">
                <Badge
                  variant={
                    application.allocation.status === 'ALLOCATED'
                      ? 'success'
                      : application.allocation.status === 'MANUAL_REVIEW'
                        ? 'warning'
                        : 'outline'
                  }
                >
                  {application.allocation.status.replace('_', ' ')}
                </Badge>
                <ul className="mt-2 list-inside list-disc space-y-1 text-xs text-muted-foreground">
                  {decisionReasons(application).length > 0 ? (
                    decisionReasons(application).map((reason, index) => (
                      <li key={`${application.applicationId}-${index}`}>
                        {reason}
                      </li>
                    ))
                  ) : (
                    <li>
                      {application.allocation.selected
                        ? 'Allocated by the matching run.'
                        : 'No additional matching notes.'}
                    </li>
                  )}
                </ul>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StudentPreferenceGroupsTable({
  groups,
}: {
  groups: StudentPreferenceGroup[];
}) {
  if (groups.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        No students in this group.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {groups.map((group) => {
        const firstApplication = group.applications[0];
        const isAllocated = group.allocatedApplication !== null;
        const statusLabel = isAllocated
          ? 'Allocated'
          : group.hasManualReview
            ? 'Manual review'
            : 'Unallocated';
        const statusVariant = isAllocated
          ? 'success'
          : group.hasManualReview
            ? 'warning'
            : 'outline';

        return (
          <details
            key={group.studentId}
            className="rounded-lg border border-border bg-card"
          >
            <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-[220px] flex-1">
                <StudentSummary application={firstApplication} />
                <p className="mt-1 text-xs text-muted-foreground">
                  {group.applications.length} preference
                  {group.applications.length === 1 ? '' : 's'} · expand to see company choices
                </p>
              </div>
              <div className="text-left sm:text-right">
                <Badge variant={statusVariant}>{statusLabel}</Badge>
                {group.allocatedApplication && (
                  <p className="mt-1 text-sm font-medium text-foreground">
                    {group.allocatedApplication.opportunity?.companyName ||
                      'Opportunity unavailable'}{' '}
                    · preference #{group.allocatedApplication.preferenceRank}
                  </p>
                )}
              </div>
            </summary>
            <div className="border-t border-border px-2">
              <ApplicationDecisionTable
                applications={group.applications}
                showStudent={false}
              />
            </div>
          </details>
        );
      })}
    </div>
  );
}

function CapacityReview({
  opportunities,
}: {
  opportunities: PlacementMatchingOpportunity[];
}) {
  if (opportunities.length === 0) {
    return (
      <EmptyState
        title="No opportunities were evaluated"
        description="There were no persisted opportunities for this run's academic year."
      />
    );
  }

  return (
    <div className="space-y-4">
      {opportunities.map((opportunity) => {
        const totalCapacityIsConsistent =
          opportunity.remainingSlots <= opportunity.totalSlots &&
          opportunity.allocatedTotal <= opportunity.remainingSlots;
        const remainingAfterRun = totalCapacityIsConsistent
          ? opportunity.remainingSlots - opportunity.allocatedTotal
          : null;
        const genderCapacityIsConsistent =
          !opportunity.genderCapacityConfigured ||
          (opportunity.maleCapacity !== null &&
            opportunity.femaleCapacity !== null &&
            opportunity.maleCapacity + opportunity.femaleCapacity ===
              opportunity.totalSlots &&
            opportunity.genderUsageKnown &&
            opportunity.maleUsedBeforeRun + opportunity.allocatedMale <=
              opportunity.maleCapacity &&
            opportunity.femaleUsedBeforeRun + opportunity.allocatedFemale <=
              opportunity.femaleCapacity);
        const capacityNeedsReview =
          !totalCapacityIsConsistent || !genderCapacityIsConsistent;
        return (
          <Card key={opportunity.capacityId}>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <CardTitle>{opportunity.title}</CardTitle>
                  <CardDescription>{opportunity.companyName}</CardDescription>
                </div>
                {capacityNeedsReview && (
                  <Badge variant="destructive">Capacity needs review</Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <CapacityValue label="Total capacity" value={String(opportunity.totalSlots)} />
                <CapacityValue
                  label="Previously used (capacity record)"
                  value={
                    totalCapacityIsConsistent
                      ? String(opportunity.totalSlots - opportunity.remainingSlots)
                      : 'Needs review'
                  }
                />
                <CapacityValue label="Allocated in this run" value={String(opportunity.allocatedTotal)} />
                <CapacityValue
                  label="Available after this run"
                  value={remainingAfterRun === null ? 'Needs review' : String(remainingAfterRun)}
                />
              </div>
              {opportunity.genderCapacityConfigured ? (
                opportunity.genderUsageKnown ? (
                  <div className="grid gap-3 rounded-lg border border-border p-3 text-sm sm:grid-cols-2">
                    <CapacityValue
                      label="Male quota used / capacity"
                      value={`${opportunity.maleUsedBeforeRun + opportunity.allocatedMale} / ${opportunity.maleCapacity ?? 'Unknown'} (${opportunity.allocatedMale} this run)`}
                    />
                    <CapacityValue
                      label="Female quota used / capacity"
                      value={`${opportunity.femaleUsedBeforeRun + opportunity.allocatedFemale} / ${opportunity.femaleCapacity ?? 'Unknown'} (${opportunity.allocatedFemale} this run)`}
                    />
                  </div>
                ) : (
                  <Alert variant="warning" title="Historical gender-quota usage is unresolved">
                    Quota totals and remaining gender-specific positions cannot be reported safely.
                  </Alert>
                )
              ) : (
                <p className="text-sm text-muted-foreground">
                  Gender-specific capacity is not configured for this opportunity.
                </p>
              )}
              {opportunity.manualReviewReasons.length > 0 && (
                <ul className="list-inside list-disc space-y-1 text-sm text-secondary-foreground">
                  {opportunity.manualReviewReasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

function CapacityValue({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-semibold text-foreground">{value}</p>
    </div>
  );
}

type PlacementRunsListState =
  | { key: string; status: 'loading' }
  | {
      key: string;
      status: 'success';
      data: PlacementRunListResult;
    }
  | { key: string; status: 'error'; errorMessage: string };

type PlacementRunDetailState =
  | { key: string; status: 'loading' }
  | { key: string; status: 'success'; data: PlacementRun }
  | { key: string; status: 'error'; errorMessage: string };

export function PlacementManagementPage() {
  const [filterYearInput, setFilterYearInput] = useState(CURRENT_YEAR);
  const [academicYearFilter, setAcademicYearFilter] = useState(CURRENT_YEAR);
  const [statusFilter, setStatusFilter] = useState<PlacementRunStatus | ''>('');
  const [page, setPage] = useState(1);
  const [reloadListKey, setReloadListKey] = useState(0);
  const [selectedRunId, setSelectedRunId] = useState('');
  const [listState, setListState] = useState<PlacementRunsListState>({
    key: '',
    status: 'loading',
  });
  const [detailState, setDetailState] = useState<PlacementRunDetailState>({
    key: '',
    status: 'loading',
  });
  const [detailReloadKey, setDetailReloadKey] = useState(0);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [mutationMessage, setMutationMessage] = useState<string | null>(null);
  const [activeAction, setActiveAction] = useState<string | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [acknowledgedManualReview, setAcknowledgedManualReview] = useState(false);

  const filters = useMemo<PlacementRunFilters>(() => ({
    page,
    limit: PAGE_SIZE,
    ...(academicYearFilter ? { academicYear: academicYearFilter } : {}),
    ...(statusFilter ? { status: statusFilter } : {}),
  }), [page, academicYearFilter, statusFilter]);
  const listRequestKey = [
    filters.page,
    filters.limit,
    filters.academicYear ?? '',
    filters.status ?? '',
    reloadListKey,
  ].join('|');
  const detailRequestKey = `${selectedRunId}|${detailReloadKey}`;

  const createForm = useForm<CreatePlacementRunValues>({
    resolver: zodResolver(createPlacementRunSchema),
    defaultValues: { academicYear: CURRENT_YEAR },
  });
  const createAcademicYear = useWatch({
    control: createForm.control,
    name: 'academicYear',
  });
  const {
    control,
    register,
    handleSubmit: handleFinalizeSubmit,
    reset: resetFinalizeForm,
    formState: { errors: dateErrors, isSubmitting: isFinalizing },
  } = useForm<FinalizePlacementRunValues>({
    resolver: zodResolver(finalizePlacementRunSchema),
    defaultValues: { placements: [] },
  });
  const { fields } = useFieldArray({ control, name: 'placements' });

  useEffect(() => {
    let active = true;
    void fetchPlacementRuns(filters)
      .then((result) => {
        if (!active) return;
        setListState({ key: listRequestKey, status: 'success', data: result });
        setSelectedRunId((current) => current || result.items[0]?.id || '');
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
    if (!selectedRunId) return;
    let active = true;
    void fetchPlacementRun(selectedRunId)
      .then((run) => {
        if (!active) return;
        setDetailState({
          key: detailRequestKey,
          status: 'success',
          data: run,
        });
        setAcknowledgedManualReview(false);
        setReviewNote(run.reviewNote ?? '');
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
  }, [selectedRunId, detailRequestKey]);

  const runs =
    listState.key === listRequestKey && listState.status === 'success'
      ? listState.data.items
      : [];
  const pagination =
    listState.key === listRequestKey && listState.status === 'success'
      ? listState.data.pagination
      : null;
  const listLoading =
    listState.key !== listRequestKey || listState.status === 'loading';
  const listError =
    listState.key === listRequestKey && listState.status === 'error'
      ? listState.errorMessage
      : null;
  const selectedRun =
    detailState.key === detailRequestKey && detailState.status === 'success'
      ? detailState.data
      : null;
  const detailLoading =
    Boolean(selectedRunId) &&
    (detailState.key !== detailRequestKey || detailState.status === 'loading');
  const detailError =
    detailState.key === detailRequestKey && detailState.status === 'error'
      ? detailState.errorMessage
      : null;

  const matchingResult = useMemo(
    () => (selectedRun ? parseMatchingResult(selectedRun) : null),
    [selectedRun]
  );
  const studentPreferenceGroups = useMemo(
    () => groupApplicationsByStudent(matchingResult?.applications ?? []),
    [matchingResult]
  );
  const allocatedStudentGroups = useMemo(
    () =>
      studentPreferenceGroups.filter(
        (group) => group.allocatedApplication !== null
      ),
    [studentPreferenceGroups]
  );
  const manualReviewStudentGroups = useMemo(
    () =>
      studentPreferenceGroups.filter(
        (group) =>
          group.allocatedApplication === null && group.hasManualReview
      ),
    [studentPreferenceGroups]
  );
  const unallocatedStudentGroups = useMemo(
    () =>
      studentPreferenceGroups.filter(
        (group) =>
          group.allocatedApplication === null && !group.hasManualReview
      ),
    [studentPreferenceGroups]
  );
  const allocatedApplications = useMemo(
    () => matchingResult?.applications.filter(
      (application) =>
        application.allocation.status === 'ALLOCATED' &&
        application.allocation.selected
    ) ?? [],
    [matchingResult]
  );
  const manualReviewApplications = useMemo(
    () =>
      manualReviewStudentGroups.flatMap((group) =>
        group.applications.filter(isManualReview)
      ),
    [manualReviewStudentGroups]
  );
  const matchingGeneratedAt = matchingResult?.generatedAt ?? '';

  useEffect(() => {
    if (!matchingResult) {
      resetFinalizeForm({ placements: [] });
      return;
    }
    resetFinalizeForm({
      placements: allocatedApplications.map((application) => ({
        applicationId: application.applicationId,
        startDate: '',
        endDate: '',
      })),
    });
  }, [
    selectedRunId,
    matchingGeneratedAt,
    matchingResult,
    allocatedApplications,
    resetFinalizeForm,
  ]);

  const currentYearConflict = runs.some(
    (run) =>
      run.academicYear === createAcademicYear.trim() &&
      (run.status === 'PENDING' ||
        run.status === 'RUNNING' ||
        (run.status === 'COMPLETED' &&
          (run.reviewStatus === 'PENDING' || run.reviewStatus === 'APPROVED')))
  );

  function reloadAfterMutation() {
    setReloadListKey((current) => current + 1);
    setDetailReloadKey((current) => current + 1);
  }

  async function onDeleteRejectedRun(run: PlacementRunSummary) {
    if (run.reviewStatus !== 'REJECTED') return;
    if (
      !window.confirm(
        `Permanently delete the rejected placement run for ${run.academicYear}? This cannot be undone.`
      )
    ) {
      return;
    }

    setMutationError(null);
    setMutationMessage(null);
    setActiveAction(run.id);
    try {
      await deletePlacementRun(run.id);
      if (selectedRunId === run.id) setSelectedRunId('');
      setMutationMessage(`Rejected placement run for ${run.academicYear} deleted.`);
      reloadAfterMutation();
    } catch (error: unknown) {
      setMutationError(getErrorMessage(error));
    } finally {
      setActiveAction(null);
    }
  }

  async function onCreateRun(values: CreatePlacementRunValues) {
    setMutationError(null);
    setMutationMessage(null);
    setActiveAction('create');
    try {
      const run = await createPlacementRun(values.academicYear);
      setSelectedRunId(run.id);
      setMutationMessage(`Placement run for ${run.academicYear} was created.`);
      reloadAfterMutation();
      createForm.reset({ academicYear: CURRENT_YEAR });
    } catch (error: unknown) {
      setMutationError(getErrorMessage(error));
    } finally {
      setActiveAction(null);
    }
  }

  async function onGenerateMatching(run: PlacementRunSummary) {
    setMutationError(null);
    setMutationMessage(null);
    setActiveAction(run.id);
    try {
      const updated = await generatePlacementRun(run.id);
      setSelectedRunId(updated.id);
      setMutationMessage('Matching completed. Review the provisional decisions before approval.');
      reloadAfterMutation();
    } catch (error: unknown) {
      setMutationError(getErrorMessage(error));
      setDetailReloadKey((current) => current + 1);
      setReloadListKey((current) => current + 1);
    } finally {
      setActiveAction(null);
    }
  }

  async function onReviewRun(status: 'APPROVED' | 'REJECTED') {
    if (!selectedRun) return;
    if (
      status === 'APPROVED' &&
      manualReviewApplications.length > 0 &&
      !acknowledgedManualReview
    ) {
      setMutationError('Review the manual-review cases and acknowledge that they will remain unallocated before approving.');
      return;
    }
    if (
      status === 'APPROVED' &&
      !window.confirm(
        'Approve these provisional allocations for finalization? Approval does not create placements.'
      )
    ) {
      return;
    }
    setMutationError(null);
    setMutationMessage(null);
    setActiveAction(selectedRun.id);
    try {
      await reviewPlacementRun(
        selectedRun.id,
        status,
        reviewNote.trim() || undefined
      );
      setMutationMessage(
        status === 'APPROVED'
          ? 'Placement run approved. Supply exact placement dates to finalize.'
          : 'Placement run review was rejected.'
      );
      reloadAfterMutation();
    } catch (error: unknown) {
      setMutationError(getErrorMessage(error));
    } finally {
      setActiveAction(null);
    }
  }

  async function onFinalize(values: FinalizePlacementRunValues) {
    if (!selectedRun) return;
    if (
      !window.confirm(
        `Finalize ${values.placements.length} placement${values.placements.length === 1 ? '' : 's'}? This creates records and updates opportunity capacity.`
      )
    ) {
      return;
    }
    setMutationError(null);
    setMutationMessage(null);
    setActiveAction(selectedRun.id);
    try {
      const placements = values.placements.map((placement) => ({
        applicationId: placement.applicationId,
        startDate: new Date(`${placement.startDate}T00:00:00.000Z`).toISOString(),
        endDate: new Date(`${placement.endDate}T00:00:00.000Z`).toISOString(),
      }));
      await finalizePlacementRun(selectedRun.id, placements);
      setMutationMessage('Placement run finalized and placement records were created.');
      reloadAfterMutation();
    } catch (error: unknown) {
      setMutationError(getErrorMessage(error));
    } finally {
      setActiveAction(null);
    }
  }

  function applyFilters() {
    setPage(1);
    setAcademicYearFilter(filterYearInput.trim());
  }

  const manualCasesPresent = manualReviewApplications.length > 0;
  const canRunMatching =
    selectedRun?.status === 'PENDING' || selectedRun?.status === 'FAILED';
  const awaitingReview =
    selectedRun?.status === 'COMPLETED' && selectedRun.reviewStatus === 'PENDING';
  const canFinalize =
    selectedRun?.status === 'COMPLETED' && selectedRun.reviewStatus === 'APPROVED';

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Internship Placement Management
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Generate explainable provisional allocations, review capacity and decisions, then approve and finalize with exact placement dates.
        </p>
      </header>

      {mutationError && (
        <Alert variant="error" title="Placement action failed">
          {mutationError}
        </Alert>
      )}
      {mutationMessage && (
        <Alert variant="success" title="Placement workflow updated">
          {mutationMessage}
        </Alert>
      )}

      <PlacementApplicationsPanel />

      <Card>
        <CardHeader>
          <CardTitle>Create a placement run</CardTitle>
          <CardDescription>
            One unfinalized run per academic year may be active at a time.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="flex flex-col items-start gap-3 sm:flex-row sm:items-end"
            onSubmit={createForm.handleSubmit(onCreateRun)}
          >
            <div className="w-full max-w-xs">
              <Controller
                control={createForm.control}
                name="academicYear"
                render={({ field, fieldState }) => (
                  <YearPicker
                    label="Placement year"
                    value={field.value}
                    onChange={field.onChange}
                    error={fieldState.error?.message}
                    required
                  />
                )}
              />
            </div>
            <Button
              type="submit"
              isLoading={createForm.formState.isSubmitting || activeAction === 'create'}
              disabled={currentYearConflict}
            >
              Create run
            </Button>
          </form>
          {currentYearConflict && (
            <p className="mt-2 text-sm text-secondary-foreground">
              An active or approved unfinalized run already exists for this academic year.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Placement runs</CardTitle>
          <CardDescription>Filter by academic year and execution status.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_220px_auto]">
            <YearPicker
              label="Academic year"
              value={filterYearInput}
              onChange={setFilterYearInput}
            />
            <Select
              label="Execution status"
              options={STATUS_OPTIONS}
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as PlacementRunStatus | '');
                setPage(1);
              }}
            />
            <Button variant="outline" onClick={applyFilters}>
              Apply filters
            </Button>
          </div>

          {listLoading ? (
            <PageLoader message="Loading placement runs..." />
          ) : listError ? (
            <Alert variant="error" title="Could not load placement runs">
              <p>{listError}</p>
              <Button
                className="mt-3"
                size="sm"
                variant="outline"
                onClick={() => setReloadListKey((current) => current + 1)}
              >
                Retry
              </Button>
            </Alert>
          ) : runs.length === 0 ? (
            <EmptyState
              title="No placement runs"
              description="Create a run for an academic year to start the review workflow."
            />
          ) : (
            <>
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">Academic year</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Review</th>
                      <th className="px-4 py-3 font-medium">Created</th>
                      <th className="px-4 py-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {runs.map((run) => (
                      <tr
                        key={run.id}
                        className={run.id === selectedRunId ? 'bg-primary-light/40' : ''}
                      >
                        <td className="px-4 py-3 font-medium text-foreground">
                          {run.academicYear}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={statusVariant(run.status)}>
                            {formatStatus(run.status)}
                          </Badge>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {runStateLabel(run)}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {run.reviewStatus.toLowerCase()}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {formatDateTime(run.createdAt)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              variant={run.id === selectedRunId ? 'primary' : 'outline'}
                              onClick={() => setSelectedRunId(run.id)}
                            >
                              View run
                            </Button>
                            {run.reviewStatus === 'REJECTED' && (
                              <Button
                                size="sm"
                                variant="destructive"
                                isLoading={activeAction === run.id}
                                onClick={() => void onDeleteRejectedRun(run)}
                              >
                                Delete rejected run
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {pagination && pagination.totalPages > 1 && (
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-muted-foreground">
                    Page {pagination.page} of {pagination.totalPages}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!pagination.hasPrevPage}
                      onClick={() => setPage((current) => current - 1)}
                    >
                      Previous
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!pagination.hasNextPage}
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

      {selectedRunId && (
        <section className="space-y-5" aria-labelledby="selected-placement-run">
          {detailLoading ? (
            <PageLoader message="Loading run details..." />
          ) : detailError ? (
            <Alert variant="error" title="Could not load this placement run">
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
          ) : selectedRun ? (
            <>
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2
                        id="selected-placement-run"
                        className="text-lg font-semibold text-foreground"
                      >
                        Run details · {selectedRun.academicYear}
                      </h2>
                      <CardDescription>
                        Created by {selectedRun.createdBy.name} on {formatDateTime(selectedRun.createdAt)}
                      </CardDescription>
                    </div>
                    <Badge variant={statusVariant(selectedRun.status)}>
                      {formatStatus(selectedRun.status)}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-3 text-sm sm:grid-cols-3">
                    <CapacityValue label="Workflow state" value={runStateLabel(selectedRun)} />
                    <CapacityValue label="Completed" value={formatDateTime(selectedRun.completedAt)} />
                    <CapacityValue label="Finalized" value={formatDateTime(selectedRun.finalizedAt)} />
                    {selectedRun.reviewedBy && (
                      <CapacityValue
                        label="Reviewed by"
                        value={`${selectedRun.reviewedBy.name} · ${formatDateTime(selectedRun.reviewedAt)}`}
                      />
                    )}
                    {selectedRun.finalizedBy && (
                      <CapacityValue
                        label="Finalized by"
                        value={selectedRun.finalizedBy.name}
                      />
                    )}
                  </div>
                  {selectedRun.reviewNote && (
                    <Alert variant="info" title="Department Head review note">
                      {selectedRun.reviewNote}
                    </Alert>
                  )}
                  {selectedRun.status === 'FAILED' && (
                    <Alert variant="error" title="Matching failed">
                      Failure details are not persisted by the current PlacementRun schema. The matching request may show a specific error; correct the integration/data issue and retry matching.
                    </Alert>
                  )}
                  {selectedRun.status === 'RUNNING' && (
                    <Alert variant="info" title="Matching is processing">
                      Refresh this run later to see the completed results or failure state.
                    </Alert>
                  )}
                  {canRunMatching && (
                    <Button
                      isLoading={activeAction === selectedRun.id}
                      onClick={() => void onGenerateMatching(selectedRun)}
                    >
                      {selectedRun.status === 'FAILED' ? 'Retry matching' : 'Run matching'}
                    </Button>
                  )}
                </CardContent>
              </Card>

              {selectedRun.status === 'COMPLETED' && !matchingResult && (
                  <Alert variant="error" title="Provisional results are invalid">
                    {selectedRun.provisionalResults === null
                      ? 'This completed run has no stored matching results.'
                      : 'Stored matching results do not match the supported response format.'}{' '}
                    Review and finalization are disabled.
                  </Alert>
                )}

              {matchingResult && (
                <>
                  <Card>
                    <CardHeader>
                      <CardTitle>Matching summary</CardTitle>
                      <CardDescription>
                        Generated {formatDateTime(matchingResult.generatedAt)} · score formula: {matchingResult.scoring.formula}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                      <CapacityValue label="Applications" value={String(matchingResult.summary.applicationCount)} />
                      <CapacityValue label="Eligible applications" value={String(matchingResult.summary.eligibleApplicationCount)} />
                      <CapacityValue label="Allocated students" value={String(matchingResult.summary.allocatedStudentCount)} />
                      <CapacityValue label="Unallocated eligible students" value={String(matchingResult.summary.unallocatedEligibleStudentCount)} />
                      <CapacityValue label="Manual-review applications" value={String(matchingResult.summary.manualReviewApplicationCount)} />
                    </CardContent>
                  </Card>

                  {matchingResult.summary.eligibleApplicationCount === 0 && (
                    <Alert variant="warning" title="No eligible applications were found">
                      No application in this run met the automatic eligibility and scoring requirements. Review the unallocated and manual-review explanations below.
                    </Alert>
                  )}
                  {matchingResult.opportunities.length === 0 && (
                    <Alert variant="warning" title="No opportunities are available">
                      No persisted opportunities were found for {selectedRun.academicYear}.
                    </Alert>
                  )}

                  <Card>
                    <CardHeader>
                      <CardTitle>
                        Provisional allocations ({allocatedStudentGroups.length} students)
                      </CardTitle>
                      <CardDescription>
                        Expand a student to review all preferences and see which company was selected.
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <StudentPreferenceGroupsTable
                        groups={allocatedStudentGroups}
                      />
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>
                        Manual-review students ({manualReviewStudentGroups.length})
                      </CardTitle>
                      <CardDescription>
                        Expand a student to inspect each preference and its review reason.
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <StudentPreferenceGroupsTable
                        groups={manualReviewStudentGroups}
                      />
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>
                        Unallocated students ({unallocatedStudentGroups.length})
                      </CardTitle>
                      <CardDescription>
                        Students appear here only when none of their preferences was allocated. Expand a student to review all company choices and reasons.
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <StudentPreferenceGroupsTable
                        groups={unallocatedStudentGroups}
                      />
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Opportunity capacity review</CardTitle>
                      <CardDescription>
                        Historical quota totals are withheld when existing placements cannot be attributed reliably.
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <CapacityReview opportunities={matchingResult.opportunities} />
                    </CardContent>
                  </Card>

                  {awaitingReview && (
                    <Card>
                      <CardHeader>
                        <CardTitle>Department Head review</CardTitle>
                        <CardDescription>
                          Approval authorizes finalization only; it does not create placements.
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {manualCasesPresent && (
                          <label className="flex items-start gap-2 text-sm text-secondary-foreground">
                            <input
                              className="mt-1 accent-primary"
                              type="checkbox"
                              checked={acknowledgedManualReview}
                              onChange={(event) =>
                                setAcknowledgedManualReview(event.target.checked)
                              }
                            />
                            <span>
                              I reviewed the manual-review cases; they remain unallocated and are not included in finalization.
                            </span>
                          </label>
                        )}
                        <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
                          Review note (optional)
                          <textarea
                            className="min-h-24 rounded-md border border-border bg-background px-3 py-2 text-sm font-normal text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                            maxLength={2000}
                            value={reviewNote}
                            onChange={(event) => setReviewNote(event.target.value)}
                          />
                        </label>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            isLoading={activeAction === selectedRun.id}
                            disabled={manualCasesPresent && !acknowledgedManualReview}
                            onClick={() => void onReviewRun('APPROVED')}
                          >
                            Approve provisional allocations
                          </Button>
                          <Button
                            variant="outline"
                            isLoading={activeAction === selectedRun.id}
                            onClick={() => void onReviewRun('REJECTED')}
                          >
                            Reject review
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {canFinalize && (
                    <Card>
                      <CardHeader>
                        <CardTitle>Finalize approved placements</CardTitle>
                        <CardDescription>
                          Enter exact dates for every allocation. Dates are not inferred from opportunity duration.
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        {manualCasesPresent && (
                          <Alert variant="warning" title="Manual-review records remain unallocated">
                            Only the approved allocations below will be finalized. Manual-review cases are not converted into placements.
                          </Alert>
                        )}
                        <form
                          className="mt-4 space-y-4"
                          onSubmit={handleFinalizeSubmit(onFinalize)}
                        >
                          {fields.length === 0 ? (
                            <EmptyState
                              title="This run has no allocations to finalize"
                              description="You can finalize the approved run without creating any placement records."
                            />
                          ) : (
                            <div className="space-y-3">
                              {fields.map((field, index) => {
                                const application = allocatedApplications.find(
                                  (item) => item.applicationId === field.applicationId
                                );
                                return (
                                  <div
                                    key={field.id}
                                    className="grid gap-3 rounded-lg border border-border p-4 md:grid-cols-[minmax(0,1fr)_200px_200px]"
                                  >
                                    <div className="self-center">
                                      {application && <StudentSummary application={application} />}
                                      <p className="mt-1 text-xs text-muted-foreground">
                                        {application?.opportunity?.companyName} · {application?.opportunity?.title}
                                      </p>
                                    </div>
                                    <Input
                                      type="date"
                                      label="Start date"
                                      {...register(`placements.${index}.startDate`)}
                                      error={dateErrors.placements?.[index]?.startDate?.message}
                                      required
                                    />
                                    <Input
                                      type="date"
                                      label="End date"
                                      {...register(`placements.${index}.endDate`)}
                                      error={dateErrors.placements?.[index]?.endDate?.message}
                                      required
                                    />
                                    <input
                                      type="hidden"
                                      {...register(`placements.${index}.applicationId`)}
                                    />
                                  </div>
                                );
                              })}
                            </div>
                          )}
                          <Button
                            type="submit"
                            isLoading={isFinalizing || activeAction === selectedRun.id}
                          >
                            Finalize approved run
                          </Button>
                        </form>
                      </CardContent>
                    </Card>
                  )}

                  {selectedRun.status === 'FINALIZED' && (
                    <Alert variant="success" title="Placement run finalized">
                      The approved placements were created in the existing placement records.
                    </Alert>
                  )}
                </>
              )}
            </>
          ) : null}
        </section>
      )}
    </div>
  );
}
