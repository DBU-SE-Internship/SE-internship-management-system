'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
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
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { YearPicker } from '@/components/ui/year-picker';
import type { PaginationMeta } from '@/types/api.types';
import {
  fetchDepartmentHeadReportArchive,
  fetchDepartmentHeadReportAttachment,
  fetchDepartmentHeadReportSubmissions,
} from '../api/reports.api';
import { fetchMentors } from '../api/mentor-management.api';
import type {
  DepartmentHeadReportSubmission,
  ReportSubmissionSource,
} from '../types/report-submissions.types';
import type { MentorListItem } from '../types/mentor-management.types';

const PAGE_LIMIT = 20;
const MENTOR_PAGE_LIMIT = 100;

interface SubmissionResult {
  data: DepartmentHeadReportSubmission[];
  pagination: PaginationMeta;
}

async function fetchAllMentorOptions(): Promise<MentorListItem[]> {
  const firstPage = await fetchMentors({
    page: 1,
    limit: MENTOR_PAGE_LIMIT,
  });
  if (firstPage.pagination.totalPages <= 1) return firstPage.items;

  const otherPages = await Promise.all(
    Array.from({ length: firstPage.pagination.totalPages - 1 }, (_, index) =>
      fetchMentors({
        page: index + 2,
        limit: MENTOR_PAGE_LIMIT,
      })
    )
  );
  return [firstPage, ...otherPages]
    .flatMap((response) => response.items)
    .sort((left, right) => left.name.localeCompare(right.name));
}

function DetailField({
  label,
  value,
}: Readonly<{ label: string; value: string | null }>) {
  if (!value) return null;
  return (
    <div className="space-y-1">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="whitespace-pre-wrap text-sm text-foreground">{value}</dd>
    </div>
  );
}

function formatSubmittedAt(value: string): string {
  return new Date(value).toLocaleString();
}

function formatAcademicYear(startYear: string): string {
  const endYear = Number(startYear) + 1;
  return `${startYear}/${String(endYear).slice(-2)}`;
}

