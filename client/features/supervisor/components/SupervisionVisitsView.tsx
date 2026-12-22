'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { RoleGuard } from '@/components/auth/role-guard';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { getSupervisorErrorMessage } from '../api/supervisor.api';
import {
  SUPERVISOR_INPUT_LIMITS,
  validateTextLength,
} from '../constants/supervisor-input-limits';
import { useSupervisorVisits } from '../hooks/useSupervisorVisits';
import type {
  RespondToVisitPayload,
  SupervisionVisitStatus,
  SupervisorVisitItem,
} from '../types/supervisor.types';

const STATUS_BADGE: Record<
  SupervisionVisitStatus,
  { label: string; variant: 'warning' | 'success' | 'outline' | 'destructive' }
> = {
  SCHEDULED: { label: 'Pending Confirmation', variant: 'warning' },
  CONFIRMED: { label: 'Confirmed', variant: 'success' },
  RESCHEDULE_REQUESTED: { label: 'Reschedule Requested', variant: 'warning' },
  COMPLETED: { label: 'Completed', variant: 'outline' },
  CANCELLED: { label: 'Cancelled', variant: 'destructive' },
};

const FILTER_OPTIONS: ReadonlyArray<{
  id: 'ALL' | SupervisionVisitStatus;
  label: string;
}> = [
  { id: 'ALL', label: 'All' },
  { id: 'SCHEDULED', label: 'Pending' },
  { id: 'CONFIRMED', label: 'Confirmed' },
  { id: 'RESCHEDULE_REQUESTED', label: 'Reschedule' },
  { id: 'COMPLETED', label: 'Completed' },
  { id: 'CANCELLED', label: 'Cancelled' },
];

const VISITS_PAGE_SIZE = 5;

