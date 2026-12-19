'use client';

import React, { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { BackLink } from '@/components/ui/back-link';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { SummaryCard } from '@/components/ui/summary-card';
import { cn, formatDate } from '@/lib/utils';
import {
  useCompanyPlacementFilterOptions,
  useCompanyPlacements,
} from '../hooks/useCompanyPlacements';
import type { SupervisorAssignmentFilter } from '../types/placements.types';

const PAGE_SIZE = 10;

const SUPERVISOR_ASSIGNMENT_OPTIONS = [
  { value: 'ALL', label: 'All students' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'UNASSIGNED', label: 'Not assigned' },
];

export function AssignedStudentsWorkspace() {
  const [searchInput, setSearchInput] = useState('');
  const [searchFilter, setSearchFilter] = useState('');
  const [academicYearFilter, setAcademicYearFilter] = useState('');
  const [supervisorFilter, setSupervisorFilter] = useState<
    SupervisorAssignmentFilter | 'ALL'
  >('ALL');
  const [page, setPage] = useState(1);

  const { academicYears } = useCompanyPlacementFilterOptions();
  const { placements, pagination, isLoading, errorMessage, refresh } =
    useCompanyPlacements({
      page,
      limit: PAGE_SIZE,
      ...(academicYearFilter ? { academicYear: academicYearFilter } : {}),
      ...(supervisorFilter !== 'ALL'
        ? { supervisorAssignment: supervisorFilter }
        : {}),
      ...(searchFilter ? { search: searchFilter } : {}),
    });

  const academicYearOptions = [
    { value: '', label: 'All academic years' },
    ...academicYears.map((year) => ({
      value: year,
      label: year,
    })),
  ];

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearchFilter(searchInput.trim());
  }

  function clearFilters() {
    setSearchInput('');
    setSearchFilter('');
    setAcademicYearFilter('');
    setSupervisorFilter('ALL');
    setPage(1);
  }

  const hasFilters =
    Boolean(searchFilter) ||
    Boolean(academicYearFilter) ||
    supervisorFilter !== 'ALL';

  const supervisorAssignedCount = placements.filter(
    (item) => item.supervisor !== null
  ).length;
  const supervisorPendingCount = placements.length - supervisorAssignedCount;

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
             Students
            </h1>
            
          </div>
          <Link
            href="/company-rep/students/recommendation-template"
            className={buttonVariants({ size: 'sm', variant: 'outline' })}
          >
            Recommendation Template
          </Link>
        </div>

        <section
          aria-label="Assigned student and placement status summary"
          className="grid gap-4 sm:grid-cols-3"
        >
          <SummaryCard
            title="Total students"
            value={pagination?.totalItems}
            description="Placed interns matching current filters"
            isLoading={isLoading}
          />
          <SummaryCard
            title="Assigned"
            value={isLoading ? undefined : supervisorAssignedCount}
            description="Students with a company supervisor"
            isLoading={isLoading}
          />
          <SummaryCard
            title="Not assigned"
            value={isLoading ? undefined : supervisorPendingCount}
            description="Awaiting supervisor assignment"
            isLoading={isLoading}
          />
        </section>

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
          <Select
            label="Academic year"
            options={academicYearOptions}
            value={academicYearFilter}
            onChange={(event) => {
              setAcademicYearFilter(event.target.value);
              setPage(1);
            }}
          />
          <Select
            label="Supervisor assignment"
            options={SUPERVISOR_ASSIGNMENT_OPTIONS}
            value={supervisorFilter}
            onChange={(event) => {
              setSupervisorFilter(
                event.target.value as SupervisorAssignmentFilter | 'ALL'
              );
              setPage(1);
            }}
          />
          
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
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {placements.map((item) => (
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
                          {item.supervisor ? (
                            <span>{item.supervisor.fullName}</span>
                          ) : (
                            <Badge variant="outline">Not assigned</Badge>
                          )}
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
                            {item.status === 'COMPLETED' ? (
                              <Link
                                className={cn(
                                  buttonVariants({
                                    variant: item.hasRecommendationLetter
                                      ? 'primary'
                                      : 'secondary',
                                    size: 'sm',
                                  })
                                )}
                                href={`/company-rep/students/${encodeURIComponent(item.id)}/recommendation`}
                              >
                                {item.hasRecommendationLetter
                                  ? 'View Letter'
                                  : 'Recommendation'}
                              </Link>
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled
                                title="Recommendation letters can only be issued after placement completion"
                              >
                                Recommendation
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                  ))}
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
