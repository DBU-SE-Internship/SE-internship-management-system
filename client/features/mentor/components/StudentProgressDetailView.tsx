'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { RoleGuard } from '@/components/auth/role-guard';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { useStudentProgressDetail } from '../hooks/useStudentProgressDetail';
import type { ProgressHealthStatus } from '../types/mentor.types';

interface StudentProgressDetailViewProps {
  studentId: string;
}

const STATUS_BADGE: Record<
  ProgressHealthStatus,
  { label: string; variant: 'success' | 'warning' | 'destructive' }
> = {
  ON_TRACK: { label: 'On Track', variant: 'success' },
  DELAYED: { label: 'Delayed', variant: 'warning' },
  INSUFFICIENT: { label: 'Insufficient', variant: 'destructive' },
};

const SUBMISSION_STATUS_BADGE: Record<
  'PENDING_REVIEW' | 'APPROVED' | 'RETURNED',
  { label: string; variant: 'warning' | 'success' | 'destructive' }
> = {
  APPROVED: { label: 'Approved', variant: 'success' },
  PENDING_REVIEW: { label: 'Pending Review', variant: 'warning' },
  RETURNED: { label: 'Returned', variant: 'destructive' },
};

const PAGE_SIZE = 5;

function toLocalDateKey(isoDate: string): string {
  const d = new Date(isoDate);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function matchesDateFilter(
  isoDate: string,
  period: 'ALL' | 'WEEK' | 'MONTH',
  selectedDate: string
): boolean {
  if (selectedDate) {
    return toLocalDateKey(isoDate) === selectedDate;
  }
  if (period === 'ALL') return true;
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const days = diffMs / (1000 * 60 * 60 * 24);
  return period === 'WEEK' ? days <= 7 : days <= 30;
}

export function StudentProgressDetailView({
  studentId,
}: StudentProgressDetailViewProps) {
  const { detail, isLoading, error, refresh, addFeedback, sendInfoRequest } =
    useStudentProgressDetail(studentId);

  const [activeTab, setActiveTab] = useState<'activities' | 'reports' | 'updates'>(
    'activities'
  );
  const [periodFilter, setPeriodFilter] = useState<'ALL' | 'WEEK' | 'MONTH'>('ALL');
  const [selectedDate, setSelectedDate] = useState('');
  const [page, setPage] = useState(1);
  const [highlightedItemId, setHighlightedItemId] = useState<string | null>(null);
  const [showQuickActions, setShowQuickActions] = useState(false);
  const [showTimelineFilters, setShowTimelineFilters] = useState(false);
  const [actionTab, setActionTab] = useState<'feedback' | 'request'>('feedback');

  const [rating, setRating] = useState<'EXCELLENT' | 'SATISFACTORY' | 'NEEDS_IMPROVEMENT'>('SATISFACTORY');
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);

  const [infoTarget, setInfoTarget] = useState<'STUDENT' | 'SUPERVISOR'>('STUDENT');
  const [infoMessage, setInfoMessage] = useState('');
  const [infoError, setInfoError] = useState<string | null>(null);
  const [infoSuccess, setInfoSuccess] = useState<string | null>(null);
  const [isSendingRequest, setIsSendingRequest] = useState(false);

  async function handleFeedbackSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedbackError(null);
    setFeedbackSuccess(null);

    if (feedbackComment.trim().length < 5) {
      setFeedbackError('Feedback must be at least 5 characters.');
      return;
    }

    setIsSubmittingFeedback(true);
    try {
      await addFeedback({ comment: feedbackComment.trim(), rating });
      setFeedbackComment('');
      setFeedbackSuccess('Feedback submitted.');
    } catch (err: unknown) {
      setFeedbackError(
        err instanceof Error ? err.message : 'Failed to submit feedback.'
      );
    } finally {
      setIsSubmittingFeedback(false);
    }
  }

  async function handleInfoRequestSubmit(e: React.FormEvent) {
    e.preventDefault();
    setInfoError(null);
    setInfoSuccess(null);

    if (infoMessage.trim().length < 5) {
      setInfoError('Request message must be at least 5 characters.');
      return;
    }

    setIsSendingRequest(true);
    try {
      await sendInfoRequest({ target: infoTarget, message: infoMessage.trim() });
      setInfoMessage('');
      setInfoSuccess('Information request sent.');
    } catch (err: unknown) {
      setInfoError(
        err instanceof Error ? err.message : 'Failed to send request.'
      );
    } finally {
      setIsSendingRequest(false);
    }
  }

  const filteredActivities = (detail?.activities ?? []).filter((act) =>
    matchesDateFilter(act.completedAt, periodFilter, selectedDate)
  );
  const filteredReports = (detail?.progressReports ?? []).filter((rep) =>
    matchesDateFilter(rep.submittedAt, periodFilter, selectedDate)
  );
  const filteredUpdates = (detail?.supervisorUpdates ?? []).filter((upd) =>
    matchesDateFilter(upd.submittedAt, periodFilter, selectedDate)
  );

  const activeItemsCount =
    activeTab === 'activities'
      ? filteredActivities.length
      : activeTab === 'reports'
        ? filteredReports.length
        : filteredUpdates.length;
  const totalPages = Math.max(1, Math.ceil(activeItemsCount / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;

  const pagedActivities = filteredActivities.slice(startIndex, startIndex + PAGE_SIZE);
  const pagedReports = filteredReports.slice(startIndex, startIndex + PAGE_SIZE);
  const pagedUpdates = filteredUpdates.slice(startIndex, startIndex + PAGE_SIZE);

  const rawTabCount =
    activeTab === 'activities'
      ? (detail?.activities.length ?? 0)
      : activeTab === 'reports'
        ? (detail?.progressReports.length ?? 0)
        : (detail?.supervisorUpdates.length ?? 0);

  function handleTabChange(nextTab: 'activities' | 'reports' | 'updates') {
    setActiveTab(nextTab);
    setPeriodFilter('ALL');
    setSelectedDate('');
    setPage(1);
    setHighlightedItemId(null);
    setShowTimelineFilters(false);
  }

  function jumpToItem(targetTab: 'activities' | 'updates', itemId: string) {
    const items =
      targetTab === 'activities'
        ? (detail?.activities ?? [])
        : (detail?.supervisorUpdates ?? []);
    const index = items.findIndex((item) => item.id === itemId);
    const targetPage = index >= 0 ? Math.floor(index / PAGE_SIZE) + 1 : 1;

    setActiveTab(targetTab);
    setPeriodFilter('ALL');
    setSelectedDate('');
    setPage(targetPage);
    setHighlightedItemId(itemId);

    window.setTimeout(() => {
      document
        .getElementById(`progress-item-${itemId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 50);
  }

  return (
    <RoleGuard allowedRoles={['MENTOR']}>
      <div className="space-y-5">
        {/* Sticky Student Header */}
        <div className="sticky top-[56px] z-20 flex flex-col gap-3 bg-background py-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                {detail ? detail.studentName : 'Student Progress'}
              </h1>
              {detail && (
                <Badge variant={STATUS_BADGE[detail.progressStatus].variant}>
                  {STATUS_BADGE[detail.progressStatus].label}
                </Badge>
              )}
            </div>
            {detail && (
              <p className="mt-1 text-sm text-muted-foreground">
                {detail.studentIdentifier} &middot; {detail.companyName} &middot;
                Supervisor: {detail.supervisorName}
              </p>
            )}
          </div>
          {detail && (
            <div className="relative shrink-0">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowQuickActions((prev) => !prev)}
              >
                Quick Actions &#9662;
              </Button>
              {showQuickActions && (
                <div className="absolute right-0 z-30 mt-1.5 w-48 rounded-lg border border-border bg-card py-1 shadow-lg">
                  <Link
                    href={`/mentor/visits?studentId=${encodeURIComponent(detail.studentId)}`}
                    onClick={() => setShowQuickActions(false)}
                    className="block px-3.5 py-2 text-xs font-medium text-foreground hover:bg-primary/10 hover:text-primary"
                  >
                    Supervision Visit
                  </Link>
                  <Link
                    href={`/mentor/attendance?studentId=${encodeURIComponent(detail.studentId)}`}
                    onClick={() => setShowQuickActions(false)}
                    className="block px-3.5 py-2 text-xs font-medium text-foreground hover:bg-primary/10 hover:text-primary"
                  >
                    Attendance
                  </Link>
                  <Link
                    href={`/mentor/messages?studentId=${encodeURIComponent(detail.studentId)}`}
                    onClick={() => setShowQuickActions(false)}
                    className="block px-3.5 py-2 text-xs font-medium text-foreground hover:bg-primary/10 hover:text-primary"
                  >
                    Message Student
                  </Link>
                  {detail.supervisorId && (
                    <Link
                      href={`/mentor/messages?studentId=${encodeURIComponent(detail.studentId)}&supervisorId=${encodeURIComponent(detail.supervisorId)}`}
                      onClick={() => setShowQuickActions(false)}
                      className="block px-3.5 py-2 text-xs font-medium text-foreground hover:bg-primary/10 hover:text-primary"
                    >
                      Message Supervisor
                    </Link>
                  )}
                  <div className="my-1 border-t border-border" />
                  <Link
                    href="/mentor/students"
                    onClick={() => setShowQuickActions(false)}
                    className="block px-3.5 py-2 text-xs font-medium text-muted-foreground hover:bg-primary/10 hover:text-primary"
                  >
                    Back to Students
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>

        {error && (
          <Card className="border-destructive/40">
            <CardContent className="flex items-center justify-between p-4 text-sm text-destructive">
              <span>{error}</span>
              <Button variant="outline" size="sm" onClick={() => void refresh()}>
                Retry
              </Button>
            </CardContent>
          </Card>
        )}

        {isLoading && !detail && (
          <Card>
            <CardContent className="p-6 text-sm text-muted-foreground">
              Loading student progress...
            </CardContent>
          </Card>
        )}

        {detail && (
          <>
            {detail.flagReason && (
              <div className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-foreground">
                {detail.flagReason}
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-start">
              {/* Left 2/3: Clean Tabbed Monitoring Card */}
              <Card className="lg:col-span-2">
                <CardHeader className="sticky top-[128px] z-10 space-y-3 rounded-t-xl border-b border-border bg-card pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant={activeTab === 'activities' ? 'primary' : 'ghost'}
                        size="sm"
                        onClick={() => handleTabChange('activities')}
                      >
                        Activities ({detail.activities.length})
                      </Button>
                      <Button
                        variant={activeTab === 'reports' ? 'primary' : 'ghost'}
                        size="sm"
                        onClick={() => handleTabChange('reports')}
                      >
                        Weekly Reports ({detail.progressReports.length})
                      </Button>
                      <Button
                        variant={activeTab === 'updates' ? 'primary' : 'ghost'}
                        size="sm"
                        onClick={() => handleTabChange('updates')}
                      >
                        Supervisor Updates ({detail.supervisorUpdates.length})
                      </Button>
                    </div>

                    <div className="flex items-center gap-2">
                      {activeTab === 'reports' && (
                        <Link
                          href={`/mentor/reports?studentId=${encodeURIComponent(detail.studentId)}`}
                          className="text-xs font-semibold text-primary hover:underline"
                        >
                          Review in Reports &rarr;
                        </Link>
                      )}
                      {rawTabCount > 0 && (
                        <Button
                          variant={
                            showTimelineFilters ||
                            periodFilter !== 'ALL' ||
                            Boolean(selectedDate)
                              ? 'secondary'
                              : 'outline'
                          }
                          size="sm"
                          onClick={() => setShowTimelineFilters((prev) => !prev)}
                        >
                          Filter
                          {selectedDate || periodFilter !== 'ALL' ? ' (1)' : ''}
                        </Button>
                      )}
                    </div>
                  </div>

                  {rawTabCount > 0 && showTimelineFilters && (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
                      <select
                        aria-label="Filter by period"
                        value={selectedDate ? 'ALL' : periodFilter}
                        onChange={(e) => {
                          setSelectedDate('');
                          setPeriodFilter(e.target.value as 'ALL' | 'WEEK' | 'MONTH');
                          setPage(1);
                        }}
                        className="h-8 rounded-md border border-border bg-background px-2.5 text-xs text-foreground"
                      >
                        <option value="ALL">All Time</option>
                        <option value="WEEK">This Week</option>
                        <option value="MONTH">This Month</option>
                      </select>

                      <div className="flex items-center gap-2">
                        <input
                          type="date"
                          value={selectedDate}
                          onChange={(e) => {
                            setSelectedDate(e.target.value);
                            setPage(1);
                          }}
                          aria-label="Filter by exact date"
                          className="h-8 rounded-md border border-border bg-background px-2.5 text-xs text-foreground focus:border-primary focus:outline-none"
                        />
                        {(selectedDate || periodFilter !== 'ALL') && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedDate('');
                              setPeriodFilter('ALL');
                              setPage(1);
                            }}
                          >
                            Clear
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                </CardHeader>

                <CardContent className="pt-5">
                  <div>
                    {activeTab === 'activities' && (
                      <>
                        {pagedActivities.length === 0 ? (
                          <p className="text-sm text-muted-foreground">
                            {detail.activities.length === 0
                              ? 'No internship activities recorded yet.'
                              : 'No activities match the selected date filter.'}
                          </p>
                        ) : (
                          <div className="divide-y divide-border">
                            {pagedActivities.map((act) => (
                            <div
                              key={act.id}
                              id={`progress-item-${act.id}`}
                              className={`border-l-4 px-2.5 py-3.5 transition-colors ${
                                highlightedItemId === act.id
                                  ? 'border-l-primary bg-primary/5'
                                  : 'border-l-transparent hover:border-l-primary hover:bg-primary/5'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-4">
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-medium text-foreground">
                                    {act.title}
                                  </p>
                                  <p className="mt-1 text-xs text-muted-foreground">
                                    {act.taskType === 'PROJECT' ? 'Project' : 'Task'} &middot;{' '}
                                    {act.category} &middot;{' '}
                                    {new Date(act.completedAt).toLocaleDateString()}
                                  </p>
                                  {act.submissionText && (
                                    <p className="mt-1.5 text-xs text-foreground/80">
                                      {act.submissionText}
                                    </p>
                                  )}
                                  {(act.repositoryUrl || act.liveDemoUrl) && (
                                    <div className="mt-1.5 flex flex-wrap gap-3 text-xs">
                                      {act.repositoryUrl && (
                                        <a
                                          href={act.repositoryUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="font-medium text-primary hover:underline"
                                        >
                                          GitHub Repository &rarr;
                                        </a>
                                      )}
                                      {act.liveDemoUrl && (
                                        <a
                                          href={act.liveDemoUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="font-medium text-primary hover:underline"
                                        >
                                          Live Demo &rarr;
                                        </a>
                                      )}
                                    </div>
                                  )}
                                </div>

                                <div className="flex shrink-0 flex-col items-end gap-2">
                                  <Badge
                                    variant={
                                      SUBMISSION_STATUS_BADGE[act.submissionStatus].variant
                                    }
                                  >
                                    {act.weekday} &middot;{' '}
                                    {SUBMISSION_STATUS_BADGE[act.submissionStatus].label}
                                  </Badge>
                                  {act.updateId && (
                                    <button
                                      type="button"
                                      onClick={() => jumpToItem('updates', act.updateId!)}
                                      className="text-xs font-medium text-primary hover:underline"
                                    >
                                      Supervisor Update &rarr;
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}

                  {activeTab === 'reports' && (
                    <>
                      {pagedReports.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          {detail.progressReports.length === 0
                            ? 'No weekly progress reports submitted yet.'
                            : 'No weekly reports match the selected date filter.'}
                        </p>
                      ) : (
                        <div className="divide-y divide-border">
                          {pagedReports.map((rep) => (
                            <div
                              key={rep.id}
                              className="border-l-4 border-l-transparent px-2.5 py-3.5 transition-colors hover:border-l-primary hover:bg-primary/5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-sm font-semibold text-foreground">
                                  Week {rep.weekNumber}: {rep.title}
                                </p>
                                <Badge
                                  variant={
                                    rep.status === 'APPROVED' ? 'success' : 'warning'
                                  }
                                >
                                  {rep.status}
                                </Badge>
                              </div>
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                {rep.dateFrom} to {rep.dateTo} &middot; Submitted{' '}
                                {new Date(rep.submittedAt).toLocaleDateString()}
                              </p>
                              <p className="mt-2 text-sm text-foreground/90">
                                {rep.summary}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}

                  {activeTab === 'updates' && (
                    <>
                      {pagedUpdates.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          {detail.supervisorUpdates.length === 0
                            ? 'No updates submitted by the Company Supervisor yet.'
                            : 'No supervisor updates match the selected date filter.'}
                        </p>
                      ) : (
                        <div className="divide-y divide-border">
                          {pagedUpdates.map((upd) => (
                            <div
                              key={upd.id}
                              id={`progress-item-${upd.id}`}
                              className={`border-l-4 px-2.5 py-3.5 transition-colors ${
                                highlightedItemId === upd.id
                                  ? 'border-l-primary bg-primary/5'
                                  : 'border-l-transparent hover:border-l-primary hover:bg-primary/5'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-4">
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-medium text-foreground">
                                    {upd.supervisorName}{' '}
                                    <span className="text-xs font-normal text-muted-foreground">
                                      &middot; {new Date(upd.submittedAt).toLocaleDateString()}
                                    </span>
                                  </p>
                                  <p className="mt-1 text-sm text-muted-foreground">
                                    {upd.summary}
                                  </p>
                                </div>

                                <div className="flex shrink-0 flex-col items-end gap-2">
                                  <Badge
                                    variant={
                                      upd.rating === 'NEEDS_ATTENTION'
                                        ? 'destructive'
                                        : 'success'
                                    }
                                  >
                                    {upd.rating}
                                  </Badge>
                                  {upd.taskId && (
                                    <button
                                      type="button"
                                      onClick={() => jumpToItem('activities', upd.taskId!)}
                                      className="text-xs font-medium text-primary hover:underline"
                                    >
                                      View Activity &rarr;
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}

                  </div>

                  {activeItemsCount > PAGE_SIZE && (
                    <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                      <span>
                        Showing {startIndex + 1}&ndash;
                        {Math.min(startIndex + PAGE_SIZE, activeItemsCount)} of{' '}
                        {activeItemsCount}
                      </span>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={currentPage <= 1}
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                        >
                          Previous
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={currentPage >= totalPages}
                          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Right 1/3: Single Tabbed Action Card (Feedback / Request Info) */}
              <Card className="lg:sticky lg:top-[128px]">
                <CardHeader className="border-b border-border pb-3">
                  <div className="flex gap-2">
                    <Button
                      variant={actionTab === 'feedback' ? 'primary' : 'ghost'}
                      size="sm"
                      className="flex-1"
                      onClick={() => setActionTab('feedback')}
                    >
                      Feedback
                    </Button>
                    <Button
                      variant={actionTab === 'request' ? 'secondary' : 'ghost'}
                      size="sm"
                      className="flex-1"
                      onClick={() => setActionTab('request')}
                    >
                      Request Info
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4 pt-5">
                  {actionTab === 'feedback' ? (
                    <>
                      <form
                        onSubmit={(e) => void handleFeedbackSubmit(e)}
                        className="space-y-3"
                      >
                        <select
                          aria-label="Assessment"
                          value={rating}
                          onChange={(e) =>
                            setRating(
                              e.target.value as
                                | 'EXCELLENT'
                                | 'SATISFACTORY'
                                | 'NEEDS_IMPROVEMENT'
                            )
                          }
                          className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground"
                        >
                          <option value="EXCELLENT">Excellent</option>
                          <option value="SATISFACTORY">Satisfactory</option>
                          <option value="NEEDS_IMPROVEMENT">Needs Improvement</option>
                        </select>

                        <textarea
                          rows={3}
                          value={feedbackComment}
                          onChange={(e) => setFeedbackComment(e.target.value)}
                          placeholder="Write progress feedback..."
                          className="w-full rounded-md border border-border bg-background p-2.5 text-sm text-foreground"
                        />

                        {feedbackError && (
                          <p className="text-xs text-destructive">{feedbackError}</p>
                        )}
                        {feedbackSuccess && (
                          <p className="text-xs text-green-700">{feedbackSuccess}</p>
                        )}

                        <Button
                          type="submit"
                          size="sm"
                          className="w-full"
                          isLoading={isSubmittingFeedback}
                        >
                          Submit Feedback
                        </Button>
                      </form>

                      {detail.feedbackHistory.length > 0 && (
                        <div className="space-y-2 border-t border-border pt-3">
                          {detail.feedbackHistory.map((fb) => (
                            <div
                              key={fb.id}
                              className="rounded-md bg-muted/50 p-2.5 text-xs"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-semibold text-foreground">
                                  {fb.rating}
                                </span>
                                <span className="text-muted-foreground">
                                  {new Date(fb.createdAt).toLocaleDateString()}
                                </span>
                              </div>
                              <p className="mt-1 text-foreground/90">{fb.comment}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="space-y-3">
                        <select
                          aria-label="Request From"
                          value={infoTarget}
                          onChange={(e) => {
                            setInfoTarget(
                              e.target.value as 'STUDENT' | 'SUPERVISOR'
                            );
                            setInfoError(null);
                            setInfoSuccess(null);
                          }}
                          className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground"
                        >
                          <option value="STUDENT">Assigned Student</option>
                          <option value="SUPERVISOR">Company Supervisor</option>
                        </select>

                        {infoTarget === 'SUPERVISOR' ? (
                          detail.supervisorId ? (
                            <Link
                              href={`/mentor/messages?studentId=${encodeURIComponent(detail.studentId)}&supervisorId=${encodeURIComponent(detail.supervisorId)}`}
                              className={buttonVariants({
                                variant: 'secondary',
                                size: 'sm',
                                className: 'w-full',
                              })}
                            >
                              Open Chat
                            </Link>
                          ) : (
                            <p className="text-xs text-muted-foreground">
                              No company supervisor is assigned to this placement yet.
                            </p>
                          )
                        ) : (
                          <form
                            onSubmit={(e) => void handleInfoRequestSubmit(e)}
                            className="space-y-3"
                          >
                            <textarea
                              rows={3}
                              value={infoMessage}
                              onChange={(e) => setInfoMessage(e.target.value)}
                              placeholder="Specify information needed..."
                              className="w-full rounded-md border border-border bg-background p-2.5 text-sm text-foreground"
                            />

                            {infoError && (
                              <p className="text-xs text-destructive">{infoError}</p>
                            )}
                            {infoSuccess && (
                              <p className="text-xs text-green-700">{infoSuccess}</p>
                            )}

                            <Button
                              type="submit"
                              variant="secondary"
                              size="sm"
                              className="w-full"
                              isLoading={isSendingRequest}
                            >
                              Send Request
                            </Button>
                          </form>
                        )}
                      </div>

                      {detail.infoRequests.length > 0 && (
                        <div className="space-y-2 border-t border-border pt-3">
                          {detail.infoRequests.map((req) => (
                            <div
                              key={req.id}
                              className="rounded-md bg-muted/50 p-2.5 text-xs"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-semibold text-foreground">
                                  To: {req.target}
                                </span>
                                <Badge variant="outline">{req.status}</Badge>
                              </div>
                              <p className="mt-1 text-foreground/90">{req.message}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </RoleGuard>
  );
}