function formatCountdown(scheduledAt: string): string {
  const diffMs = new Date(scheduledAt).getTime() - Date.now();
  if (Number.isNaN(diffMs) || diffMs <= 0) return 'Due';
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${days}d ${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
}

function toDatetimeLocalValue(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function SupervisionVisitsView() {
  const {
    visits,
    statusFilter,
    isLoading,
    error,
    setStatusFilter,
    refreshVisits,
    submitVisitResponse,
  } = useSupervisorVisits();

  const [studentFilterId, setStudentFilterId] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);
  const [, setTick] = useState(0);

  const [confirmVisitId, setConfirmVisitId] = useState<string | null>(null);
  const [confirmNote, setConfirmNote] = useState('');
  const [confirmNoteError, setConfirmNoteError] = useState<string | null>(null);
  const [rescheduleVisitId, setRescheduleVisitId] = useState<string | null>(
    null
  );
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleNote, setRescheduleNote] = useState('');
  const [rescheduleFieldErrors, setRescheduleFieldErrors] = useState<{
    date?: string;
    note?: string;
  }>({});
  const [viewingReportVisit, setViewingReportVisit] =
    useState<SupervisorVisitItem | null>(null);

  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [busyVisitId, setBusyVisitId] = useState<string | null>(null);

  useEffect(() => {
    if (visits.length === 0) return;
    const timer = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, [visits.length]);

  const studentOptions = useMemo(() => {
    const byId = new Map<
      string,
      { studentId: string; studentName: string; studentIdentifier: string }
    >();
    for (const visit of visits) {
      if (!byId.has(visit.studentId)) {
        byId.set(visit.studentId, {
          studentId: visit.studentId,
          studentName: visit.studentName,
          studentIdentifier: visit.studentIdentifier,
        });
      }
    }
    return Array.from(byId.values());
  }, [visits]);

  const filteredVisits = useMemo(
    () =>
      visits.filter((v) => {
        const matchesStudent =
          !studentFilterId || v.studentId === studentFilterId;
        return matchesStudent;
      }),
    [visits, studentFilterId]
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredVisits.length / VISITS_PAGE_SIZE)
  );
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * VISITS_PAGE_SIZE;
  const pagedVisits = filteredVisits.slice(
    startIndex,
    startIndex + VISITS_PAGE_SIZE
  );

  const activeStatusValue: 'ALL' | SupervisionVisitStatus = statusFilter
    ? statusFilter
    : 'ALL';
  const activeFiltersCount =
    (statusFilter !== '' ? 1 : 0) + (studentFilterId ? 1 : 0);

  const submitDecision = async (
    visitId: string,
    payload: RespondToVisitPayload
  ) => {
    setActionError(null);
    setActionSuccess(null);
    setBusyVisitId(visitId);
    try {
      const updated = await submitVisitResponse(visitId, payload);
      setConfirmVisitId(null);
      setConfirmNote('');
      setRescheduleVisitId(null);
      setRescheduleNote('');
      setActionSuccess(
        updated.status === 'CONFIRMED'
          ? `Confirmed visit for ${updated.studentName}.`
          : `Sent reschedule proposal for ${updated.studentName}.`
      );
    } catch (err: unknown) {
      setActionError(
        getSupervisorErrorMessage(
          err,
          'Could not submit your response to this visit.'
        )
      );
    } finally {
      setBusyVisitId(null);
    }
  };

  const handleConfirmSubmit = async (e: FormEvent, visitId: string) => {
    e.preventDefault();
    const noteErr = validateTextLength(confirmNote, {
      label: 'Confirmation note',
      max: SUPERVISOR_INPUT_LIMITS.visitNoteMax,
    });
    if (noteErr) {
      setConfirmNoteError(noteErr);
      return;
    }
    setConfirmNoteError(null);
    await submitDecision(visitId, {
      decision: 'CONFIRMED',
      ...(confirmNote.trim() ? { supervisorNote: confirmNote.trim() } : {}),
    });
  };

  const handleRescheduleSubmit = async (e: FormEvent, visitId: string) => {
    e.preventDefault();
    setActionError(null);
    const nextErrors: { date?: string; note?: string } = {};

    if (!rescheduleDate) {
      nextErrors.date = 'Select a proposed reschedule date and time.';
    } else {
      const parsed = new Date(rescheduleDate);
      if (!Number.isFinite(parsed.getTime()) || parsed.getTime() <= Date.now()) {
        nextErrors.date =
          'Proposed reschedule date and time must be in the future.';
      }
    }

    const noteErr = validateTextLength(rescheduleNote, {
      label: 'Reschedule note',
      max: SUPERVISOR_INPUT_LIMITS.visitNoteMax,
    });
    if (noteErr) {
      nextErrors.note = noteErr;
    }

    if (nextErrors.date || nextErrors.note) {
      setRescheduleFieldErrors(nextErrors);
      return;
    }

    setRescheduleFieldErrors({});
    const parsed = new Date(rescheduleDate);
    await submitDecision(visitId, {
      decision: 'RESCHEDULE_REQUESTED',
      proposedRescheduleAt: parsed.toISOString(),
      ...(rescheduleNote.trim()
        ? { supervisorNote: rescheduleNote.trim() }
        : {}),
    });
  };

  return (
    <RoleGuard allowedRoles={['SUPERVISOR']}>
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Supervision Visits
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={
                showFilters || activeFiltersCount > 0 ? 'secondary' : 'outline'
              }
              size="sm"
              onClick={() => setShowFilters((prev) => !prev)}
            >
              Filter{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ''}
            </Button>
            <Link
              href="/supervisor/messages"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Advisor Messages
            </Link>
            <Link
              href="/supervisor"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Dashboard
            </Link>
          </div>
        </div>

        {(showFilters || studentFilterId) && (
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-3.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  aria-label="Filter by status"
                  value={activeStatusValue}
                  onChange={(e) => {
                    const next = e.target.value as
                      | 'ALL'
                      | SupervisionVisitStatus;
                    setStatusFilter(next === 'ALL' ? '' : next);
                    setPage(1);
                  }}
                  className="h-8 rounded-md border border-border bg-background px-2.5 text-xs text-foreground"
                >
                  {FILTER_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by student"
                  value={studentFilterId ?? ''}
                  onChange={(e) => {
                    setStudentFilterId(e.target.value || null);
                    setPage(1);
                  }}
                  className="h-8 rounded-md border border-border bg-background px-2.5 text-xs text-foreground"
                >
                  <option value="">All Students</option>
                  {studentOptions.map((s) => (
                    <option key={s.studentId} value={s.studentId}>
                      {s.studentName} ({s.studentIdentifier})
                    </option>
                  ))}
                </select>
              </div>

              {activeFiltersCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setStatusFilter('');
                    setStudentFilterId(null);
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
              <Button
                variant="outline"
                size="sm"
                onClick={() => void refreshVisits()}
              >
                Retry
              </Button>
            </CardContent>
          </Card>
        )}

        {actionError && (
          <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
            {actionError}
          </div>
        )}

        {actionSuccess && (
          <div className="rounded-lg border border-green-300 bg-green-50 px-4 py-2.5 text-sm text-green-800">
            {actionSuccess}
          </div>
        )}

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <p className="p-6 text-sm text-muted-foreground">
                Loading supervision visits...
              </p>
            ) : filteredVisits.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">
                No supervision visits.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {pagedVisits.map((visit) => {
                  const isActive =
                    visit.status === 'SCHEDULED' ||
                    visit.status === 'CONFIRMED' ||
                    visit.status === 'RESCHEDULE_REQUESTED';

                  return (
                    <div
                      key={visit.id}
                      className="space-y-3 border-l-4 border-l-transparent p-4 transition-colors hover:border-l-primary hover:bg-primary/5 sm:px-5"
                    >
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-foreground">
                              {visit.studentName}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {visit.studentIdentifier}
                            </span>
                            <Badge variant={STATUS_BADGE[visit.status].variant}>
                              {STATUS_BADGE[visit.status].label}
                            </Badge>
                            {isActive && (
                              <span className="rounded bg-primary/10 px-2 py-0.5 font-mono text-xs font-semibold text-primary">
                                {formatCountdown(visit.scheduledAt)}
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-muted-foreground">
                            {visit.companyName} &middot; Advisor:{' '}
                            {visit.advisorName} ({visit.advisorEmail})
                          </p>

                          <p className="text-xs text-foreground/85">
                            {new Date(visit.scheduledAt).toLocaleString()}{' '}
                            &middot; {visit.location} &middot; {visit.purpose}
                          </p>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          {visit.canRespond && (
                            <>
                              <Button
                                size="sm"
                                variant="primary"
                                disabled={busyVisitId === visit.id}
                                onClick={() => {
                                  setConfirmVisitId(
                                    confirmVisitId === visit.id
                                      ? null
                                      : visit.id
                                  );
                                  setRescheduleVisitId(null);
                                  setActionError(null);
                                  setActionSuccess(null);
                                }}
                              >
                                Confirm Visit
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busyVisitId === visit.id}
                                onClick={() => {
                                  setRescheduleVisitId(
                                    rescheduleVisitId === visit.id
                                      ? null
                                      : visit.id
                                  );
                                  setConfirmVisitId(null);
                                  setRescheduleDate(
                                    toDatetimeLocalValue(
                                      visit.proposedRescheduleAt ??
                                        visit.scheduledAt
                                    )
                                  );
                                  setRescheduleNote(visit.supervisorNote ?? '');
                                  setConfirmNoteError(null);
                                  setRescheduleFieldErrors({});
                                  setActionError(null);
                                  setActionSuccess(null);
                                }}
                              >
                                Request Reschedule
                              </Button>
                            </>
                          )}
                          {visit.status === 'COMPLETED' &&
                            (visit.observations || visit.recommendations) && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setViewingReportVisit(visit)}
                              >
                                View Observations
                              </Button>
                            )}
                          <Link
                            href={`/supervisor/messages?mentorId=${encodeURIComponent(visit.advisorId)}`}
                            className={buttonVariants({
                              variant: 'outline',
                              size: 'sm',
                            })}
                          >
                            Chat
                          </Link>
                        </div>
                      </div>

                      {(visit.supervisorNote || visit.proposedRescheduleAt) && (
                        <div className="rounded-md bg-muted/50 px-3 py-2 text-xs text-foreground/90">
                          <span className="font-semibold">Supervisor: </span>
                          {visit.supervisorNote ?? 'Response recorded'}
                          {visit.proposedRescheduleAt && (
                            <span className="ml-2 text-muted-foreground">
                              (Proposed:{' '}
                              {new Date(
                                visit.proposedRescheduleAt
                              ).toLocaleString()}
                              )
                            </span>
                          )}
                        </div>
                      )}

                      {confirmVisitId === visit.id && (
                        <form
                          onSubmit={(e) => void handleConfirmSubmit(e, visit.id)}
                          className="grid grid-cols-1 gap-2.5 rounded-lg border border-border bg-muted/20 p-3 sm:grid-cols-3"
                        >
                          <div className="space-y-1 sm:col-span-2">
                            <input
                              type="text"
                              value={confirmNote}
                              onChange={(e) => {
                                const next = e.target.value;
                                setConfirmNote(next);
                                setConfirmNoteError(
                                  validateTextLength(next, {
                                    label: 'Confirmation note',
                                    max: SUPERVISOR_INPUT_LIMITS.visitNoteMax,
                                  })
                                );
                              }}
                              placeholder="Optional arrival / gate note..."
                              maxLength={SUPERVISOR_INPUT_LIMITS.visitNoteMax}
                              aria-invalid={Boolean(confirmNoteError)}
                              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
                            />
                            {confirmNoteError && (
                              <p className="text-xs text-destructive">
                                {confirmNoteError}
                              </p>
                            )}
                          </div>
                          <div className="flex items-start justify-end gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setConfirmVisitId(null)}
                            >
                              Close
                            </Button>
                            <Button
                              type="submit"
                              size="sm"
                              isLoading={busyVisitId === visit.id}
                            >
                              Confirm
                            </Button>
                          </div>
                        </form>
                      )}

                      {rescheduleVisitId === visit.id && (
                        <form
                          onSubmit={(e) =>
                            void handleRescheduleSubmit(e, visit.id)
                          }
                          className="grid grid-cols-1 gap-2.5 rounded-lg border border-border bg-muted/20 p-3 sm:grid-cols-3"
                        >
                          <div className="space-y-1">
                            <input
                              type="datetime-local"
                              min={toDatetimeLocalValue(
                                new Date().toISOString()
                              )}
                              value={rescheduleDate}
                              onChange={(e) => {
                                setRescheduleDate(e.target.value);
                                setRescheduleFieldErrors((prev) => ({
                                  ...prev,
                                  date: undefined,
                                }));
                              }}
                              aria-invalid={Boolean(rescheduleFieldErrors.date)}
                              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
                            />
                            {rescheduleFieldErrors.date && (
                              <p className="text-xs text-destructive">
                                {rescheduleFieldErrors.date}
                              </p>
                            )}
                          </div>
                          <div className="space-y-1">
                            <input
                              type="text"
                              value={rescheduleNote}
                              onChange={(e) => {
                                const next = e.target.value;
                                setRescheduleNote(next);
                                setRescheduleFieldErrors((prev) => ({
                                  ...prev,
                                  note:
                                    validateTextLength(next, {
                                      label: 'Reschedule note',
                                      max: SUPERVISOR_INPUT_LIMITS.visitNoteMax,
                                    }) ?? undefined,
                                }));
                              }}
                              placeholder="Reason or preferred window..."
                              maxLength={SUPERVISOR_INPUT_LIMITS.visitNoteMax}
                              aria-invalid={Boolean(rescheduleFieldErrors.note)}
                              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
                            />
                            {rescheduleFieldErrors.note && (
                              <p className="text-xs text-destructive">
                                {rescheduleFieldErrors.note}
                              </p>
                            )}
                          </div>
                          <div className="flex items-start justify-end gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setRescheduleVisitId(null)}
                            >
                              Close
                            </Button>
                            <Button
                              type="submit"
                              size="sm"
                              isLoading={busyVisitId === visit.id}
                            >
                              Submit Proposal
                            </Button>
                          </div>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {!isLoading && filteredVisits.length > VISITS_PAGE_SIZE && (
              <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground sm:px-5">
                <span>
                  Showing {startIndex + 1}&ndash;
                  {Math.min(startIndex + VISITS_PAGE_SIZE, filteredVisits.length)}{' '}
                  of {filteredVisits.length}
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

        {viewingReportVisit && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-lg rounded-xl border border-border bg-card p-5 shadow-lg">
              <div className="flex items-start justify-between border-b border-border pb-3">
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    Visit Observations &amp; Recommendations
                  </h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {viewingReportVisit.studentName} &middot;{' '}
                    {viewingReportVisit.companyName} &middot;{' '}
                    {new Date(
                      viewingReportVisit.scheduledAt
                    ).toLocaleDateString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingReportVisit(null)}
                  className="text-xs text-muted-foreground hover:text-foreground"
                >
                  Close
                </button>
              </div>

              <div className="mt-4 max-h-96 space-y-4 overflow-y-auto text-sm">
                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground">
                    Observations
                  </p>
                  <p className="mt-1 whitespace-pre-wrap rounded-lg bg-muted/40 p-3 text-foreground">
                    {viewingReportVisit.observations ||
                      'No observations recorded.'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground">
                    Recommendations
                  </p>
                  <p className="mt-1 whitespace-pre-wrap rounded-lg bg-muted/40 p-3 text-foreground">
                    {viewingReportVisit.recommendations ||
                      'No recommendations recorded.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </RoleGuard>
  );
}
