'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { updateMentorAccountStatus } from '../api/mentor-management.api';
import { useMentors } from '../hooks/useMentorManagement';
import type {
  MentorAccountStatus,
  MentorListItem,
  MentorWorkload,
} from '../types/mentor-management.types';
import { AssignStudentDialog } from './AssignStudentDialog';
import { DepartmentHeadBackLink } from './DepartmentHeadBackLink';

const PAGE_SIZE = 10;

const ACCOUNT_STATUS_OPTIONS = [
  { value: 'ALL', label: 'All account statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
  { value: 'PENDING_PASSWORD_CHANGE', label: 'Pending password change' },
];

function statusLabel(status: MentorAccountStatus): string {
  if (status === 'PENDING_PASSWORD_CHANGE') return 'Pending password change';
  return status.charAt(0) + status.slice(1).toLowerCase();
}

function statusVariant(status: MentorAccountStatus) {
  if (status === 'ACTIVE') return 'success';
  if (status === 'INACTIVE') return 'warning';
  return 'outline';
}

function workloadAvailabilityLabel(workload: MentorWorkload | undefined): string {
  if (!workload) return 'Availability unavailable';
  const { availability } = workload;
  if (availability.status === 'NO_LIMIT') return 'No limit';
  if (availability.maximumStudents === null) return 'Capacity unavailable';
  return `${workload.currentlyAssignedStudents}/${availability.maximumStudents} · ${
    availability.status === 'AVAILABLE'
      ? 'Available'
      : availability.status === 'AT_CAPACITY'
        ? 'At capacity'
        : 'Over capacity'
  }`;
}

export function MentorManagementPage() {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<MentorAccountStatus | 'ALL'>('ALL');
  const [page, setPage] = useState(1);
  const [selectedMentor, setSelectedMentor] = useState<MentorListItem | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [accountStatusError, setAccountStatusError] = useState<string | null>(null);
  const [updatingAccountId, setUpdatingAccountId] = useState<string | null>(null);
  const { mentors, workloads, pagination, isLoading, errorMessage, refresh } =
    useMentors({
      page,
      limit: PAGE_SIZE,
      ...(search ? { search } : {}),
      ...(statusFilter === 'ALL' ? {} : { status: statusFilter }),
    });

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function clearFilters() {
    setSearchInput('');
    setSearch('');
    setStatusFilter('ALL');
    setPage(1);
    setSuccessMessage(null);
  }

  function handleAssigned() {
    setSelectedMentor(null);
    setSuccessMessage('Student assigned successfully.');
    refresh();
  }

  async function handleAccountStatusChange(mentor: MentorListItem) {
    const status = mentor.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const action = status === 'ACTIVE' ? 'activate' : 'deactivate';
    if (!window.confirm(`Are you sure you want to ${action} ${mentor.name}'s account?`)) {
      return;
    }

    setAccountStatusError(null);
    setSuccessMessage(null);
    setUpdatingAccountId(mentor.id);
    try {
      await updateMentorAccountStatus(mentor.id, status);
      setSuccessMessage(
        `${mentor.name}'s account is now ${status.toLowerCase()}.`
      );
      refresh();
    } catch (error: unknown) {
      setAccountStatusError(
        error instanceof Error ? error.message : 'Unable to update mentor account status.'
      );
    } finally {
      setUpdatingAccountId(null);
    }
  }

  const workloadByMentor = new Map(
    workloads.map((workload) => [workload.mentorId, workload])
  );

  return (
    <div className="space-y-6">
      <header>
        <DepartmentHeadBackLink href="/department-head" label="dashboard" />
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Academic Mentor Management
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review registered mentors, account status, and current student workload.
        </p>
      </header>

      {successMessage && (
        <Alert variant="success" title="Mentor management updated">
          {successMessage}
        </Alert>
      )}
      {accountStatusError && (
        <Alert variant="error" title="Could not update mentor account">
          {accountStatusError}
        </Alert>
      )}

      <form
        onSubmit={submitSearch}
        className="grid items-end gap-4 sm:grid-cols-[minmax(0,1fr)_250px_auto]"
      >
        <Input
          label="Search mentors"
          placeholder="Search by name or staff ID"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
        />
        <Select
          label="Account status"
          options={ACCOUNT_STATUS_OPTIONS}
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value as MentorAccountStatus | 'ALL');
            setPage(1);
          }}
        />
        <Button type="submit" variant="outline">Search</Button>
      </form>

      {isLoading ? (
        <PageLoader message="Loading academic mentors..." />
      ) : errorMessage ? (
        <Alert variant="error" title="Could not load mentors">
          <p>{errorMessage}</p>
          <Button className="mt-3" size="sm" variant="outline" onClick={refresh}>
            Retry
          </Button>
        </Alert>
      ) : mentors.length === 0 ? (
        <EmptyState
          title={pagination?.totalItems === 0 ? 'No academic mentors found' : 'No matching mentors'}
          description={
            pagination?.totalItems === 0
              ? 'Registered academic mentors will appear here.'
              : 'Try a different name, staff ID, or account status.'
          }
          action={
            search || statusFilter !== 'ALL' ? (
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Mentor</th>
                  <th scope="col" className="px-4 py-3 font-medium">Contact</th>
                  <th scope="col" className="px-4 py-3 font-medium">Account status</th>
                  <th scope="col" className="px-4 py-3 font-medium">Assigned students</th>
                  <th scope="col" className="px-4 py-3 font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {mentors.map((mentor) => {
                  const workload = workloadByMentor.get(mentor.id);
                  return (
                    <tr key={mentor.id}>
                      <td className="px-4 py-4">
                        <p className="font-medium text-foreground">{mentor.name}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {mentor.staffId}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-foreground">{mentor.email}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {mentor.phoneNumber || 'Phone not provided'}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <Badge variant={statusVariant(mentor.status)}>
                          {statusLabel(mentor.status)}
                        </Badge>
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-semibold text-foreground">
                          {workload?.currentlyAssignedStudents ?? '—'}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {workloadAvailabilityLabel(workload)}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <Link
                            className={buttonVariants({ variant: 'outline', size: 'sm' })}
                            href={`/department-head/mentors/${encodeURIComponent(mentor.id)}`}
                          >
                            View
                          </Link>
                          <Button
                            size="sm"
                            disabled={
                              mentor.status !== 'ACTIVE' ||
                              !workload?.availability.canAcceptAdditionalStudents
                            }
                            title={
                              mentor.status !== 'ACTIVE'
                                ? 'Only active mentors can be assigned students.'
                                : !workload?.availability.canAcceptAdditionalStudents
                                  ? 'This mentor has reached their capacity.'
                                  : undefined
                            }
                            onClick={() => {
                              setSuccessMessage(null);
                              setSelectedMentor(mentor);
                            }}
                          >
                            Assign student
                          </Button>
                          {(mentor.status === 'ACTIVE' ||
                            mentor.status === 'INACTIVE') && (
                            <Button
                              size="sm"
                              variant={
                                mentor.status === 'ACTIVE'
                                  ? 'destructive'
                                  : 'outline'
                              }
                              disabled={updatingAccountId === mentor.id}
                              isLoading={updatingAccountId === mentor.id}
                              onClick={() => void handleAccountStatusChange(mentor)}
                            >
                              {mentor.status === 'ACTIVE'
                                ? 'Deactivate'
                                : 'Activate'}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <p>
              Showing {mentors.length} of {pagination?.totalItems ?? mentors.length} mentors
            </p>
            <nav aria-label="Mentor list pagination" className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={!pagination?.hasPrevPage}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Previous
              </Button>
              <span>
                Page {pagination?.page ?? page} of {pagination?.totalPages ?? 1}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={!pagination?.hasNextPage}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </Button>
            </nav>
          </div>
        </>
      )}
      {selectedMentor && (
        <AssignStudentDialog
          mentor={selectedMentor}
          onClose={() => setSelectedMentor(null)}
          onAssigned={handleAssigned}
        />
      )}
    </div>
  );
}
