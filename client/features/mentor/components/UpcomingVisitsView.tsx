'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { RoleGuard } from '@/components/auth/role-guard';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  completeSupervisionVisit,
  createSupervisionVisit,
  fetchSupervisionVisits,
  fetchVisitSchedulableStudents,
  updateSupervisionVisit,
} from '../api/mentor.api';
import type {
  SupervisionVisit,
  SupervisionVisitStatus,
  VisitSchedulableStudent,
} from '../types/mentor.types';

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

const FILTER_OPTIONS: ReadonlyArray<{ id: 'ALL' | SupervisionVisitStatus; label: string }> = [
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

export function UpcomingVisitsView() {
  const searchParams = useSearchParams();
  const [visits, setVisits] = useState<SupervisionVisit[]>([]);
  const [students, setStudents] = useState<VisitSchedulableStudent[]>([]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | SupervisionVisitStatus>('ALL');
  const [studentFilterId, setStudentFilterId] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [, setTick] = useState(0);
  const handledQueryRef = useRef(false);

  // Schedule modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [location, setLocation] = useState('');
  const [purpose, setPurpose] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Inline Reschedule / Complete state
  const [rescheduleVisitId, setRescheduleVisitId] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleLocation, setRescheduleLocation] = useState('');
  const [completeVisitId, setCompleteVisitId] = useState<string | null>(null);
  const [observations, setObservations] = useState('');
  const [recommendations, setRecommendations] = useState('');
  const [viewingReportVisit, setViewingReportVisit] =
    useState<SupervisionVisit | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyVisitId, setBusyVisitId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [visitsData, studentsData] = await Promise.all([
        fetchSupervisionVisits(),
        fetchVisitSchedulableStudents(),
      ]);
      setVisits(visitsData);
      setStudents(studentsData);
      setError(null);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to load supervision visits.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (visits.length === 0) return;
    const timer = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, [visits.length]);

  const selectedStudent = students.find((s) => s.studentId === selectedStudentId);

  const handleStudentChange = useCallback(
    (studentId: string) => {
      setSelectedStudentId(studentId);
      const match = students.find((s) => s.studentId === studentId);
      if (match) {
        setLocation(match.companyName);
      }
    },
    [students]
  );

  useEffect(() => {
    if (isLoading || handledQueryRef.current) return;
    const paramStudentId = searchParams.get('studentId');
    if (!paramStudentId) return;

    handledQueryRef.current = true;
    const studentVisits = visits.filter((v) => v.studentId === paramStudentId);
    if (studentVisits.length > 0) {
      setStudentFilterId(paramStudentId);
    } else {
      handleStudentChange(paramStudentId);
      setShowCreateModal(true);
    }
  }, [handleStudentChange, isLoading, searchParams, visits]);

  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    setCreateError(null);

    if (!selectedStudentId) {
      setCreateError('Select an assigned student.');
      return;
    }
    if (!selectedStudent?.supervisorId) {
      setCreateError('This student does not have an assigned Company Supervisor yet.');
      return;
    }
    if (!scheduledAt) {
      setCreateError('Select a visit date and time.');
      return;
    }

    setIsCreating(true);
    try {
      const created = await createSupervisionVisit({
        studentId: selectedStudentId,
        scheduledAt: new Date(scheduledAt).toISOString(),
        purpose: purpose.trim(),
        location: location.trim(),
      });
      setVisits((prev) => [created, ...prev]);
      setShowCreateModal(false);
      setSelectedStudentId('');
      setScheduledAt('');
      setLocation('');
      setPurpose('');
    } catch (err: unknown) {
      setCreateError(
        err instanceof Error ? err.message : 'Failed to schedule supervision visit.'
      );
    } finally {
      setIsCreating(false);
    }
  }

  async function handleRescheduleSubmit(e: React.FormEvent, visitId: string) {
    e.preventDefault();
    setActionError(null);
    if (!rescheduleDate) {
      setActionError('Select a new date and time.');
      return;
    }

    setBusyVisitId(visitId);
    try {
      const updated = await updateSupervisionVisit(visitId, {
        action: 'RESCHEDULE',
        scheduledAt: new Date(rescheduleDate).toISOString(),
        ...(rescheduleLocation.trim() ? { location: rescheduleLocation.trim() } : {}),
      });
      setVisits((prev) => prev.map((v) => (v.id === visitId ? updated : v)));
      setRescheduleVisitId(null);
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to reschedule visit.'
      );
    } finally {
      setBusyVisitId(null);
    }
  }

  async function handleCancelVisit(visitId: string) {
    setActionError(null);
    setBusyVisitId(visitId);
    try {
      const updated = await updateSupervisionVisit(visitId, { action: 'CANCEL' });
      setVisits((prev) => prev.map((v) => (v.id === visitId ? updated : v)));
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Failed to cancel visit.');
    } finally {
      setBusyVisitId(null);
    }
  }

  async function handleCompleteSubmit(e: React.FormEvent, visitId: string) {
    e.preventDefault();
    setActionError(null);
    setBusyVisitId(visitId);
    try {
      const updated = await completeSupervisionVisit(visitId, {
        observations: observations.trim(),
        recommendations: recommendations.trim(),
      });
      setVisits((prev) => prev.map((v) => (v.id === visitId ? updated : v)));
      setCompleteVisitId(null);
      setObservations('');
      setRecommendations('');
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to save visit observations.'
      );
    } finally {
      setBusyVisitId(null);
    }
  }

  const filteredVisits = visits.filter((v) => {
    const matchesStatus = statusFilter === 'ALL' || v.status === statusFilter;
    const matchesStudent = !studentFilterId || v.studentId === studentFilterId;
    return matchesStatus && matchesStudent;
  });

  const totalPages = Math.max(1, Math.ceil(filteredVisits.length / VISITS_PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * VISITS_PAGE_SIZE;
  const pagedVisits = filteredVisits.slice(startIndex, startIndex + VISITS_PAGE_SIZE);

  const filteredStudentName = studentFilterId
    ? (students.find((s) => s.studentId === studentFilterId)?.studentName ??
      visits.find((v) => v.studentId === studentFilterId)?.studentName ??
      'Selected Student')
    : null;

  const activeFiltersCount =
    (statusFilter !== 'ALL' ? 1 : 0) + (studentFilterId ? 1 : 0);

  return (
    <RoleGuard allowedRoles={['MENTOR']}>
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Supervision Visits
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={showFilters || activeFiltersCount > 0 ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => setShowFilters((prev) => !prev)}
            >
              Filter{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ''}
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setCreateError(null);
                setShowCreateModal(true);
              }}
            >
              + Schedule Visit
            </Button>
            <Link
              href="/mentor"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Dashboard
            </Link>
          </div>
        </div>

        {(showFilters || filteredStudentName) && (
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-3.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value as 'ALL' | SupervisionVisitStatus);
                    setPage(1);
                  }}
                  className="h-8 rounded-md border border-border bg-background px-2.5 text-xs text-foreground"
                >
                  {FILTER_OPTIONS.map((opt) => {
                    const count =
                      opt.id === 'ALL'
                        ? visits.length
                        : visits.filter((v) => v.status === opt.id).length;
                    return (
                      <option key={opt.id} value={opt.id}>
                        {opt.label} ({count})
                      </option>
                    );
                  })}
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
                  {students.map((s) => (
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
                    setStatusFilter('ALL');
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
              <Button variant="outline" size="sm" onClick={() => void loadData()}>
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
                            {visit.companyName} &middot; Supervisor: {visit.supervisorName}
                          </p>

                          <p className="text-xs text-foreground/85">
                            {new Date(visit.scheduledAt).toLocaleString()} &middot;{' '}
                            {visit.location} &middot; {visit.purpose}
                          </p>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          {visit.status === 'CONFIRMED' && (
                            <Button
                              size="sm"
                              variant="primary"
                              disabled={busyVisitId === visit.id}
                              onClick={() => {
                                setCompleteVisitId(
                                  completeVisitId === visit.id ? null : visit.id
                                );
                                setRescheduleVisitId(null);
                                setActionError(null);
                              }}
                            >
                              Record Observations
                            </Button>
                          )}
                          {isActive && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busyVisitId === visit.id}
                                onClick={() => {
                                  setRescheduleVisitId(
                                    rescheduleVisitId === visit.id ? null : visit.id
                                  );
                                  setCompleteVisitId(null);
                                  setRescheduleDate(
                                    toDatetimeLocalValue(visit.scheduledAt)
                                  );
                                  setRescheduleLocation(visit.location);
                                  setActionError(null);
                                }}
                              >
                                Reschedule
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                isLoading={busyVisitId === visit.id}
                                onClick={() => void handleCancelVisit(visit.id)}
                              >
                                Cancel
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
                            href={`/mentor/messages?studentId=${encodeURIComponent(visit.studentId)}&supervisorId=${encodeURIComponent(visit.supervisorId)}&placementId=${encodeURIComponent(visit.placementId)}`}
                            className={buttonVariants({ variant: 'outline', size: 'sm' })}
                          >
                            Chat
                          </Link>
                        </div>
                      </div>

                      {(visit.supervisorNote || visit.proposedRescheduleAt) && (
                        <div className="rounded-md bg-muted/50 px-3 py-2 text-xs text-foreground/90">
                          <span className="font-semibold">Supervisor: </span>
                          {visit.supervisorNote}
                          {visit.proposedRescheduleAt && (
                            <span className="ml-2 text-muted-foreground">
                              (Proposed:{' '}
                              {new Date(visit.proposedRescheduleAt).toLocaleString()})
                            </span>
                          )}
                        </div>
                      )}

                      {rescheduleVisitId === visit.id && (
                        <form
                          onSubmit={(e) => void handleRescheduleSubmit(e, visit.id)}
                          className="grid grid-cols-1 gap-2.5 rounded-lg border border-border bg-muted/20 p-3 sm:grid-cols-3"
                        >
                          <input
                            type="datetime-local"
                            value={rescheduleDate}
                            onChange={(e) => setRescheduleDate(e.target.value)}
                            className="h-9 rounded-md border border-border bg-background px-3 text-sm"
                          />
                          <input
                            type="text"
                            value={rescheduleLocation}
                            onChange={(e) => setRescheduleLocation(e.target.value)}
                            placeholder="Location"
                            className="h-9 rounded-md border border-border bg-background px-3 text-sm"
                          />
                          <div className="flex justify-end gap-2">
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
                              Save
                            </Button>
                          </div>
                        </form>
                      )}

                      {completeVisitId === visit.id && (
                        <form
                          onSubmit={(e) => void handleCompleteSubmit(e, visit.id)}
                          className="space-y-2.5 rounded-lg border border-border bg-muted/20 p-3"
                        >
                          <textarea
                            rows={2}
                            value={observations}
                            onChange={(e) => setObservations(e.target.value)}
                            placeholder="Observations and findings..."
                            className="w-full rounded-md border border-border bg-background p-2.5 text-sm"
                          />
                          <textarea
                            rows={2}
                            value={recommendations}
                            onChange={(e) => setRecommendations(e.target.value)}
                            placeholder="Recommendations..."
                            className="w-full rounded-md border border-border bg-background p-2.5 text-sm"
                          />
                          <div className="flex justify-end gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setCompleteVisitId(null)}
                            >
                              Close
                            </Button>
                            <Button
                              type="submit"
                              size="sm"
                              isLoading={busyVisitId === visit.id}
                            >
                              Complete Visit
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
                  {Math.min(startIndex + VISITS_PAGE_SIZE, filteredVisits.length)} of{' '}
                  {filteredVisits.length}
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
                    {new Date(viewingReportVisit.scheduledAt).toLocaleDateString()}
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
                    {viewingReportVisit.observations || 'No observations recorded.'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground">
                    Recommendations
                  </p>
                  <p className="mt-1 whitespace-pre-wrap rounded-lg bg-muted/40 p-3 text-foreground">
                    {viewingReportVisit.recommendations || 'No recommendations recorded.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-lg rounded-xl border border-border bg-card p-5 shadow-lg">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h2 className="text-base font-semibold text-foreground">
                  Schedule Supervision Visit
                </h2>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="text-xs text-muted-foreground hover:text-foreground"
                >
                  Close
                </button>
              </div>

              <form
                onSubmit={(e) => void handleCreateSubmit(e)}
                className="mt-4 space-y-3"
              >
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">
                    Assigned Student
                  </label>
                  <select
                    value={selectedStudentId}
                    onChange={(e) => handleStudentChange(e.target.value)}
                    className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground"
                  >
                    <option value="">Select student...</option>
                    {students.map((s) => (
                      <option key={s.studentId} value={s.studentId}>
                        {s.studentName} ({s.studentIdentifier}) &mdash; {s.companyName}
                      </option>
                    ))}
                  </select>
                  {selectedStudent && (
                    <p className="text-xs text-muted-foreground">
                      Supervisor: {selectedStudent.supervisorName}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">
                      Date &amp; Time
                    </label>
                    <input
                      type="datetime-local"
                      value={scheduledAt}
                      onChange={(e) => setScheduledAt(e.target.value)}
                      className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">
                      Location
                    </label>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Company office / room..."
                      className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">
                    Purpose
                  </label>
                  <input
                    type="text"
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    placeholder="e.g. Midterm progress review"
                    className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground"
                  />
                </div>

                {createError && (
                  <p className="text-xs text-destructive">{createError}</p>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowCreateModal(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" isLoading={isCreating}>
                    Schedule Visit
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </RoleGuard>
  );
}
