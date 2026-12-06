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

export function StudentProgressDetailView({
  studentId,
}: StudentProgressDetailViewProps) {
  const { detail, isLoading, error, refresh, addFeedback, sendInfoRequest } =
    useStudentProgressDetail(studentId);

  const [activeTab, setActiveTab] = useState<'activities' | 'reports' | 'updates'>(
    'activities'
  );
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

  return (
    <RoleGuard allowedRoles={['MENTOR']}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
          <Link
            href="/mentor/students"
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            Back to Students
          </Link>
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

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* Left 2/3: Clean Tabbed Monitoring Card */}
              <Card className="lg:col-span-2">
                <CardHeader className="border-b border-border pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant={activeTab === 'activities' ? 'primary' : 'ghost'}
                        size="sm"
                        onClick={() => setActiveTab('activities')}
                      >
                        Activities ({detail.activities.length})
                      </Button>
                      <Button
                        variant={activeTab === 'reports' ? 'primary' : 'ghost'}
                        size="sm"
                        onClick={() => setActiveTab('reports')}
                      >
                        Weekly Reports ({detail.progressReports.length})
                      </Button>
                      <Button
                        variant={activeTab === 'updates' ? 'primary' : 'ghost'}
                        size="sm"
                        onClick={() => setActiveTab('updates')}
                      >
                        Supervisor Updates ({detail.supervisorUpdates.length})
                      </Button>
                    </div>

                    {activeTab === 'reports' && (
                      <Link
                        href="/mentor/reports"
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        Review in Reports &rarr;
                      </Link>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="pt-5">
                  {activeTab === 'activities' && (
                    <>
                      {detail.activities.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          No internship activities recorded yet.
                        </p>
                      ) : (
                        <div className="divide-y divide-border">
                          {detail.activities.map((act) => (
                            <div key={act.id} className="py-3.5 first:pt-0 last:pb-0">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-sm font-medium text-foreground">
                                  {act.title}
                                </p>
                                <Badge
                                  variant={
                                    act.workContext === 'IN_COMPANY'
                                      ? 'primary'
                                      : 'secondary'
                                  }
                                >
                                  {act.workContext === 'IN_COMPANY'
                                    ? `${act.weekday} · In Company`
                                    : `${act.weekday} · By Own`}
                                </Badge>
                              </div>
                              <p className="mt-1 text-xs text-muted-foreground">
                                {act.category} &middot; {act.hoursSpent} hrs &middot;{' '}
                                {new Date(act.completedAt).toLocaleDateString()}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}

                  {activeTab === 'reports' && (
                    <>
                      {detail.progressReports.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          No weekly progress reports submitted yet.
                        </p>
                      ) : (
                        <div className="divide-y divide-border">
                          {detail.progressReports.map((rep) => (
                            <div key={rep.id} className="py-3.5 first:pt-0 last:pb-0">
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
                      {detail.supervisorUpdates.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          No updates submitted by the Company Supervisor yet.
                        </p>
                      ) : (
                        <div className="divide-y divide-border">
                          {detail.supervisorUpdates.map((upd) => (
                            <div key={upd.id} className="py-3.5 first:pt-0 last:pb-0">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-sm font-medium text-foreground">
                                  {upd.supervisorName}
                                </p>
                                <Badge
                                  variant={
                                    upd.rating === 'NEEDS_ATTENTION'
                                      ? 'destructive'
                                      : 'success'
                                  }
                                >
                                  {upd.rating}
                                </Badge>
                              </div>
                              <p className="mt-1 text-sm text-muted-foreground">
                                {upd.summary}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>

              {/* Right 1/3: Single Tabbed Action Card (Feedback / Request Info) */}
              <Card>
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
                      <form
                        onSubmit={(e) => void handleInfoRequestSubmit(e)}
                        className="space-y-3"
                      >
                        <select
                          aria-label="Request From"
                          value={infoTarget}
                          onChange={(e) =>
                            setInfoTarget(
                              e.target.value as 'STUDENT' | 'SUPERVISOR'
                            )
                          }
                          className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground"
                        >
                          <option value="STUDENT">Assigned Student</option>
                          <option value="SUPERVISOR">Company Supervisor</option>
                        </select>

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
