'use client';

import React, { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { LoadingSpinner, PageLoader } from '@/components/feedback/loading-spinner';
import { BackLink } from '@/components/ui/back-link';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { cn, formatDate, formatEnum } from '@/lib/utils';
import { useCompanyPlacements } from '../hooks/useCompanyPlacements';
import type { CompanyPlacementStatus } from '../types/placements.types';
import {
  downloadPlacementLetterPdf,
  placementStatusVariant,
} from './placement-ui.utils';

const PAGE_SIZE = 10;

const PLACEMENT_STATUS_OPTIONS = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'TERMINATED', label: 'Dropped out' },
];

function SummaryCard({
  title,
  value,
  isLoading,
}: {
  title: string;
  value: number | undefined;
  isLoading: boolean;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <LoadingSpinner label={`Loading ${title.toLowerCase()}`} />
        ) : (
          <p className="text-3xl font-semibold text-foreground">{value ?? '—'}</p>
        )}
      </CardContent>
    </Card>
  );
}

export function AssignedStudentsWorkspace() {
  const [searchInput, setSearchInput] = useState('');
  const [searchFilter, setSearchFilter] = useState('');
  const [yearInput, setYearInput] = useState('');
  const [academicYearFilter, setAcademicYearFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    CompanyPlacementStatus | 'ALL'
  >('ALL');
  const [page, setPage] = useState(1);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const { placements, pagination, isLoading, errorMessage, refresh } =
    useCompanyPlacements({
      page,
      limit: PAGE_SIZE,
      ...(academicYearFilter ? { academicYear: academicYearFilter } : {}),
      ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
      ...(searchFilter ? { search: searchFilter } : {}),
    });

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearchFilter(searchInput.trim());
    setAcademicYearFilter(yearInput.trim());
  }

  function clearFilters() {
    setSearchInput('');
    setSearchFilter('');
    setYearInput('');
    setAcademicYearFilter('');
    setStatusFilter('ALL');
    setPage(1);
  }

  async function handleDownloadLetter(placementId: string) {
    setDownloadError(null);
    setDownloadingId(placementId);
    try {
      await downloadPlacementLetterPdf(placementId);
    } catch (error: unknown) {
      setDownloadError(
        error instanceof Error
          ? error.message
          : 'Unable to download official placement letter.'
      );
    } finally {
      setDownloadingId(null);
    }
  }

  const hasFilters =
    Boolean(searchFilter) ||
    Boolean(academicYearFilter) ||
    statusFilter !== 'ALL';

  const supervisorAssignedCount = placements.filter(
    (item) => item.supervisor !== null
  ).length;
  const supervisorPendingCount = placements.length - supervisorAssignedCount;
  const activeCount = placements.filter(
    (item) => item.status === 'ACTIVE'
  ).length;
  const completedCount = placements.filter(
    (item) => item.status === 'COMPLETED'
  ).length;
  const droppedOutCount = placements.filter(
    (item) => item.status === 'TERMINATED'
  ).length;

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
              Assigned Students
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Review officially placed students, industry supervisor coverage,
              and official placement letters.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/company-rep/assignments"
              className={buttonVariants({ variant: 'primary', size: 'sm' })}
            >
              Manage supervisor assignments
            </Link>
            <Link
              href="/company-rep/notifications"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Placement notifications
            </Link>
          </div>
        </div>

        <section
          aria-label="Assigned student and placement status summary"
          className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6"
        >
          <SummaryCard
            title="Total students"
            value={pagination?.totalItems}
            isLoading={isLoading}
          />
          <SummaryCard
            title="Assigned"
            value={isLoading ? undefined : supervisorAssignedCount}
            isLoading={isLoading}
          />
          <SummaryCard
            title="Not assigned"
            value={isLoading ? undefined : supervisorPendingCount}
            isLoading={isLoading}
          />
          <SummaryCard
            title="Active"
            value={isLoading ? undefined : activeCount}
            isLoading={isLoading}
          />
          <SummaryCard
            title="Completed"
            value={isLoading ? undefined : completedCount}
            isLoading={isLoading}
          />
          <SummaryCard
            title="Dropped out"
            value={isLoading ? undefined : droppedOutCount}
            isLoading={isLoading}
          />
        </section>

        {downloadError && (
          <Alert variant="error" title="Could not download letter">
            {downloadError}
          </Alert>
        )}

        <form
          onSubmit={applyFilters}
          className="grid items-end gap-4 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.4fr)_minmax(180px,0.8fr)_minmax(180px,0.8fr)_auto_auto]"
        >
          <Input
            label="Search students"
            placeholder="Search by student name or ID"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
          />
          <Input
            label="Academic year"
            placeholder="e.g. 2026/27"
            value={yearInput}
            onChange={(event) => setYearInput(event.target.value)}
          />
          <Select
            label="Placement status"
            options={PLACEMENT_STATUS_OPTIONS}
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(
                event.target.value as CompanyPlacementStatus | 'ALL'
              );
              setPage(1);
            }}
          />
          <Button type="submit" variant="outline">
            Apply filters
          </Button>
          <Button type="button" variant="ghost" onClick={clearFilters}>
            Clear
          </Button>
        </form>

        {errorMessage ? (
          <Alert variant="error" title="Could not load student records">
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
          <PageLoader message="Loading assigned students..." />
        ) : placements.length === 0 ? (
          <Card>
            <CardContent>
              <EmptyState
                title={
                  hasFilters
                    ? 'No matching students'
                    : 'No assigned students yet'
                }
                description={
                  hasFilters
                    ? 'Try changing your search or filters.'
                    : 'Finalized student placements assigned by the Department Head will appear here.'
                }
                action={
                  hasFilters ? (
                    <Button variant="outline" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  ) : undefined
                }
              />
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="overflow-x-auto rounded-xl border border-border bg-card">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Student
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Technical area
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Year / Period
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Supervisor
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Supervisor status
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Placement status
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {placements.map((item) => {
                    const hasSupervisor = item.supervisor !== null;
                    return (
                      <tr key={item.id} className="align-middle">
                        <td className="px-4 py-4">
                          <p className="font-medium text-foreground">
                            {item.student.fullName}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {item.student.studentId ?? 'ID pending'}
                          </p>
                        </td>
                        <td className="px-4 py-4 text-muted-foreground">
                          {item.assignedTechnicalArea}
                        </td>
                        <td className="px-4 py-4 text-muted-foreground">
                          <p>{item.academicYear}</p>
                          <p className="mt-1 text-xs">
                            {formatDate(item.startDate)} –{' '}
                            {formatDate(item.endDate)}
                          </p>
                        </td>
                        <td className="px-4 py-4 text-foreground">
                          {item.supervisor?.fullName ?? 'Not assigned'}
                        </td>
                        <td className="px-4 py-4">
                          <Badge variant={hasSupervisor ? 'success' : 'outline'}>
                            {hasSupervisor ? 'Assigned' : 'Not assigned'}
                          </Badge>
                        </td>
                        <td className="px-4 py-4">
                          <Badge variant={placementStatusVariant(item.status)}>
                            {formatEnum(item.status)}
                          </Badge>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <Link
                              className={cn(
                                buttonVariants({
                                  variant: 'outline',
                                  size: 'sm',
                                })
                              )}
                              href={`/company-rep/students/${encodeURIComponent(item.id)}`}
                            >
                              View
                            </Link>
                            <Button
                              size="sm"
                              variant="secondary"
                              isLoading={downloadingId === item.id}
                              onClick={() => void handleDownloadLetter(item.id)}
                            >
                              Letter
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                Showing {placements.length} of {pagination?.totalItems ?? 0}{' '}
                students
              </p>
              {pagination && pagination.totalPages > 1 && (
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!pagination.hasPrevPage}
                    onClick={() => setPage((current) => current - 1)}
                  >
                    Previous
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!pagination.hasNextPage}
                    onClick={() => setPage((current) => current + 1)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </RoleGuard>
  );
}
