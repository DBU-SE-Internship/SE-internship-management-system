'use client';

import { useEffect, useMemo, useState } from 'react';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import {
  fetchDepartmentHeadReport,
  fetchDepartmentHeadReportsOverview,
} from '../api/reports.api';
import type {
  DepartmentHeadReportDataset,
  DepartmentHeadReportFilters,
  DepartmentHeadReportType,
  DepartmentHeadReportsOverview,
} from '../types/reports.types';
import { DepartmentHeadBackLink } from './DepartmentHeadBackLink';
import { ReportSubmissionTrackingPanel } from './ReportSubmissionTrackingPanel';

const REPORT_OPTIONS: Array<{
  value: DepartmentHeadReportType;
  label: string;
  description: string;
}> = [
  {
    value: 'PLACEMENTS',
    label: 'Student Placement',
    description: 'Placement status, company, opportunity, and internship period.',
  },
  {
    value: 'COMPANIES',
    label: 'Company Partnership',
    description: 'Partnership status and approved opportunity capacity.',
  },
  {
    value: 'MENTOR_WORKLOAD',
    label: 'Mentor Workload',
    description: 'Current student-mentor assignments and configured availability.',
  },
  {
    value: 'ATTENDANCE',
    label: 'Student Attendance',
    description: 'Supervisor-recorded attendance for the selected period.',
  },
  {
    value: 'APPLICATIONS',
    label: 'Student Applications',
    description: 'Applications grouped by student, opportunity, and status.',
  },
  {
    value: 'DEFENSES',
    label: 'Internship Defense',
    description: 'Scheduled defenses, assigned panels, and recorded evaluations.',
  },
  {
    value: 'ACADEMIC_RESULTS',
    label: 'Academic Results',
    description: 'Published departmental internship grades only.',
  },
];

const REPORT_STATUSES: Partial<
  Record<DepartmentHeadReportType, Array<{ value: string; label: string }>>
> = {
  PLACEMENTS: [
    { value: 'ASSIGNED', label: 'Assigned' },
    { value: 'ACTIVE', label: 'Active' },
    { value: 'COMPLETED', label: 'Completed' },
  ],
  COMPANIES: [
    { value: 'ACTIVE', label: 'Active partnership' },
    { value: 'PENDING', label: 'Pending' },
    { value: 'SUSPENDED', label: 'Suspended' },
    { value: 'EXPIRED', label: 'Expired' },
  ],
  MENTOR_WORKLOAD: [
    { value: 'ACTIVE', label: 'Active account' },
    { value: 'INACTIVE', label: 'Inactive account' },
    { value: 'PENDING_PASSWORD_CHANGE', label: 'Pending password change' },
  ],
  ATTENDANCE: [
    { value: 'PRESENT', label: 'Present' },
    { value: 'ABSENT', label: 'Absent' },
    { value: 'LATE', label: 'Late' },
    { value: 'EXCUSED', label: 'Excused' },
  ],
  APPLICATIONS: [
    { value: 'PENDING', label: 'Pending' },
    { value: 'APPROVED', label: 'Approved' },
    { value: 'REJECTED', label: 'Rejected' },
    { value: 'WITHDRAWN', label: 'Withdrawn' },
  ],
  DEFENSES: [
    { value: 'SCHEDULED', label: 'Scheduled' },
    { value: 'IN_PROGRESS', label: 'In progress' },
    { value: 'EVALUATED', label: 'Evaluated' },
    { value: 'ABSENT', label: 'Absent' },
    { value: 'RESCHEDULED', label: 'Rescheduled' },
  ],
};

const INITIAL_FILTERS: DepartmentHeadReportFilters = {
  reportType: 'PLACEMENTS',
  page: 1,
  limit: 25,
};

function isFilterAvailable(
  reportType: DepartmentHeadReportType,
  filter: 'student' | 'company' | 'mentor' | 'date'
): boolean {
  if (filter === 'student') return reportType !== 'COMPANIES';
  if (filter === 'company') {
    return !['MENTOR_WORKLOAD', 'DEFENSES'].includes(reportType);
  }
  if (filter === 'mentor') {
    return ['PLACEMENTS', 'MENTOR_WORKLOAD', 'DEFENSES'].includes(
      reportType
    );
  }
  return !['COMPANIES', 'MENTOR_WORKLOAD'].includes(reportType);
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat().format(value);
}

