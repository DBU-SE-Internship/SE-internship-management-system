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
import {
  fetchPlacementAcademicYears,
  fetchPlacementApplicationSummary,
  createPlacementRun,
  generatePlacementRun,
  fetchPlacementRuns,
  fetchPlacementRun,
  reviewPlacementRun,
} from '../api/placement-management.api';
import { fetchInternshipApplicationCycleSettings } from '../api/application-cycle.api';
import { placementMatchingResultSchema } from '../schemas/placement-management.schema';
import type { InternshipApplicationCycleSettings } from '../types/application-cycle.types';
import type {
  PlacementApplicationSummary,
  PlacementMatchingResult,
  PlacementRun,
} from '../types/placement-management.types';
import { PlacementApplicationsPanel } from './PlacementApplicationsPanel';
import {
  CapacityReview,
  StudentPreferenceGroupsTable,
  groupApplicationsByStudent,
} from './PlacementManagementPage';

type ValueState<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; message: string };

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'The request could not be completed.';
}

function SummaryValue({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-foreground">{value}</p>
    </div>
  );
}

export function PlacementRunsPage() {
  const [yearsState, setYearsState] = useState<ValueState<string[]>>({
    status: 'loading',
  });
  const [cycleState, setCycleState] =
    useState<ValueState<InternshipApplicationCycleSettings>>({
      status: 'loading',
    });
  const [applicationYear, setApplicationYear] = useState('');
  const [summaryState, setSummaryState] = useState<
    { year: string; status: 'loading' } |
    { year: string; status: 'success'; data: PlacementApplicationSummary } |
    { year: string; status: 'error'; message: string }
  >({ year: '', status: 'loading' });
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [completedRunId, setCompletedRunId] = useState<string | null>(null);
  const [storedActiveRun, setStoredActiveRun] =
    useState<PlacementRun | null>(null);
  const [activeRunYear, setActiveRunYear] = useState('');
  const [matchingResult, setMatchingResult] =
    useState<PlacementMatchingResult | null>(null);
  const [isReviewing, setIsReviewing] = useState(false);
  const [acknowledgeManualReview, setAcknowledgedManualReview] =
    useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    void fetchPlacementAcademicYears()
      .then((years) => {
        if (!active) return;
        setYearsState({ status: 'success', data: years });
        setApplicationYear((current) =>
          current && years.includes(current) ? current : (years[0] ?? '')
        );
      })
      .catch((error: unknown) => {
        if (!active) return;
        setYearsState({ status: 'error', message: getErrorMessage(error) });
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  useEffect(() => {
    let active = true;
    void fetchInternshipApplicationCycleSettings()
      .then((settings) => {
        if (active) setCycleState({ status: 'success', data: settings });
      })
      .catch((error: unknown) => {
        if (active) {
          setCycleState({ status: 'error', message: getErrorMessage(error) });
        }
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  useEffect(() => {
    if (!applicationYear) return;

    let active = true;
    void fetchPlacementApplicationSummary(applicationYear)
      .then((summary) => {
        if (active) {
          setSummaryState({
            year: applicationYear,
            status: 'success',
            data: summary,
          });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setSummaryState({
            year: applicationYear,
            status: 'error',
            message: getErrorMessage(error),
          });
        }
      });
    return () => {
      active = false;
    };
  }, [applicationYear, reloadKey]);

  useEffect(() => {
    if (!applicationYear) return;

    let active = true;
    void fetchPlacementRuns({
      page: 1,
      limit: 20,
      academicYear: applicationYear,
    })
      .then(async (runs) => {
        const latest = runs.items[0];
        if (!active) return;
        if (!latest) {
          setActiveRunYear(applicationYear);
          setStoredActiveRun(null);
          setMatchingResult(null);
          return;
        }
        const detail = await fetchPlacementRun(latest.id);
        if (!active) return;
        setActiveRunYear(applicationYear);
        setStoredActiveRun(detail);
        const parsed = placementMatchingResultSchema.safeParse(
          detail.provisionalResults
        );
        setMatchingResult(parsed.success ? parsed.data : null);
        setAcknowledgedManualReview(false);
      })
      .catch((error: unknown) => {
        if (active) setRunError(getErrorMessage(error));
      });
    return () => {
      active = false;
    };
  }, [applicationYear, reloadKey, completedRunId]);

  const activeRun =
    activeRunYear === applicationYear ? storedActiveRun : null;
  const years = yearsState.status === 'success' ? yearsState.data : [];
  const summary =
    summaryState.year === applicationYear && summaryState.status === 'success'
      ? summaryState.data
      : null;
  const cycleSettings =
    cycleState.status === 'success' ? cycleState.data : null;
  const batchesDescription = useMemo(() => {
    if (!summary?.eligibleBatches.length) return 'the selected eligible batches';
    if (summary.eligibleBatches.length === 1) {
      return `batch ${summary.eligibleBatches[0]}`;
    }
    return `batches ${summary.eligibleBatches.join(', ')}`;
  }, [summary]);
  const runStudentGroups = useMemo(
    () => groupApplicationsByStudent(matchingResult?.applications ?? []),
    [matchingResult]
  );
  const allocatedRunGroups = useMemo(
    () => runStudentGroups.filter((group) => group.allocatedApplication !== null),
    [runStudentGroups]
  );
  const manualReviewRunGroups = useMemo(
    () =>
      runStudentGroups.filter(
        (group) => group.allocatedApplication === null && group.hasManualReview
      ),
    [runStudentGroups]
  );
  const unallocatedRunGroups = useMemo(
    () =>
      runStudentGroups.filter(
        (group) => group.allocatedApplication === null && !group.hasManualReview
      ),
    [runStudentGroups]
  );

  const canOpenConfirmation = Boolean(
    applicationYear &&
      summary &&
      cycleSettings &&
      !cycleSettings.isOpen &&
      cycleSettings.eligibleBatches.length > 0 &&
      activeRun?.status !== 'COMPLETED' &&
      activeRun?.status !== 'FINALIZED' &&
      !isRunning
  );

  function retryLoading() {
    setYearsState({ status: 'loading' });
    setCycleState({ status: 'loading' });
    setSummaryState({ year: applicationYear, status: 'loading' });
    setReloadKey((current) => current + 1);
  }

  async function confirmAndRunPlacement() {
    if (!summary || !cycleSettings || cycleSettings.isOpen || isRunning) return;

    setIsRunning(true);
    setRunError(null);
    setCompletedRunId(null);
    try {
      const run = await createPlacementRun(applicationYear);
      const completedRun = await generatePlacementRun(run.id);
      setCompletedRunId(completedRun.id);
      setReloadKey((current) => current + 1);
      setIsConfirmOpen(false);
    } catch (error: unknown) {
      setRunError(getErrorMessage(error));
      setIsConfirmOpen(false);
    } finally {
      setIsRunning(false);
    }
  }

  async function approveRun() {
    if (!activeRun || activeRun.status !== 'COMPLETED') return;
    const manualReviewCount =
      matchingResult?.summary.manualReviewStudentCount ??
      matchingResult?.summary.manualReviewApplicationCount ??
      0;
    if (manualReviewCount > 0 && !acknowledgeManualReview) {
      setRunError(
        'Acknowledge the manual-review students before finalizing this placement run.'
      );
      return;
    }
    setIsReviewing(true);
    setRunError(null);
    try {
      await reviewPlacementRun(activeRun.id, 'APPROVED');
      setCompletedRunId(activeRun.id);
      setReloadKey((current) => current + 1);
    } catch (error: unknown) {
      setRunError(getErrorMessage(error));
    } finally {
      setIsReviewing(false);
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Placement Runs
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review applications for the current placement year and run matching
          after the application cycle has closed.
        </p>
      </header>

      {runError && (
        <Alert variant="error" title="Placement run failed">
          {runError}
        </Alert>
      )}
      {activeRun?.status === 'FINALIZED' && (
        <Alert variant="success" title="Placement run finalized">
          This placement run was approved and placements are finalized. Start
          another placement run only after a new placement cycle is configured
          and run through a separate confirmation.
        </Alert>
      )}

      {yearsState.status === 'loading' || cycleState.status === 'loading' ? (
        <PageLoader message="Loading the current application cycle..." />
      ) : yearsState.status === 'error' ? (
        <Alert variant="error" title="Could not load application years">
          <p>{yearsState.message}</p>
          <Button
            className="mt-3"
            size="sm"
            variant="outline"
            onClick={retryLoading}
          >
            Retry
          </Button>
        </Alert>
      ) : cycleState.status === 'error' ? (
        <Alert variant="error" title="Could not load application-cycle status">
          <p>{cycleState.message}</p>
          <Button
            className="mt-3"
            size="sm"
            variant="outline"
            onClick={retryLoading}
          >
            Retry
          </Button>
        </Alert>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Current application cycle</CardTitle>
              <CardDescription>
                Application year is taken from existing internship opportunity
                records. Eligible batches come from Application Cycle Management.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                <Select
                  label="Application year"
                  options={years.map((year) => ({
                    value: year,
                    label: year,
                  }))}
                  value={applicationYear}
                  disabled={years.length === 0}
                  onChange={(event) => {
                    setApplicationYear(event.target.value);
                    setCompletedRunId(null);
                  }}
                  placeholder="No application years available"
                />
                <div className="flex items-center gap-2 pb-2">
                  <span className="text-sm text-muted-foreground">
                    Cycle status
                  </span>
                  <Badge
                    variant={cycleSettings?.isOpen ? 'warning' : 'success'}
                  >
                    {cycleSettings?.isOpen ? 'OPEN' : 'CLOSED'}
                  </Badge>
                </div>
              </div>
              {!cycleSettings?.eligibleBatches.length && (
                <Alert variant="warning" title="No eligible batches selected">
                  Select and save eligible batches in Application Cycle
                  Management before running placement.
                </Alert>
              )}
              {applicationYear &&
              (summaryState.year !== applicationYear ||
                summaryState.status === 'loading') ? (
                <PageLoader message="Loading eligible student totals..." />
              ) : summaryState.status === 'error' &&
                summaryState.year === applicationYear ? (
                <Alert variant="error" title="Could not load student totals">
                  <p>{summaryState.message}</p>
                  <Button
                    className="mt-3"
                    size="sm"
                    variant="outline"
                    onClick={retryLoading}
                  >
                    Retry
                  </Button>
                </Alert>
              ) : summary ? (
                <div className="grid gap-3 sm:grid-cols-3">
                  <SummaryValue
                    label="Eligible students"
                    value={summary.totalActiveStudents}
                  />
                  <SummaryValue
                    label="Students who applied"
                    value={summary.studentsWithApplications}
                  />
                  <SummaryValue
                    label="Students who did not apply"
                    value={summary.studentsWithoutApplications}
                  />
                </div>
              ) : years.length === 0 ? (
                <EmptyState
                  title="No application year available"
                  description="Create internship opportunity records with an academic year before starting a placement run."
                />
              ) : null}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <p className="text-sm text-muted-foreground">
                  {cycleSettings?.isOpen
                    ? 'Close the application cycle before running placement.'
                    : 'Placement matching is available only while the cycle is closed.'}
                </p>
                <Button
                  type="button"
                  disabled={!canOpenConfirmation}
                  onClick={() => setIsConfirmOpen(true)}
                >
                  Run Placement
                </Button>
              </div>
            </CardContent>
          </Card>

          {activeRun && (
            <Card>
              <CardHeader>
                <CardTitle>Current placement run</CardTitle>
                <CardDescription>
                  Results remain on this page after approval; the history tab
                  is for previously completed runs.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {activeRun.status === 'FINALIZED' ? (
                  <>
                    <Badge variant="success">Approved and finalized</Badge>
                    {matchingResult && (
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <SummaryValue
                          label="Students processed"
                          value={
                            matchingResult.summary.totalStudentsProcessed ??
                            matchingResult.summary.applicationCount
                          }
                        />
                        <SummaryValue
                          label="Allocated"
                          value={matchingResult.summary.allocatedStudentCount}
                        />
                        <SummaryValue
                          label="Manual review"
                          value={
                            matchingResult.summary.manualReviewStudentCount ??
                            matchingResult.summary.manualReviewApplicationCount
                          }
                        />
                        <SummaryValue
                          label="Unallocated"
                          value={
                            matchingResult.summary.unallocatedStudentCount ??
                            matchingResult.summary.unallocatedEligibleStudentCount
                          }
                        />
                      </div>
                    )}
                  </>
                ) : activeRun.status === 'COMPLETED' &&
                  activeRun.reviewStatus === 'PENDING' ? (
                  <>
                    <Badge variant="warning">Matching complete — approval required</Badge>
                    {matchingResult && (
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <SummaryValue
                          label="Students processed"
                          value={
                            matchingResult.summary.totalStudentsProcessed ??
                            matchingResult.summary.applicationCount
                          }
                        />
                        <SummaryValue
                          label="Allocated"
                          value={matchingResult.summary.allocatedStudentCount}
                        />
                        <SummaryValue
                          label="Manual review"
                          value={
                            matchingResult.summary.manualReviewStudentCount ??
                            matchingResult.summary.manualReviewApplicationCount
                          }
                        />
                        <SummaryValue
                          label="Unallocated"
                          value={
                            matchingResult.summary.unallocatedStudentCount ??
                            matchingResult.summary.unallocatedEligibleStudentCount
                          }
                        />
                      </div>
                    )}
                    {(matchingResult?.summary.manualReviewStudentCount ??
                      matchingResult?.summary.manualReviewApplicationCount ??
                      0) > 0 && (
                      <label className="flex items-start gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={acknowledgeManualReview}
                          onChange={(event) =>
                            setAcknowledgedManualReview(event.target.checked)
                          }
                        />
                        <span>
                          I reviewed the manual-review students and accept that
                          they remain unallocated unless handled manually.
                        </span>
                      </label>
                    )}
                    <div className="flex justify-end">
                      <Button
                        type="button"
                        isLoading={isReviewing}
                        onClick={() => void approveRun()}
                      >
                        Approve and finalize placement run
                      </Button>
                    </div>
                  </>
                ) : (
                  <Badge variant="outline">
                    {activeRun.status === 'RUNNING'
                      ? 'Matching is running'
                      : activeRun.status === 'FAILED'
                        ? 'Matching failed'
                        : 'Matching pending'}
                  </Badge>
                )}
                {matchingResult && (
                  <details className="rounded-lg border border-border bg-card">
                    <summary className="cursor-pointer px-4 py-3 font-medium text-foreground">
                      View matching details
                    </summary>
                    <div className="space-y-4 border-t border-border p-4">
                      <Card>
                        <CardHeader>
                          <CardTitle>Matching summary</CardTitle>
                          <CardDescription>
                            Score formula: {matchingResult.scoring.formula}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                          <SummaryValue
                            label="Students processed"
                            value={
                              matchingResult.summary.totalStudentsProcessed ??
                              matchingResult.summary.applicationCount
                            }
                          />
                          <SummaryValue
                            label="Students who applied"
                            value={
                              matchingResult.summary.studentsWithApplications ??
                              matchingResult.summary.applicationCount
                            }
                          />
                          <SummaryValue
                            label="Students who did not apply"
                            value={
                              matchingResult.summary.studentsWithoutApplications ?? 0
                            }
                          />
                          <SummaryValue
                            label="Allocated students"
                            value={matchingResult.summary.allocatedStudentCount}
                          />
                          <SummaryValue
                            label="Students requiring manual review"
                            value={
                              matchingResult.summary.manualReviewStudentCount ??
                              matchingResult.summary.manualReviewApplicationCount
                            }
                          />
                          <SummaryValue
                            label="Students not allocated"
                            value={
                              matchingResult.summary.unallocatedStudentCount ??
                              matchingResult.summary.unallocatedEligibleStudentCount
                            }
                          />
                        </CardContent>
                      </Card>

                      <Card>
                        <CardHeader>
                          <CardTitle>
                            Provisional allocations ({allocatedRunGroups.length} students)
                          </CardTitle>
                          <CardDescription>
                            Expand a student to review all preferences and see which
                            company was selected.
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <StudentPreferenceGroupsTable groups={allocatedRunGroups} />
                        </CardContent>
                      </Card>

                      <Card>
                        <CardHeader>
                          <CardTitle>
                            Manual-review students ({manualReviewRunGroups.length})
                          </CardTitle>
                          <CardDescription>
                            Expand a student to inspect each preference and its review
                            reason.
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <StudentPreferenceGroupsTable groups={manualReviewRunGroups} />
                        </CardContent>
                      </Card>

                      <Card>
                        <CardHeader>
                          <CardTitle>
                            Unallocated students ({unallocatedRunGroups.length})
                          </CardTitle>
                          <CardDescription>
                            Students appear here when none of their preferences were
                            allocated.
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <StudentPreferenceGroupsTable groups={unallocatedRunGroups} />
                        </CardContent>
                      </Card>

                      <Card>
                        <CardHeader>
                          <CardTitle>Opportunity capacity review</CardTitle>
                          <CardDescription>
                            Historical quota totals are withheld when existing placements
                            cannot be attributed reliably.
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <CapacityReview opportunities={matchingResult.opportunities} />
                        </CardContent>
                      </Card>
                    </div>
                  </details>
                )}
              </CardContent>
            </Card>
          )}

          {applicationYear && (
            <PlacementApplicationsPanel
              key={applicationYear}
              academicYear={applicationYear}
              matchingResult={matchingResult}
            />
          )}
        </>
      )}

      {isConfirmOpen && summary && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="placement-run-confirm-title"
        >
          <Card className="w-full max-w-xl">
            <CardHeader>
              <CardTitle id="placement-run-confirm-title">
                Confirm placement run
              </CardTitle>
              <CardDescription>
                Review the eligible student population before matching starts.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <SummaryValue
                  label="Application year"
                  value={summary.academicYear}
                />
                <SummaryValue
                  label="Eligible students"
                  value={summary.totalActiveStudents}
                />
                <SummaryValue
                  label="Students who applied"
                  value={summary.studentsWithApplications}
                />
                <SummaryValue
                  label="Students who did not apply"
                  value={summary.studentsWithoutApplications}
                />
              </div>
              {summary.studentsWithoutApplications > 0 && (
                <Alert variant="warning" title="Some eligible students did not apply">
                  {summary.studentsWithoutApplications} students from{' '}
                  {batchesDescription} have not submitted an internship
                  application. If you proceed, they will still be included in
                  placement with a competition score of 0/100. Students whose
                  GPA is missing will be sent for manual review.
                </Alert>
              )}
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isRunning}
                  onClick={() => setIsConfirmOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  isLoading={isRunning}
                  onClick={() => void confirmAndRunPlacement()}
                >
                  {isRunning ? 'Starting placement…' : 'Confirm and Run Placement'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
