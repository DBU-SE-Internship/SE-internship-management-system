'use client';

import React, { useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { BackLink } from '@/components/ui/back-link';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { SummaryCard } from '@/components/ui/summary-card';
import { cn, formatDate, formatEnum } from '@/lib/utils';
import { useCompanyReports } from '../hooks/useCompanyReportsSettings';
import type { CompanyStudentReportItem } from '../types/reports-settings.types';
import type { CompanyPlacementStatus } from '../types/placements.types';
import { placementStatusVariant } from './placement-ui.utils';

type ReportTab = 'STUDENTS' | 'CAPACITIES' | 'AUDIT';

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'All placement statuses' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'TERMINATED', label: 'Terminated' },
];

function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function downloadCsvReport(
  companyName: string,
  rows: CompanyStudentReportItem[]
) {
  const headers = [
    'Student Name',
    'Student ID',
    'Department',
    'Academic Year',
    'Placement Status',
    'Industry Supervisor',
    'Present Days',
    'Late Days',
    'Excused Days',
    'Absent Days',
    'Active Tasks',
    'Evaluated Tasks',
    'Evaluation Status',
    'Evaluation Percentage',
    'Final Report Status',
  ];

  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((item) =>
      [
        item.studentName,
        item.studentIdentifier ?? 'Not assigned',
        item.department ?? '',
        item.academicYear,
        item.status,
        item.supervisor?.fullName ?? 'Unassigned',
        item.attendance.present,
        item.attendance.late,
        item.attendance.excused,
        item.attendance.absent,
        item.tasks.totalActive,
        item.tasks.evaluatedCount,
        item.evaluation?.status ?? 'Not started',
        item.evaluation?.percentage !== null &&
        item.evaluation?.percentage !== undefined
          ? `${item.evaluation.percentage.toFixed(1)}%`
          : '',
        item.finalReport?.status ?? 'Not started',
      ]
        .map(escapeCsvCell)
        .join(',')
    ),
  ];

  const blob = new Blob([lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const slug = companyName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  anchor.href = url;
  anchor.download = `${slug || 'company'}-internship-report.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function CompanyReportsWorkspace() {
  const [activeTab, setActiveTab] = useState<ReportTab>('STUDENTS');
  const [searchInput, setSearchInput] = useState('');
  const [searchFilter, setSearchFilter] = useState('');
  const [academicYearFilter, setAcademicYearFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<
    CompanyPlacementStatus | 'ALL'
  >('ALL');
  const [supervisorFilter, setSupervisorFilter] = useState('ALL');
  const [selectedReport, setSelectedReport] =
    useState<CompanyStudentReportItem | null>(null);

  const { data, isLoading, errorMessage, refresh } = useCompanyReports({
    ...(academicYearFilter !== 'ALL'
      ? { academicYear: academicYearFilter }
      : {}),
    ...(statusFilter !== 'ALL' ? { placementStatus: statusFilter } : {}),
    ...(supervisorFilter !== 'ALL' ? { supervisorId: supervisorFilter } : {}),
    ...(searchFilter ? { search: searchFilter } : {}),
  });

  const academicYearOptions = useMemo(
    () => [
      { value: 'ALL', label: 'All academic years' },
      ...(data?.filterOptions.academicYears ?? []).map((yr) => ({
        value: yr,
        label: yr,
      })),
    ],
    [data?.filterOptions.academicYears]
  );

  const supervisorOptions = useMemo(
    () => [
      { value: 'ALL', label: 'All supervisors' },
      { value: 'UNASSIGNED', label: 'Unassigned interns only' },
      ...(data?.filterOptions.supervisors ?? []).map((sup) => ({
        value: sup.userId,
        label: `${sup.fullName} (${sup.department})`,
      })),
    ],
    [data?.filterOptions.supervisors]
  );

  function applySearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearchFilter(searchInput.trim());
  }

  function clearFilters() {
    setSearchInput('');
    setSearchFilter('');
    setAcademicYearFilter('ALL');
    setStatusFilter('ALL');
    setSupervisorFilter('ALL');
  }

  const hasFilters =
    Boolean(searchFilter) ||
    academicYearFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    supervisorFilter !== 'ALL';

  const summary = data?.summary;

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
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <BackLink href="/company-rep" label="dashboard" />
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Internship Monitoring &amp; Reports
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Read-only overview of intern attendance, task evaluation progress,
              final supervisor reports, capacity utilization, and audit history.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Button
              type="button"
              variant="outline"
              disabled={!data || data.studentReports.length === 0}
              onClick={() => {
                if (data) {
                  downloadCsvReport(data.company.name, data.studentReports);
                }
              }}
            >
              Export CSV
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={!data}
              onClick={() => window.print()}
            >
              Print report
            </Button>
          </div>
        </div>

        <section
          aria-label="Internship report KPIs"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <SummaryCard
            title="Active / total interns"
            value={
              summary
                ? `${summary.activePlacements} / ${summary.totalPlacements}`
                : undefined
            }
            description={
              summary
                ? `${summary.approvedTotalSlots} approved seats (${summary.remainingTotalSlots} open)`
                : undefined
            }
            isLoading={isLoading}
          />
          <SummaryCard
            title="Attendance rate"
            value={
              summary
                ? summary.attendanceRatePercent !== null
                  ? `${summary.attendanceRatePercent}%`
                  : 'No logs'
                : undefined
            }
            description={
              summary
                ? `${summary.highAbsenceRiskCount} student(s) with 5+ absences`
                : undefined
            }
            isLoading={isLoading}
          />
          <SummaryCard
            title="Supervisor coverage"
            value={
              summary
                ? `${summary.assignedSupervisorCount} / ${summary.totalPlacements}`
                : undefined
            }
            description={
              summary
                ? `${summary.unassignedSupervisorCount} pending supervisor assignment`
                : undefined
            }
            isLoading={isLoading}
          />
          <SummaryCard
            title="Evaluations & final reports"
            value={
              summary
                ? `${summary.submittedEvaluationsCount} / ${summary.submittedFinalReportsCount}`
                : undefined
            }
            description="Submitted evaluations / final reports"
            isLoading={isLoading}
          />
        </section>

        <form
          onSubmit={applySearch}
          className="grid items-end gap-4 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.2fr)_180px_190px_220px_auto_auto] print:hidden"
        >
          <Input
            label="Search intern or supervisor"
            placeholder="Search by student name, ID, or supervisor"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <Select
            label="Academic year"
            options={academicYearOptions}
            value={academicYearFilter}
            onChange={(e) => setAcademicYearFilter(e.target.value)}
          />
          <Select
            label="Placement status"
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as CompanyPlacementStatus | 'ALL')
            }
          />
          <Select
            label="Supervisor"
            options={supervisorOptions}
            value={supervisorFilter}
            onChange={(e) => setSupervisorFilter(e.target.value)}
          />
          <Button type="submit" variant="outline">
            Search
          </Button>
          {hasFilters && (
            <Button type="button" variant="ghost" onClick={clearFilters}>
              Clear
            </Button>
          )}
        </form>

        <div className="flex flex-wrap gap-2 border-b border-border pb-3 print:hidden">
          {(
            [
              {
                key: 'STUDENTS',
                label: `Intern Progress (${data?.studentReports.length ?? 0})`,
              },
              {
                key: 'CAPACITIES',
                label: `Capacity Utilization (${data?.capacityReports.length ?? 0})`,
              },
              {
                key: 'AUDIT',
                label: `Governance & Audit Trail (${data?.auditTrail.length ?? 0})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                'rounded-lg px-4 py-2 text-sm font-medium transition-colors',
                activeTab === tab.key
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {errorMessage ? (
          <Alert variant="error" title="Could not load internship reports">
            <p>{errorMessage}</p>
            <Button
              className="mt-3"
              size="sm"
              variant="outline"
              onClick={refresh}
            >
              Retry
            </Button>
          </Alert>
        ) : isLoading ? (
          <Card>
            <CardContent className="p-6 text-sm text-muted-foreground">
              Generating company monitoring report...
            </CardContent>
          </Card>
        ) : !data ? (
          <EmptyState
            title="Report data unavailable"
            description="No report summary could be retrieved for this company."
          />
        ) : activeTab === 'STUDENTS' ? (
          data.studentReports.length === 0 ? (
            <EmptyState
              title="No matching intern placements"
              description={
                hasFilters
                  ? 'Try adjusting your academic year, supervisor, or status filters.'
                  : 'Intern monitoring metrics will appear once students are placed at your company.'
              }
              action={
                hasFilters ? (
                  <Button variant="outline" size="sm" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Intern
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Cycle &amp; status
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Supervisor
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Attendance
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Tasks reviewed
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Supervisor eval
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Final report
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Details
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.studentReports.map((item) => (
                    <tr key={item.placementId} className="hover:bg-muted/20">
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">
                          {item.studentName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {item.studentIdentifier ?? 'ID pending'}
                          {item.department ? ` • ${item.department}` : ''}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">
                          {item.academicYear}
                        </p>
                        <div className="mt-1">
                          <Badge variant={placementStatusVariant(item.status)}>
                            {formatEnum(item.status)}
                          </Badge>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {item.supervisor ? (
                          <div>
                            <p className="font-medium text-foreground">
                              {item.supervisor.fullName}
                            </p>
                            {item.supervisor.department && (
                              <p className="text-xs text-muted-foreground">
                                {item.supervisor.department}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Unassigned
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="space-y-1 text-xs">
                          <p className="text-foreground">
                            P: {item.attendance.present} • L:{' '}
                            {item.attendance.late} • A: {item.attendance.absent}
                          </p>
                          {item.attendance.highAbsenceRisk && (
                            <Badge variant="destructive">
                              Absence risk (&ge;5)
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {item.tasks.evaluatedCount} / {item.tasks.totalActive}
                      </td>
                      <td className="px-4 py-3">
                        {item.evaluation ? (
                          <div className="space-y-1">
                            <Badge
                              variant={
                                item.evaluation.status === 'SUBMITTED'
                                  ? 'success'
                                  : 'warning'
                              }
                            >
                              {formatEnum(item.evaluation.status)}
                            </Badge>
                            {item.evaluation.percentage !== null && (
                              <p className="text-xs font-medium text-foreground">
                                {item.evaluation.percentage.toFixed(1)}%
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Not started
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {item.finalReport ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedReport(item)}
                          >
                            View ({formatEnum(item.finalReport.status)})
                          </Button>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Pending
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/company-rep/students/${item.placementId}`}
                          className={buttonVariants({
                            variant: 'outline',
                            size: 'sm',
                          })}
                        >
                          Placement
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : activeTab === 'CAPACITIES' ? (
          data.capacityReports.length === 0 ? (
            <EmptyState
              title="No capacity cycles recorded"
              description="Create an internship capacity announcement to track utilization here."
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Academic year
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Semester
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Status
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Placed / Total slots
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Remaining
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Utilization
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.capacityReports.map((cap) => (
                    <tr key={cap.id} className="hover:bg-muted/20">
                      <td className="px-4 py-3 font-medium text-foreground">
                        {cap.academicYear}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {cap.semester ? formatEnum(cap.semester) : 'N/A'}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            cap.status === 'APPROVED'
                              ? 'success'
                              : cap.status === 'REVISION_REQUESTED'
                                ? 'destructive'
                                : 'warning'
                          }
                        >
                          {formatEnum(cap.status)}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-foreground">
                        {cap.utilizedSlots} / {cap.totalSlots}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {cap.remainingSlots}
                      </td>
                      <td className="px-4 py-3 font-medium text-foreground">
                        {cap.utilizationPercent}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : data.auditTrail.length === 0 ? (
          <EmptyState
            title="No audit activity recorded"
            description="Company governance and placement timeline events will appear here."
          />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Company Governance &amp; Placement Timeline</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.auditTrail.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-3 last:border-b-0 last:pb-0"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          entry.source === 'COMPANY_AUDIT'
                            ? 'primary'
                            : 'secondary'
                        }
                      >
                        {formatEnum(entry.action)}
                      </Badge>
                      {entry.actorName && (
                        <span className="text-xs text-muted-foreground">
                          by {entry.actorName}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-foreground">
                      {entry.summary}
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {formatDate(entry.createdAt)}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {selectedReport?.finalReport && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="final-report-preview-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          >
            <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-border bg-card p-6 shadow-xl space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
                <div>
                  <h2
                    id="final-report-preview-title"
                    className="text-lg font-semibold text-foreground"
                  >
                    Supervisor Final Report &mdash; {selectedReport.studentName}
                  </h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Read-only summary authored by{' '}
                    {selectedReport.supervisor?.fullName ?? 'Supervisor'} •{' '}
                    {formatEnum(selectedReport.finalReport.status)}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSelectedReport(null)}
                >
                  Close
                </Button>
              </div>

              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Completion summary
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-foreground">
                    {selectedReport.finalReport.completionSummary}
                  </p>
                </div>
                {selectedReport.finalReport.tasksOverview && (
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Tasks overview
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-foreground">
                      {selectedReport.finalReport.tasksOverview}
                    </p>
                  </div>
                )}
                {selectedReport.finalReport.attendanceOverview && (
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Attendance overview
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-foreground">
                      {selectedReport.finalReport.attendanceOverview}
                    </p>
                  </div>
                )}
                {selectedReport.finalReport.strengths && (
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Strengths
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-foreground">
                      {selectedReport.finalReport.strengths}
                    </p>
                  </div>
                )}
                {selectedReport.finalReport.areasForImprovement && (
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Areas for improvement
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-foreground">
                      {selectedReport.finalReport.areasForImprovement}
                    </p>
                  </div>
                )}
                {selectedReport.finalReport.recommendation && (
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Recommendation
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-foreground">
                      {selectedReport.finalReport.recommendation}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </RoleGuard>
  );
}
