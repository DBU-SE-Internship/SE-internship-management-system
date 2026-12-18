'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { RoleGuard } from '@/components/auth/role-guard';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import {
  addMentorReportComment,
  fetchMentorReports,
  resolveReportPdfUrl,
  reviewMentorReport,
  saveMentorEvaluation,
  signOrSubmitFinalMentorReport,
} from '../api/mentor.api';
import type { MentorReport, ReportReviewStatus } from '../types/mentor.types';

const STATUS_BADGE: Record<
  ReportReviewStatus,
  { label: string; shortLabel: string; variant: 'warning' | 'destructive' | 'success' | 'primary' }
> = {
  SUBMITTED: { label: 'Pending Review', shortLabel: 'Pending', variant: 'warning' },
  REVISION_REQUESTED: {
    label: 'Revision Requested',
    shortLabel: 'Revision',
    variant: 'destructive',
  },
  APPROVED: { label: 'Approved', shortLabel: 'Approved', variant: 'success' },
  SUBMITTED_TO_DEPARTMENT: {
    label: 'Sent to Dept',
    shortLabel: 'Sent',
    variant: 'primary',
  },
};

const PAGE_SIZE = 6;

export function MentorReportsView() {
  const searchParams = useSearchParams();
  const initialStudentId = searchParams.get('studentId') ?? '';

  const [reports, setReports] = useState<MentorReport[]>([]);
  const [activeTab, setActiveTab] = useState<'WEEKLY' | 'FORMAL'>('WEEKLY');
  const [showFilters, setShowFilters] = useState(false);
  const [evalScoreInput, setEvalScoreInput] = useState('');
  const [evalCommentInput, setEvalCommentInput] = useState('');
  const [isSavingEval, setIsSavingEval] = useState(false);
  const [studentId, setStudentId] = useState(initialStudentId);
  const [statusFilter, setStatusFilter] = useState<'ALL' | ReportReviewStatus>('ALL');
  const [page, setPage] = useState(1);

  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [showPdfPreview, setShowPdfPreview] = useState(true);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [commentInput, setCommentInput] = useState('');
  const [signatureInput, setSignatureInput] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await fetchMentorReports();
      setReports(data);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load reports.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const students = useMemo(() => {
    const map = new Map<string, { id: string; name: string; identifier: string }>();
    for (const r of reports) {
      if (!map.has(r.studentId)) {
        map.set(r.studentId, {
          id: r.studentId,
          name: r.studentName,
          identifier: r.studentIdentifier,
        });
      }
    }
    return Array.from(map.values());
  }, [reports]);

  const tabReports = useMemo(() => {
    return reports.filter((r) => {
      const matchesTab =
        activeTab === 'WEEKLY'
          ? r.category === 'WEEKLY'
          : r.category === 'FINAL';
      const matchesStudent = !studentId || r.studentId === studentId;
      const matchesStatus = statusFilter === 'ALL' || r.status === statusFilter;
      return matchesTab && matchesStudent && matchesStatus;
    });
  }, [activeTab, reports, statusFilter, studentId]);

  const weeklyCount = reports.filter((r) => r.category === 'WEEKLY').length;
  const formalCount = reports.filter((r) => r.category === 'FINAL').length;

  const totalPages = Math.max(1, Math.ceil(tabReports.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const pagedReports = tabReports.slice(startIndex, startIndex + PAGE_SIZE);

  const selectedReport =
    tabReports.find((r) => r.id === selectedReportId) ?? pagedReports[0] ?? null;

  const selectedPdfKey = selectedReport?.attachmentUrl
    ? `${selectedReport.id}:${selectedReport.digitalSignature?.signedAt ?? 'unsigned'}`
    : null;

  useEffect(() => {
    if (selectedReport?.mentorEvaluation) {
      setEvalScoreInput(String(selectedReport.mentorEvaluation.awardedScore));
      setEvalCommentInput(selectedReport.mentorEvaluation.comment ?? '');
    } else {
      setEvalScoreInput('');
      setEvalCommentInput('');
    }
  }, [selectedReport?.id, selectedReport?.mentorEvaluation]);

  const handleUnifiedFinalSubmit = async () => {
    if (!selectedReport) return;
    const score = Number(evalScoreInput);
    if (
      selectedReport.mentorEvaluation?.status !== 'SUBMITTED' &&
      (evalScoreInput.trim() === '' || Number.isNaN(score) || score < 0 || score > 25)
    ) {
      setError('Please enter a valid evaluation score between 0 and 25.');
      return;
    }
    if (!selectedReport.digitalSignature && signatureInput.trim().length < 3) {
      setError('Please type your full name (at least 3 characters) to digitally sign.');
      return;
    }
    setError(null);
    setIsSavingEval(true);
    try {
      if (selectedReport.mentorEvaluation?.status !== 'SUBMITTED') {
        await saveMentorEvaluation(selectedReport.studentId, {
          awardedScore: score,
          comment: evalCommentInput.trim() || undefined,
          action: 'SUBMIT',
        });
      }
      if (!selectedReport.digitalSignature) {
        await signOrSubmitFinalMentorReport(selectedReport.id, {
          action: 'SIGN',
          signatureName: signatureInput.trim(),
        });
      }
      await signOrSubmitFinalMentorReport(selectedReport.id, {
        action: 'SUBMIT_TO_DEPARTMENT',
      });
      const updated = await fetchMentorReports();
      setReports(updated);
    } finally {
      setIsSavingEval(false);
    }
  };

  useEffect(() => {
    if (!selectedReport?.attachmentUrl || !showPdfPreview) {
      setPdfBlobUrl(null);
      return;
    }

    let active = true;
    let objectUrl: string | null = null;
    setPdfLoading(true);

    fetch(resolveReportPdfUrl(selectedReport.id), { credentials: 'include' })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load PDF preview.');
        return res.blob();
      })
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setPdfBlobUrl(objectUrl);
      })
      .catch(() => {
        if (active) setPdfBlobUrl(null);
      })
      .finally(() => {
        if (active) setPdfLoading(false);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [selectedPdfKey, selectedReport?.attachmentUrl, selectedReport?.id, showPdfPreview]);

  function replaceReport(updated: MentorReport) {
    setReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  }

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedReport) return;
    setActionError(null);
    setIsSubmitting(true);
    try {
      const updated = await addMentorReportComment(
        selectedReport.id,
        commentInput.trim()
      );
      replaceReport(updated);
      setCommentInput('');
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Failed to post comment.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleReview(action: 'APPROVE' | 'REQUEST_REVISION' | 'REOPEN') {
    if (!selectedReport) return;
    setActionError(null);
    setIsSubmitting(true);
    try {
      const updated = await reviewMentorReport(selectedReport.id, {
        action,
        comment: commentInput.trim() || undefined,
      });
      replaceReport(updated);
      if (commentInput.trim()) setCommentInput('');
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Review action failed.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleFinalAction(action: 'SIGN' | 'SUBMIT_TO_DEPARTMENT') {
    if (!selectedReport) return;
    setActionError(null);
    setIsSubmitting(true);
    try {
      const updated = await signOrSubmitFinalMentorReport(selectedReport.id, {
        action,
        signatureName: action === 'SIGN' ? signatureInput.trim() : undefined,
      });
      replaceReport(updated);
      if (action === 'SIGN') setSignatureInput('');
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Final report action failed.');
    } finally {
      setIsSubmitting(false);
    }
  }

  const activeFiltersCount =
    (studentId ? 1 : 0) + (statusFilter !== 'ALL' ? 1 : 0);

  return (
    <RoleGuard allowedRoles={['MENTOR']}>
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Reports
          </h1>
          <div className="flex items-center gap-2">
            <Button
              variant={showFilters || activeFiltersCount > 0 ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => setShowFilters((prev) => !prev)}
            >
              Filter{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ''}
            </Button>
            <Link
              href="/mentor"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Dashboard
            </Link>
          </div>
        </div>

        {showFilters && (
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-3.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  aria-label="Filter by student"
                  value={studentId}
                  onChange={(e) => {
                    setStudentId(e.target.value);
                    setPage(1);
                  }}
                  className="h-8 rounded-md border border-border bg-background px-2.5 text-xs text-foreground"
                >
                  <option value="">All Students</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.identifier})
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value as 'ALL' | ReportReviewStatus);
                    setPage(1);
                  }}
                  className="h-8 rounded-md border border-border bg-background px-2.5 text-xs text-foreground"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="SUBMITTED">Pending Review</option>
                  <option value="REVISION_REQUESTED">Revision Requested</option>
                  <option value="APPROVED">Approved</option>
                  <option value="SUBMITTED_TO_DEPARTMENT">Sent to Dept</option>
                </select>
              </div>

              {activeFiltersCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setStudentId('');
                    setStatusFilter('ALL');
                    setPage(1);
                  }}
                >
                  Clear
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {error && (
          <Card className="border-destructive/40">
            <CardContent className="flex items-center justify-between p-4 text-sm text-destructive">
              <span>{error}</span>
              <Button variant="outline" size="sm" onClick={() => void loadReports()}>
                Retry
              </Button>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          {/* Left: Reports List */}
          <Card className="lg:col-span-5">
            <CardHeader className="border-b border-border pb-3">
              <div className="flex gap-2">
                <Button
                  variant={activeTab === 'WEEKLY' ? 'primary' : 'ghost'}
                  size="sm"
                  onClick={() => {
                    setActiveTab('WEEKLY');
                    setPage(1);
                    setSelectedReportId(null);
                  }}
                >
                  Weekly Reports ({weeklyCount})
                </Button>
                <Button
                  variant={activeTab === 'FORMAL' ? 'primary' : 'ghost'}
                  size="sm"
                  onClick={() => {
                    setActiveTab('FORMAL');
                    setPage(1);
                    setSelectedReportId(null);
                  }}
                >
                  Final Reports ({formalCount})
                </Button>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {isLoading ? (
                <p className="p-6 text-sm text-muted-foreground">Loading reports...</p>
              ) : pagedReports.length === 0 ? (
                <p className="p-8 text-center text-sm text-muted-foreground">
                  No reports match your filter.
                </p>
              ) : (
                <>
                  <div className="divide-y divide-border">
                    {pagedReports.map((rep) => {
                      const isSelected = selectedReport?.id === rep.id;
                      return (
                        <button
                          key={rep.id}
                          type="button"
                          onClick={() => {
                            setSelectedReportId(rep.id);
                            setActionError(null);
                          }}
                          className={`block w-full border-l-4 px-4 py-3.5 text-left transition-colors ${
                            isSelected
                              ? 'border-l-primary bg-primary/8'
                              : 'border-l-transparent hover:border-l-primary hover:bg-primary/5'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-foreground">
                                {rep.title}
                              </p>
                              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                {rep.studentName} &middot; {rep.companyName}
                              </p>
                            </div>
                            <Badge
                              variant={STATUS_BADGE[rep.status].variant}
                              className="shrink-0 whitespace-nowrap"
                            >
                              {STATUS_BADGE[rep.status].shortLabel}
                            </Badge>
                          </div>
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            {rep.category === 'WEEKLY' && rep.dateFrom && rep.dateTo
                              ? `${rep.dateFrom} to ${rep.dateTo}`
                              : rep.category}{' '}
                            &middot; Submitted{' '}
                            {new Date(rep.submittedAt).toLocaleDateString()}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {tabReports.length > PAGE_SIZE && (
                    <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
                      <span>
                        Showing {startIndex + 1}&ndash;
                        {Math.min(startIndex + PAGE_SIZE, tabReports.length)} of{' '}
                        {tabReports.length}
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
                </>
              )}
            </CardContent>
          </Card>

          {/* Right: Selected Report Review Panel */}
          <Card className="lg:sticky lg:top-[76px] lg:col-span-7">
            <CardContent className="p-5">
              {!selectedReport ? (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  Select a report on the left to review it.
                </p>
              ) : (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-bold text-foreground">
                          {selectedReport.title}
                        </h2>
                        <Badge
                          variant={STATUS_BADGE[selectedReport.status].variant}
                          className="whitespace-nowrap"
                        >
                          {STATUS_BADGE[selectedReport.status].label}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {selectedReport.studentName} ({selectedReport.studentIdentifier})
                        &middot; {selectedReport.companyName}
                      </p>
                    </div>
                    <Link
                      href={`/mentor/students/${selectedReport.studentId}`}
                      className={buttonVariants({ variant: 'outline', size: 'sm' })}
                    >
                      View Student
                    </Link>
                  </div>

                  {/* Report Content / PDF */}
                  <div className="space-y-2.5 text-sm">
                    <div className="rounded-lg bg-muted/30 p-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        Abstract / Summary
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-foreground/90">
                        {selectedReport.abstract}
                      </p>
                    </div>

                    {selectedReport.activitiesSummary && (
                      <div className="rounded-lg bg-muted/30 p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          Completed Activities
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-foreground/90">
                          {selectedReport.activitiesSummary}
                        </p>
                      </div>
                    )}

                    {selectedReport.challenges && (
                      <div className="rounded-lg bg-muted/30 p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          Challenges
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-foreground/90">
                          {selectedReport.challenges}
                        </p>
                      </div>
                    )}

                    {selectedReport.attachmentUrl && (
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-3.5 py-2.5 text-xs">
                          <span className="font-medium text-foreground">
                            {selectedReport.attachmentName ?? 'Report Document.pdf'}
                          </span>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => setShowPdfPreview((prev) => !prev)}
                              className="font-semibold text-primary hover:underline"
                            >
                              {showPdfPreview ? 'Hide Preview' : 'Preview PDF'}
                            </button>
                            {pdfBlobUrl && (
                              <a
                                href={pdfBlobUrl}
                                download={
                                  selectedReport.attachmentName ??
                                  `${selectedReport.id}.pdf`
                                }
                                className="font-medium text-muted-foreground hover:text-foreground hover:underline"
                              >
                                Download
                              </a>
                            )}
                          </div>
                        </div>

                        {showPdfPreview && (
                          <div className="overflow-hidden rounded-lg border border-border bg-muted/20">
                            {pdfLoading ? (
                              <p className="p-6 text-center text-xs text-muted-foreground">
                                Loading PDF preview...
                              </p>
                            ) : pdfBlobUrl ? (
                              <iframe
                                src={pdfBlobUrl}
                                title={selectedReport.title}
                                className="h-[340px] w-full bg-white"
                              />
                            ) : (
                              <p className="p-6 text-center text-xs text-muted-foreground">
                                Unable to load inline PDF preview.
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Digital Signature Stamp */}
                  {selectedReport.digitalSignature && (
                    <div className="rounded-lg border border-green-500/30 bg-green-500/5 p-3 text-xs">
                      <p className="font-semibold text-green-700">
                        Digitally Signed by{' '}
                        {selectedReport.digitalSignature.signedByName} (
                        {selectedReport.digitalSignature.signedByIdentifier})
                      </p>
                      <p className="mt-0.5 text-muted-foreground">
                        Signed on{' '}
                        {new Date(
                          selectedReport.digitalSignature.signedAt
                        ).toLocaleString()}
                        {selectedReport.submittedToDepartmentAt &&
                          ` · Sent to Department on ${new Date(selectedReport.submittedToDepartmentAt).toLocaleString()}`}
                      </p>
                    </div>
                  )}

                  {actionError && (
                    <p className="text-xs text-destructive">{actionError}</p>
                  )}

                  {/* Review & Comment Controls */}
                  {selectedReport.status !== 'SUBMITTED_TO_DEPARTMENT' && (
                    <form
                      onSubmit={(e) => void handleAddComment(e)}
                      className="space-y-3 border-t border-border pt-4"
                    >
                      <textarea
                        rows={2}
                        value={commentInput}
                        onChange={(e) => setCommentInput(e.target.value)}
                        placeholder="Add review comments or revision instructions..."
                        className="w-full rounded-md border border-border bg-background p-2.5 text-sm text-foreground"
                      />

                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="submit"
                          variant="outline"
                          size="sm"
                          isLoading={isSubmitting}
                          disabled={commentInput.trim().length < 3}
                        >
                          Post Comment
                        </Button>

                        {selectedReport.category !== 'FINAL' &&
                          selectedReport.status !== 'APPROVED' && (
                            <Button
                              type="button"
                              variant="primary"
                              size="sm"
                              isLoading={isSubmitting}
                              onClick={() => void handleReview('APPROVE')}
                            >
                              Approve
                            </Button>
                          )}

                        {selectedReport.status !== 'APPROVED' && (
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            isLoading={isSubmitting}
                            onClick={() => void handleReview('REQUEST_REVISION')}
                          >
                            Request Revisions
                          </Button>
                        )}

                        {selectedReport.category !== 'FINAL' &&
                          selectedReport.status === 'APPROVED' && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              isLoading={isSubmitting}
                              onClick={() => void handleReview('REOPEN')}
                            >
                              Reopen Review
                            </Button>
                          )}
                      </div>
                    </form>
                  )}

                  {/* Unified Mentor Final Evaluation (0-25), Sign-Off & Department Submission */}
                  {selectedReport.category === 'FINAL' && (
                    <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase text-foreground">
                          Final Evaluation (0–25) &amp; Department Submission
                        </p>
                        {selectedReport.status === 'SUBMITTED_TO_DEPARTMENT' ? (
                          <Badge variant="primary">Submitted to Dept</Badge>
                        ) : selectedReport.mentorEvaluation?.status === 'DRAFT' ? (
                          <Badge variant="warning">Draft Saved</Badge>
                        ) : (
                          <Badge variant="outline">Pending Sign-Off</Badge>
                        )}
                      </div>

                      {selectedReport.status === 'SUBMITTED_TO_DEPARTMENT' ? (
                        <div className="space-y-1 text-xs text-muted-foreground">
                          {selectedReport.mentorEvaluation && (
                            <p className="font-semibold text-foreground">
                              Score: {selectedReport.mentorEvaluation.awardedScore} / 25
                            </p>
                          )}
                          {selectedReport.mentorEvaluation?.comment && (
                            <p>{selectedReport.mentorEvaluation.comment}</p>
                          )}
                          {selectedReport.digitalSignature && (
                            <p>
                              Signed by {selectedReport.digitalSignature.signedByName} (
                              {selectedReport.digitalSignature.signedByIdentifier})
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <input
                              type="number"
                              min={0}
                              max={25}
                              step={0.5}
                              disabled={selectedReport.mentorEvaluation?.status === 'SUBMITTED'}
                              value={evalScoreInput}
                              onChange={(e) => setEvalScoreInput(e.target.value)}
                              placeholder="Score (0 - 25)"
                              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground sm:w-36"
                            />
                            <input
                              type="text"
                              disabled={selectedReport.mentorEvaluation?.status === 'SUBMITTED'}
                              value={evalCommentInput}
                              onChange={(e) => setEvalCommentInput(e.target.value)}
                              placeholder="Optional evaluation remark for Department Head..."
                              className="h-9 flex-1 rounded-md border border-border bg-background px-3 text-sm text-foreground"
                            />
                          </div>

                          {!selectedReport.digitalSignature && (
                            <input
                              type="text"
                              value={signatureInput}
                              onChange={(e) => setSignatureInput(e.target.value)}
                              placeholder="Type your full name to digitally sign..."
                              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground"
                            />
                          )}

                          <div className="flex flex-wrap gap-2">
                            {selectedReport.mentorEvaluation?.status !== 'SUBMITTED' && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                isLoading={isSavingEval}
                                onClick={async () => {
                                  const score = Number(evalScoreInput);
                                  if (Number.isNaN(score) || score < 0 || score > 25) return;
                                  setIsSavingEval(true);
                                  try {
                                    await saveMentorEvaluation(selectedReport.studentId, {
                                      awardedScore: score,
                                      comment: evalCommentInput.trim() || undefined,
                                      action: 'SAVE_DRAFT',
                                    });
                                    setReports(await fetchMentorReports());
                                  } finally {
                                    setIsSavingEval(false);
                                  }
                                }}
                              >
                                Save Draft
                              </Button>
                            )}
                            <Button
                              type="button"
                              variant="primary"
                              size="sm"
                              isLoading={isSavingEval}
                              onClick={() => void handleUnifiedFinalSubmit()}
                            >
                              Approve, Sign &amp; Submit to Department
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Review & Comment History */}
                  {selectedReport.comments.length > 0 && (
                    <div className="space-y-2 border-t border-border pt-4">
                      <p className="text-xs font-semibold uppercase text-muted-foreground">
                        Review History ({selectedReport.comments.length})
                      </p>
                      <div className="space-y-2">
                        {selectedReport.comments.map((c) => (
                          <div
                            key={c.id}
                            className="rounded-lg bg-muted/40 px-3 py-2 text-xs"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-foreground">
                                {c.authorName} &middot; {c.action}
                              </span>
                              <span className="text-muted-foreground">
                                {new Date(c.createdAt).toLocaleString()}
                              </span>
                            </div>
                            <p className="mt-1 text-foreground/90">{c.comment}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </RoleGuard>
  );
}