function csvEscape(value: string | number | null): string {
  let text = value === null ? '' : String(value);
  if (typeof value === 'string' && /^[\s]*[=+\-@]/.test(value)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
}

function normalizeReportFilters(
  filters: DepartmentHeadReportFilters
): DepartmentHeadReportFilters {
  const normalized = { ...filters };
  if (!isFilterAvailable(filters.reportType, 'student')) delete normalized.student;
  if (!isFilterAvailable(filters.reportType, 'company')) delete normalized.company;
  if (!isFilterAvailable(filters.reportType, 'mentor')) delete normalized.mentor;
  if (!isFilterAvailable(filters.reportType, 'date')) {
    delete normalized.from;
    delete normalized.to;
  }
  if (
    normalized.status &&
    !(REPORT_STATUSES[filters.reportType] ?? []).some(
      (option) => option.value === normalized.status
    )
  ) {
    delete normalized.status;
  }
  return normalized;
}

async function fetchAllReportRows(
  filters: DepartmentHeadReportFilters
): Promise<DepartmentHeadReportDataset> {
  const firstPage = await fetchDepartmentHeadReport({
    ...filters,
    page: 1,
    limit: 100,
  });
  const rows = [...firstPage.rows];
  for (
    let page = 2;
    page <= firstPage.pagination.totalPages;
    page += 1
  ) {
    const result = await fetchDepartmentHeadReport({
      ...filters,
      page,
      limit: 100,
    });
    rows.push(...result.rows);
  }
  return {
    ...firstPage,
    rows,
    pagination: {
      ...firstPage.pagination,
      page: 1,
      limit: rows.length || firstPage.pagination.limit,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    },
  };
}

function SummaryCard({
  title,
  value,
  detail,
}: {
  title: string;
  value: string;
  detail?: string;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-semibold text-foreground">{value}</p>
        {detail && (
          <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
        )}
      </CardContent>
    </Card>
  );
}

function ProgressBar({
  label,
  value,
  total,
}: {
  label: string;
  value: number;
  total: number;
}) {
  const percentage = total > 0 ? Math.min(100, (value / total) * 100) : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="text-foreground">{label}</span>
        <span className="text-muted-foreground">
          {formatNumber(value)} / {formatNumber(total)}
        </span>
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuenow={Math.round(percentage)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
      >
        <div
          className="h-full rounded-full bg-primary"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

export function ReportsAnalyticsPage() {
  const [activeTab, setActiveTab] = useState<'ANALYTICS' | 'SUBMISSIONS'>(
    'ANALYTICS'
  );
  const [draftFilters, setDraftFilters] =
    useState<DepartmentHeadReportFilters>(INITIAL_FILTERS);
  const [appliedFilters, setAppliedFilters] =
    useState<DepartmentHeadReportFilters>(INITIAL_FILTERS);
  const [overviewState, setOverviewState] = useState<{
    key: string;
    data: DepartmentHeadReportsOverview;
  } | null>(null);
  const [datasetState, setDatasetState] = useState<{
    key: string;
    data: DepartmentHeadReportDataset;
  } | null>(null);
  const [overviewErrorState, setOverviewErrorState] = useState<{
    key: string;
    message: string;
  } | null>(null);
  const [overviewRequestVersion, setOverviewRequestVersion] = useState(0);
  const [reportErrorState, setReportErrorState] = useState<{
    key: string;
    message: string;
  } | null>(null);
  const [reportRequestVersion, setReportRequestVersion] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [printDataset, setPrintDataset] =
    useState<DepartmentHeadReportDataset | null>(null);

  const overviewKey = JSON.stringify([
    appliedFilters.academicYear ?? '',
    overviewRequestVersion,
  ]);
  const datasetKey = JSON.stringify([appliedFilters, reportRequestVersion]);
  const overview = overviewState?.key === overviewKey ? overviewState.data : null;
  const dataset = datasetState?.key === datasetKey ? datasetState.data : null;
  const overviewError =
    overviewErrorState?.key === overviewKey ? overviewErrorState.message : null;
  const reportError =
    reportErrorState?.key === datasetKey ? reportErrorState.message : null;
  const isOverviewLoading = overview === null && overviewError === null;
  const isReportLoading = dataset === null && reportError === null;
  const overviewNumber = (value: number | undefined) =>
    isOverviewLoading
      ? '…'
      : overviewError
        ? 'Unavailable'
        : formatNumber(value ?? 0);

  const reportOption = useMemo(
    () => REPORT_OPTIONS.find((option) => option.value === appliedFilters.reportType),
    [appliedFilters.reportType]
  );
  const statusOptions = REPORT_STATUSES[appliedFilters.reportType] ?? [];

  useEffect(() => {
    if (activeTab !== 'ANALYTICS') return;
    let isCurrent = true;
    fetchDepartmentHeadReportsOverview(appliedFilters.academicYear)
      .then((result) => {
        if (isCurrent) setOverviewState({ key: overviewKey, data: result });
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          setOverviewErrorState({
            key: overviewKey,
            message:
              error instanceof Error
                ? error.message
                : 'Unable to load internship statistics.',
          });
        }
      });
    return () => {
      isCurrent = false;
    };
  }, [activeTab, appliedFilters.academicYear, overviewKey]);

  useEffect(() => {
    if (activeTab !== 'ANALYTICS') return;
    let isCurrent = true;
    fetchDepartmentHeadReport(appliedFilters)
      .then((result) => {
        if (isCurrent) setDatasetState({ key: datasetKey, data: result });
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          setReportErrorState({
            key: datasetKey,
            message:
              error instanceof Error
                ? error.message
                : 'Unable to generate report.',
          });
        }
      });
    return () => {
      isCurrent = false;
    };
  }, [activeTab, appliedFilters, datasetKey]);

  useEffect(() => {
    if (!printDataset) return;
    const timeout = window.setTimeout(() => {
      const previousTitle = document.title;
      document.title = printDataset.title;
      window.print();
      document.title = previousTitle;
      setPrintDataset(null);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [printDataset]);

  function applyFilters() {
    setAppliedFilters({
      ...normalizeReportFilters(draftFilters),
      page: 1,
      limit: 25,
    });
  }

  function setReportType(reportType: DepartmentHeadReportType) {
    const nextFilters = normalizeReportFilters({
      ...draftFilters,
      reportType,
      status: undefined,
    });
    setDraftFilters(nextFilters);
    setAppliedFilters({ ...nextFilters, page: 1, limit: 25 });
  }

  function setFilter(
    key:
      | 'academicYear'
      | 'student'
      | 'company'
      | 'mentor'
      | 'status'
      | 'from'
      | 'to',
    value: string
  ) {
    setDraftFilters((current) => ({
      ...current,
      [key]: value || undefined,
    }));
  }

  function exportCsv() {
    if (!dataset) return;
    setIsExporting(true);
    void fetchAllReportRows(appliedFilters)
      .then((report) => {
        const filterRows = Object.entries(report.filters)
          .filter(([, value]) => value !== null)
          .map(([key, value]) => [key, value]);
        const lines = [
          [csvEscape('Report'), csvEscape(report.title)].join(','),
          [csvEscape('Generated at'), csvEscape(report.generatedAt)].join(','),
          ...filterRows.map(([key, value]) =>
            [csvEscape(key), csvEscape(value)].join(',')
          ),
          ...report.summary.map(({ label, value }) =>
            csvEscape(`${label}: ${value}`)
          ),
          '',
          report.columns.map((column) => csvEscape(column.label)).join(','),
          ...report.rows.map((row) =>
            report.columns
              .map((column) => csvEscape(row[column.key] ?? null))
              .join(',')
          ),
        ];
        const file = new Blob([lines.join('\r\n')], {
          type: 'text/csv;charset=utf-8',
        });
        const url = URL.createObjectURL(file);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${report.reportType.toLowerCase()}-report-${new Date()
          .toISOString()
          .slice(0, 10)}.csv`;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      })
      .catch((error: unknown) => {
        setReportErrorState({
          key: datasetKey,
          message:
            error instanceof Error ? error.message : 'Unable to export CSV.',
        });
      })
      .finally(() => setIsExporting(false));
  }

  function exportPdf() {
    setIsExporting(true);
    void fetchAllReportRows(appliedFilters)
      .then(setPrintDataset)
      .catch((error: unknown) => {
        setReportErrorState({
          key: datasetKey,
          message:
            error instanceof Error
              ? error.message
              : 'Unable to prepare PDF export.',
        });
      })
      .finally(() => setIsExporting(false));
  }

  return (
    <RoleGuard allowedRoles={['DEPARTMENT_HEAD']}>
      <div className="space-y-6">
        <div className="space-y-4 print:hidden">
          <div>
            <DepartmentHeadBackLink href="/department-head" label="dashboard" />
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Reports &amp; Analytics
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Review internship statistics or track final reports submitted by
              mentors and supervisors.
            </p>
          </div>
          <div
            aria-label="Reports page sections"
            className="flex flex-wrap gap-2"
            role="tablist"
          >
            <Button
              type="button"
              role="tab"
              aria-selected={activeTab === 'ANALYTICS'}
              variant={activeTab === 'ANALYTICS' ? 'primary' : 'outline'}
              onClick={() => setActiveTab('ANALYTICS')}
            >
              Statistics &amp; Analytics
            </Button>
            <Button
              type="button"
              role="tab"
              aria-selected={activeTab === 'SUBMISSIONS'}
              variant={activeTab === 'SUBMISSIONS' ? 'primary' : 'outline'}
              onClick={() => setActiveTab('SUBMISSIONS')}
            >
              Submission Tracking
            </Button>
          </div>
        </div>

        <div
          className={cn(
            'space-y-6 print:hidden',
            activeTab !== 'ANALYTICS' && 'hidden'
          )}
        >
        {overviewError && (
          <div className="space-y-2">
            <Alert variant="error" title="Statistics unavailable">
              {overviewError}
            </Alert>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                setOverviewRequestVersion((version) => version + 1)
              }
            >
              Retry statistics
            </Button>
          </div>
        )}
        {reportError && (
          <Alert variant="error" title="Report request failed">
            {reportError}
          </Alert>
        )}

        <section
          aria-label="Internship statistics"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <SummaryCard
            title="Registered students"
            value={overviewNumber(overview?.registeredStudents)}
          />
          <SummaryCard
            title="Currently placed students"
            value={overviewNumber(overview?.placedStudents)}
            detail={
              overview
                ? `${formatNumber(overview.unplacedStudents)} without a current placement`
                : undefined
            }
          />
          <SummaryCard
            title="Undertaking internships"
            value={overviewNumber(overview?.studentsUndertakingInternships)}
            detail={
              overview
                ? `${formatNumber(overview.studentsNotStarted)} assigned, not started`
                : undefined
            }
          />
          <SummaryCard
            title="Completed internships"
            value={overviewNumber(overview?.completedInternships)}
            detail={
              overviewError
                ? undefined
                : overview?.completionRate === null ||
                    overview?.completionRate === undefined
                  ? overview
                    ? 'No ended placements to calculate a rate'
                    : undefined
                  : `${overview.completionRate.toFixed(2)}% of ended placements completed`
            }
          />
          <SummaryCard
            title="Active companies"
            value={overviewNumber(overview?.activeCompanies)}
          />
          <SummaryCard
            title="Approved opportunities"
            value={overviewNumber(overview?.internshipOpportunities)}
          />
          <SummaryCard
            title="Active mentors"
            value={overviewNumber(overview?.activeMentors)}
          />
          <SummaryCard
            title="Overall placement rate"
            value={
              overview
                ? `${overview.placementRate.toFixed(2)}%`
                : isOverviewLoading
                  ? '…'
                  : 'Unavailable'
            }
          />
        </section>

        <Card>
          <CardHeader>
            <CardTitle>Company capacity</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-5 md:grid-cols-2">
            {overview ? (
              <>
                <ProgressBar
                  label="Occupied positions"
                  value={overview.occupiedPositions}
                  total={overview.totalPositions}
                />
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div>
                    <p className="text-lg font-semibold text-foreground">
                      {formatNumber(overview.totalPositions)}
                    </p>
                    <p className="text-xs text-muted-foreground">Total</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-foreground">
                      {formatNumber(overview.occupiedPositions)}
                    </p>
                    <p className="text-xs text-muted-foreground">Occupied</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-foreground">
                      {formatNumber(overview.availablePositions)}
                    </p>
                    <p className="text-xs text-muted-foreground">Available</p>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground md:col-span-2">
                {isOverviewLoading
                  ? 'Loading company capacity…'
                  : 'Company capacity data is unavailable.'}
              </p>
            )}
          </CardContent>
        </Card>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">Report categories</h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {REPORT_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setReportType(option.value)}
                aria-pressed={appliedFilters.reportType === option.value}
                className={cn(
                  'rounded-xl border p-4 text-left transition-colors',
                  appliedFilters.reportType === option.value
                    ? 'border-primary bg-primary-light'
                    : 'border-border bg-card hover:bg-muted/40'
                )}
              >
                <span className="font-semibold text-foreground">{option.label}</span>
                <span className="mt-1 block text-xs text-muted-foreground">
                  {option.description}
                </span>
              </button>
            ))}
          </div>
        </section>

        <Card>
          <CardHeader>
            <CardTitle>{reportOption?.label ?? 'Report'} filters</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Input
                label="Academic year / batch"
                value={draftFilters.academicYear ?? ''}
                onChange={(event) => setFilter('academicYear', event.target.value)}
                placeholder="e.g. 2018"
              />
              {isFilterAvailable(appliedFilters.reportType, 'student') && (
                <Input
                  label="Student"
                  value={draftFilters.student ?? ''}
                  onChange={(event) => setFilter('student', event.target.value)}
                  placeholder="Name or student ID"
                />
              )}
              {isFilterAvailable(appliedFilters.reportType, 'company') && (
                <Input
                  label="Company"
                  value={draftFilters.company ?? ''}
                  onChange={(event) => setFilter('company', event.target.value)}
                  placeholder="Company name"
                />
              )}
              {isFilterAvailable(appliedFilters.reportType, 'mentor') && (
                <Input
                  label="Mentor"
                  value={draftFilters.mentor ?? ''}
                  onChange={(event) => setFilter('mentor', event.target.value)}
                  placeholder="Name or staff ID"
                />
              )}
              {statusOptions.length > 0 && (
                <Select
                  label="Status"
                  value={draftFilters.status ?? ''}
                  onChange={(event) => setFilter('status', event.target.value)}
                  options={[
                    { value: '', label: 'All statuses' },
                    ...statusOptions,
                  ]}
                />
              )}
              {isFilterAvailable(appliedFilters.reportType, 'date') && (
                <>
                  <Input
                    label="From"
                    type="date"
                    value={draftFilters.from ?? ''}
                    onChange={(event) => setFilter('from', event.target.value)}
                  />
                  <Input
                    label="To"
                    type="date"
                    value={draftFilters.to ?? ''}
                    onChange={(event) => setFilter('to', event.target.value)}
                  />
                </>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={applyFilters}>
                Apply filters
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const reset = {
                    ...INITIAL_FILTERS,
                    reportType: appliedFilters.reportType,
                  };
                  setDraftFilters(reset);
                  setAppliedFilters(reset);
                }}
              >
                Clear filters
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>{dataset?.title ?? reportOption?.label}</CardTitle>
              {dataset && (
                <p className="mt-1 text-sm text-muted-foreground">
                  Generated {new Date(dataset.generatedAt).toLocaleString()} ·{' '}
                  {formatNumber(dataset.pagination.totalItems)} records
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={!dataset || isExporting}
                onClick={exportCsv}
              >
                {isExporting ? 'Preparing…' : 'Export CSV'}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={!dataset || isExporting}
                onClick={exportPdf}
              >
                Print / Save PDF
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {isReportLoading ? (
              <PageLoader />
            ) : reportError ? (
              <EmptyState
                title="Report could not be loaded"
                description={reportError}
                action={
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      setReportRequestVersion((version) => version + 1)
                    }
                  >
                    Retry
                  </Button>
                }
              />
            ) : !dataset || dataset.rows.length === 0 ? (
              <EmptyState
                title="No records match these filters"
                description="Try widening the reporting period or clearing one or more filters."
              />
            ) : (
              <>
                {dataset.summary.length > 0 && (
                  <details className="mb-4 rounded-lg border border-border p-4">
                    <summary className="cursor-pointer font-medium text-foreground">
                      Summary and status distributions ({dataset.summary.length})
                    </summary>
                    <dl className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                      {dataset.summary.map((item) => (
                        <div
                          key={item.label}
                          className="rounded-md bg-muted/40 p-3"
                        >
                          <dt className="text-xs text-muted-foreground">
                            {item.label}
                          </dt>
                          <dd className="mt-1 break-words font-semibold text-foreground">
                            {item.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </details>
                )}
                <div className="overflow-x-auto rounded-lg border border-border">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-muted/50 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      <tr>
                        {dataset.columns.map((column) => (
                          <th key={column.key} className="whitespace-nowrap px-4 py-3">
                            {column.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {dataset.rows.map((row, rowIndex) => (
                        <tr key={`${rowIndex}`} className="hover:bg-muted/30">
                          {dataset.columns.map((column) => {
                            const value = row[column.key];
                            const isStatus = column.key.toLowerCase().includes('status');
                            return (
                              <td
                                key={column.key}
                                className="max-w-[360px] whitespace-pre-wrap px-4 py-3 text-foreground"
                              >
                                {isStatus && value ? (
                                  <Badge variant="outline">{String(value).replace(/_/g, ' ')}</Badge>
                                ) : (
                                  value ?? '—'
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-muted-foreground">
                    Page {dataset.pagination.page} of {dataset.pagination.totalPages}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!dataset.pagination.hasPrevPage}
                      onClick={() =>
                        setAppliedFilters((current) => ({
                          ...current,
                          page: Math.max(1, current.page - 1),
                        }))
                      }
                    >
                      Previous
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!dataset.pagination.hasNextPage}
                      onClick={() =>
                        setAppliedFilters((current) => ({
                          ...current,
                          page: current.page + 1,
                        }))
                      }
                    >
                      Next
                    </Button>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
        </div>

        {activeTab === 'SUBMISSIONS' && <ReportSubmissionTrackingPanel />}

      {printDataset && (
        <>
        <style>{`
          @media print {
            body * { visibility: hidden !important; }
            #department-head-report-print,
            #department-head-report-print * { visibility: visible !important; }
            #department-head-report-print {
              display: block !important;
              position: absolute !important;
              inset: 0 !important;
              width: 100% !important;
              background: white !important;
            }
          }
        `}</style>
        <div
          id="department-head-report-print"
          className="hidden p-8 text-black"
        >
          <h1 className="text-2xl font-bold">{printDataset.title}</h1>
          <p className="mt-1 text-sm">
            Generated: {new Date(printDataset.generatedAt).toLocaleString()}
          </p>
          <p className="mt-1 text-sm">
            Reporting period: {printDataset.filters.academicYear ?? 'All available periods'}
          </p>
          <p className="mt-1 text-sm">
            Filters:{' '}
            {Object.entries(printDataset.filters)
              .filter(([, value]) => value !== null)
              .map(([key, value]) => `${key}: ${value}`)
              .join(' · ') || 'None'}
          </p>
          <p className="mt-1 text-sm">
            {formatNumber(printDataset.pagination.totalItems)} report records
          </p>
          {printDataset.summary.length > 0 && (
            <ul className="mt-3 list-disc pl-5 text-xs">
              {printDataset.summary.map((item) => (
                <li key={item.label}>
                  {item.label}: {item.value}
                </li>
              ))}
            </ul>
          )}
          <table className="mt-5 w-full border-collapse text-left text-xs">
            <thead>
              <tr>
                {printDataset.columns.map((column) => (
                  <th key={column.key} className="border border-gray-400 p-2">
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {printDataset.rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {printDataset.columns.map((column) => (
                    <td key={column.key} className="border border-gray-400 p-2">
                      {row[column.key] ?? ''}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
      </div>
    </RoleGuard>
  );
}