export function ReportSubmissionTrackingPanel() {
  const [source, setSource] = useState<ReportSubmissionSource>('MENTOR');
  const [draftSearch, setDraftSearch] = useState('');
  const [search, setSearch] = useState('');
  const [draftAcademicYear, setDraftAcademicYear] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [draftMentorId, setDraftMentorId] = useState('');
  const [mentorId, setMentorId] = useState('');
  const [page, setPage] = useState(1);
  const [reloadVersion, setReloadVersion] = useState(0);
  const [mentors, setMentors] = useState<MentorListItem[]>([]);
  const [mentorError, setMentorError] = useState<string | null>(null);
  const [isLoadingMentors, setIsLoadingMentors] = useState(true);
  const [isDownloadingArchive, setIsDownloadingArchive] = useState(false);
  const [archiveError, setArchiveError] = useState<string | null>(null);
  const [resultState, setResultState] = useState<{
    key: string;
    result: SubmissionResult;
  } | null>(null);
  const [errorState, setErrorState] = useState<{
    key: string;
    message: string;
  } | null>(null);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [attachmentState, setAttachmentState] = useState<{
    reportId: string;
    url: string;
  } | null>(null);
  const [attachmentLoading, setAttachmentLoading] = useState(false);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const requestVersion = useRef(0);
  const attachmentUrl = useRef<string | null>(null);

  const requestKey = JSON.stringify([
    source,
    search,
    academicYear,
    mentorId,
    page,
    reloadVersion,
  ]);
  const mentorOptions = useMemo(
    () => [
      { value: '', label: 'All mentors' },
      ...mentors.map((mentor) => ({
        value: mentor.id,
        label: `${mentor.name} (${mentor.staffId})`,
      })),
    ],
    [mentors]
  );
  const result =
    resultState?.key === requestKey ? resultState.result : null;
  const error = errorState?.key === requestKey ? errorState.message : null;
  const selectedReport =
    result?.data.find((item) => item.reportId === selectedReportId) ?? null;

  useEffect(() => {
    let active = true;
    void fetchAllMentorOptions()
      .then((items) => {
        if (active) setMentors(items);
      })
      .catch((cause: unknown) => {
        if (active) {
          setMentorError(
            cause instanceof Error
              ? cause.message
              : 'Unable to load the mentor list.'
          );
        }
      })
      .finally(() => {
        if (active) setIsLoadingMentors(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetchDepartmentHeadReportSubmissions(
      source,
      {
        search,
        ...(academicYear
          ? { academicYear: formatAcademicYear(academicYear) }
          : {}),
        ...(mentorId ? { mentorId } : {}),
      },
      page,
      PAGE_LIMIT
    )
      .then((response) => {
        if (active) {
          setResultState({
            key: requestKey,
            result: { data: response.data, pagination: response.pagination },
          });
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setErrorState({
            key: requestKey,
            message:
              cause instanceof Error
                ? cause.message
                : 'Unable to load submitted reports.',
          });
        }
      });

    return () => {
      active = false;
    };
  }, [academicYear, mentorId, page, requestKey, search, source]);

  useEffect(
    () => () => {
      requestVersion.current += 1;
      if (attachmentUrl.current) {
        URL.revokeObjectURL(attachmentUrl.current);
      }
    },
    []
  );

  function clearAttachmentPreview() {
    requestVersion.current += 1;
    if (attachmentUrl.current) {
      URL.revokeObjectURL(attachmentUrl.current);
      attachmentUrl.current = null;
    }
    setAttachmentState(null);
    setAttachmentLoading(false);
    setAttachmentError(null);
  }

  function changeSource(nextSource: ReportSubmissionSource) {
    if (nextSource === source) return;
    clearAttachmentPreview();
    setSelectedReportId(null);
    setSource(nextSource);
    setPage(1);
  }

  function applyFilters() {
    clearAttachmentPreview();
    setSelectedReportId(null);
    setSearch(draftSearch.trim());
    setAcademicYear(draftAcademicYear.trim());
    setMentorId(draftMentorId);
    setPage(1);
    setArchiveError(null);
  }

  function clearFilters() {
    clearAttachmentPreview();
    setSelectedReportId(null);
    setDraftSearch('');
    setSearch('');
    setDraftAcademicYear('');
    setAcademicYear('');
    setDraftMentorId('');
    setMentorId('');
    setPage(1);
    setArchiveError(null);
  }

  async function downloadArchive() {
    const selectedYearStart = draftAcademicYear.trim();
    const selectedSearch = draftSearch.trim();
    if (!selectedYearStart) return;
    const selectedAcademicYear = formatAcademicYear(selectedYearStart);
    applyFilters();
    setArchiveError(null);
    setIsDownloadingArchive(true);
    try {
      const { blob, fileName } = await fetchDepartmentHeadReportArchive(
        source,
        selectedAcademicYear,
        draftMentorId || undefined,
        selectedSearch || undefined
      );
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const sourcePrefix = source === 'SUPERVISOR' ? 'supervisor' : 'mentor';
      link.download =
        fileName ??
        `SEIMS-${sourcePrefix}-final-reports-${selectedAcademicYear.replace('/', '-')}.zip`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (cause: unknown) {
      setArchiveError(
        cause instanceof Error
          ? cause.message
          : 'Unable to download the selected report files.'
      );
    } finally {
      setIsDownloadingArchive(false);
    }
  }

  async function viewSubmission(submission: DepartmentHeadReportSubmission) {
    setSelectedReportId(submission.reportId);
    clearAttachmentPreview();

    if (!submission.hasAttachment) return;

    const currentRequest = requestVersion.current;
    setAttachmentLoading(true);
    try {
      const { blob } = await fetchDepartmentHeadReportAttachment(
        submission.source,
        submission.reportId
      );
      if (currentRequest !== requestVersion.current) return;
      const url = URL.createObjectURL(blob);
      attachmentUrl.current = url;
      setAttachmentState({ reportId: submission.reportId, url });
    } catch (cause: unknown) {
      if (currentRequest === requestVersion.current) {
        setAttachmentError(
          cause instanceof Error
            ? cause.message
            : 'Unable to open the report attachment.'
        );
      }
    } finally {
      if (currentRequest === requestVersion.current) {
        setAttachmentLoading(false);
      }
    }
  }

  async function downloadAttachment(submission: DepartmentHeadReportSubmission) {
    setAttachmentError(null);
    try {
      const { blob, fileName } = await fetchDepartmentHeadReportAttachment(
        submission.source,
        submission.reportId
      );
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download =
        fileName ??
        submission.fileName ??
        `${submission.studentId}-final-report`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (cause: unknown) {
      setAttachmentError(
        cause instanceof Error
          ? cause.message
          : 'Unable to download the report attachment.'
      );
    }
  }

  function printSupervisorReport() {
    if (selectedReport?.source === 'SUPERVISOR') {
      window.print();
    }
  }

  const isLoading = result === null && error === null;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Final report submissions</CardTitle>
          <CardDescription>
            Review final reports sent to the Department Head. Supervisor reports
            are submitted as report details; mentor reports include their
            uploaded document when available.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div
            aria-label="Report submitter"
            className="flex flex-wrap gap-2"
            role="tablist"
          >
            <Button
              type="button"
              role="tab"
              aria-selected={source === 'MENTOR'}
              variant={source === 'MENTOR' ? 'primary' : 'outline'}
              onClick={() => changeSource('MENTOR')}
            >
              Mentor submissions
            </Button>
            <Button
              type="button"
              role="tab"
              aria-selected={source === 'SUPERVISOR'}
              variant={source === 'SUPERVISOR' ? 'primary' : 'outline'}
              onClick={() => changeSource('SUPERVISOR')}
            >
              Supervisor submissions
            </Button>
          </div>

          <form
            className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(160px,0.7fr)_minmax(220px,1fr)_minmax(240px,1.2fr)_auto_auto]"
            onSubmit={(event) => {
              event.preventDefault();
              applyFilters();
            }}
          >
            <YearPicker
              label="Academic year"
              value={draftAcademicYear}
              onChange={setDraftAcademicYear}
              clearable
              emptyLabel="All years"
              hint="Choose the starting year; for example, 2026 means 2026/27."
            />
            <Select
              label="Academic mentor"
              value={draftMentorId}
              onChange={(event) => setDraftMentorId(event.target.value)}
              options={mentorOptions}
              disabled={isLoadingMentors || Boolean(mentorError)}
              hint={isLoadingMentors ? 'Loading mentors…' : undefined}
            />
            <div>
              <Input
                label="Find student"
                value={draftSearch}
                onChange={(event) => setDraftSearch(event.target.value)}
                placeholder="Search by student name or ID"
              />
            </div>
            <Button type="submit">
              Apply filters
            </Button>
            <Button type="button" variant="outline" onClick={clearFilters}>
              Clear
            </Button>
          </form>

          {mentorError && (
            <Alert variant="error" title="Mentor list unavailable">
              {mentorError}
            </Alert>
          )}
          {archiveError && (
            <Alert variant="error" title="ZIP download failed">
              {archiveError}
            </Alert>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/20 p-3">
            <p className="text-sm text-muted-foreground">
              {source === 'MENTOR'
                ? 'Download uploaded mentor reports for the selected year and filters as one ZIP file.'
                : 'Download submitted supervisor final report PDFs for the selected year and filters as one ZIP file.'}
            </p>
            <Button
              type="button"
              disabled={!draftAcademicYear || isDownloadingArchive}
              isLoading={isDownloadingArchive}
              onClick={() => void downloadArchive()}
            >
              Download batch files (.zip)
            </Button>
          </div>

          {attachmentError && (
            <Alert variant="error" title="Report file unavailable">
              {attachmentError}
            </Alert>
          )}

          {isLoading ? (
            <PageLoader message="Loading report submissions..." />
          ) : error ? (
            <EmptyState
              title="Submissions could not be loaded"
              description={error}
              action={
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setReloadVersion((version) => version + 1)}
                >
                  Retry
                </Button>
              }
            />
          ) : !result || result.data.length === 0 ? (
            <EmptyState
              title="No final reports found"
              description={
                search || academicYear || mentorId
                  ? 'No reports match the selected year, mentor, and student search.'
                  : source === 'MENTOR'
                    ? 'Mentor final reports sent to the Department Head will appear here.'
                    : 'Submitted supervisor final reports will appear here.'
              }
            />
          ) : (
            <>
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-left text-sm">
                  <thead className="bg-muted/50 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3">Student</th>
                      <th className="px-4 py-3">Academic year</th>
                      <th className="px-4 py-3">Batch</th>
                      <th className="px-4 py-3">Submitted by</th>
                      <th className="px-4 py-3">Report</th>
                      <th className="px-4 py-3">Submitted</th>
                      <th className="px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {result.data.map((submission) => (
                      <tr key={submission.reportId} className="hover:bg-muted/30">
                        <td className="px-4 py-3">
                          <p className="font-medium text-foreground">
                            {submission.studentName}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {submission.studentId}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-foreground">
                          {submission.academicYear}
                        </td>
                        <td className="px-4 py-3 text-foreground">
                          {submission.batch ?? '—'}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-foreground">
                            {submission.submitterName}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {submission.companyName}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-foreground">
                            {submission.title}
                          </p>
                          {submission.hasAttachment ? (
                            <Badge variant="outline">
                              {submission.fileName ?? 'Attached file'}
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              Report details
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-foreground">
                          {formatSubmittedAt(submission.submittedAt)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => void viewSubmission(submission)}
                            >
                              View
                            </Button>
                            {submission.hasAttachment && (
                              <Button
                                type="button"
                                size="sm"
                                onClick={() =>
                                  void downloadAttachment(submission)
                                }
                              >
                                Download
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {result.pagination.totalItems > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-muted-foreground">
                    {result.pagination.totalItems} submission
                    {result.pagination.totalItems === 1 ? '' : 's'} · Page{' '}
                    {result.pagination.page} of {result.pagination.totalPages}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={!result.pagination.hasPrevPage || isLoading}
                      onClick={() => {
                        clearAttachmentPreview();
                        setSelectedReportId(null);
                        setPage((current) => Math.max(1, current - 1));
                      }}
                    >
                      Previous
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={!result.pagination.hasNextPage || isLoading}
                      onClick={() => {
                        clearAttachmentPreview();
                        setSelectedReportId(null);
                        setPage((current) => current + 1);
                      }}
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

      {selectedReport && (
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <CardTitle>{selectedReport.title}</CardTitle>
              <CardDescription>
                {selectedReport.studentName} ({selectedReport.studentId}) ·{' '}
                {selectedReport.companyName} · Submitted by{' '}
                {selectedReport.submitterName} on{' '}
                {formatSubmittedAt(selectedReport.submittedAt)}
              </CardDescription>
            </div>
            {selectedReport.source === 'SUPERVISOR' && (
              <div className="flex flex-wrap gap-2">
                {selectedReport.hasAttachment && (
                  <Button
                    type="button"
                    onClick={() => void downloadAttachment(selectedReport)}
                  >
                    Download PDF
                  </Button>
                )}
                <Button
                  type="button"
                  variant={selectedReport.hasAttachment ? 'outline' : 'primary'}
                  onClick={printSupervisorReport}
                >
                  Print / Save PDF
                </Button>
              </div>
            )}
          </CardHeader>
          <CardContent className="space-y-5">
            {selectedReport.source === 'MENTOR' ? (
              <>
                <DetailField label="Report summary" value={selectedReport.summary} />
                {selectedReport.hasAttachment ? (
                  attachmentLoading ? (
                    <PageLoader message="Opening report attachment..." />
                  ) : attachmentState?.reportId === selectedReport.reportId ? (
                    <iframe
                      title={`${selectedReport.studentName} final report attachment`}
                      src={attachmentState.url}
                      className="h-[70vh] min-h-[420px] w-full rounded-lg border border-border"
                    />
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Select View to open the uploaded report document.
                    </p>
                  )
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No uploaded document is available for this submission.
                  </p>
                )}
              </>
            ) : (
              <>
                <dl className="grid gap-4 md:grid-cols-2">
                  <DetailField
                    label="Completion summary"
                    value={selectedReport.summary}
                  />
                  <DetailField
                    label="Tasks overview"
                    value={selectedReport.tasksOverview}
                  />
                  <DetailField
                    label="Attendance overview"
                    value={selectedReport.attendanceOverview}
                  />
                  <DetailField label="Strengths" value={selectedReport.strengths} />
                  <DetailField
                    label="Areas for improvement"
                    value={selectedReport.areasForImprovement}
                  />
                  <DetailField
                    label="Recommendation"
                    value={selectedReport.recommendation}
                  />
                </dl>
                {selectedReport.hasAttachment &&
                  (attachmentLoading ? (
                    <PageLoader message="Opening supervisor final report PDF..." />
                  ) : attachmentState?.reportId === selectedReport.reportId ? (
                    <iframe
                      title={`${selectedReport.studentName} final report PDF`}
                      src={attachmentState.url}
                      className="h-[70vh] min-h-[420px] w-full rounded-lg border border-border"
                    />
                  ) : null)}
                <style>{`
                  @media print {
                    body * { visibility: hidden !important; }
                    #department-head-supervisor-report-print,
                    #department-head-supervisor-report-print * {
                      visibility: visible !important;
                    }
                    #department-head-supervisor-report-print {
                      display: block !important;
                      position: absolute !important;
                      inset: 0 !important;
                      width: 100% !important;
                      background: white !important;
                    }
                  }
                `}</style>
                <div
                  id="department-head-supervisor-report-print"
                  className="hidden p-8 text-black"
                >
                  <h1 className="text-2xl font-bold">{selectedReport.title}</h1>
                  <p className="mt-2">
                    Student: {selectedReport.studentName} (
                    {selectedReport.studentId})
                  </p>
                  <p>Company: {selectedReport.companyName}</p>
                  <p>Submitted by: {selectedReport.submitterName}</p>
                  <p>Submitted: {formatSubmittedAt(selectedReport.submittedAt)}</p>
                  <dl className="mt-6 space-y-4">
                    {[
                      ['Completion summary', selectedReport.summary],
                      ['Tasks overview', selectedReport.tasksOverview],
                      ['Attendance overview', selectedReport.attendanceOverview],
                      ['Strengths', selectedReport.strengths],
                      [
                        'Areas for improvement',
                        selectedReport.areasForImprovement,
                      ],
                      ['Recommendation', selectedReport.recommendation],
                    ]
                      .filter((field): field is [string, string] =>
                        Boolean(field[1])
                      )
                      .map(([label, value]) => (
                        <div key={label}>
                          <dt className="font-bold">{label}</dt>
                          <dd className="whitespace-pre-wrap">{value}</dd>
                        </div>
                      ))}
                  </dl>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
