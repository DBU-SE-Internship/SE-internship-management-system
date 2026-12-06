'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Alert } from '@/components/feedback/alert';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  updateManagedCompanyStatus,
} from '../api/company-management.api';
import { useManagedCompanies } from '../hooks/useCompanyManagement';
import type { CompanyStatus } from '../types/company-management.types';
import { DepartmentHeadBackLink } from './DepartmentHeadBackLink';

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'SUSPENDED', label: 'Suspended' },
  { value: 'EXPIRED', label: 'Expired' },
];

function companyStatusVariant(status: CompanyStatus) {
  if (status === 'ACTIVE') return 'success';
  if (status === 'SUSPENDED' || status === 'EXPIRED') return 'warning';
  return 'outline';
}

function companyStatusLabel(status: CompanyStatus): string {
  return status.charAt(0) + status.slice(1).toLowerCase();
}

export function CompanyManagementPage() {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<CompanyStatus | 'ALL'>('ALL');
  const [page, setPage] = useState(1);
  const [updatingCompanyId, setUpdatingCompanyId] = useState<string | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [mutationSuccess, setMutationSuccess] = useState<string | null>(null);
  const filters = {
    page,
    limit: PAGE_SIZE,
    ...(search ? { search } : {}),
    ...(statusFilter === 'ALL' ? {} : { status: statusFilter }),
  };
  const { companies, pagination, isLoading, errorMessage, refresh } =
    useManagedCompanies(filters);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  async function handleCompanyStatusChange(
    companyId: string,
    companyName: string,
    currentStatus: CompanyStatus
  ) {
    const status = currentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    const action = status === 'ACTIVE' ? 'activate' : 'suspend';
    if (!window.confirm(`Are you sure you want to ${action} ${companyName}?`)) return;

    setMutationError(null);
    setMutationSuccess(null);
    setUpdatingCompanyId(companyId);
    try {
      await updateManagedCompanyStatus(companyId, status);
      setMutationSuccess(`${companyName} is now ${status.toLowerCase()}.`);
      refresh();
    } catch (error: unknown) {
      setMutationError(
        error instanceof Error ? error.message : 'Unable to update company status.'
      );
    } finally {
      setUpdatingCompanyId(null);
    }
  }

  function clearFilters() {
    setSearchInput('');
    setSearch('');
    setStatusFilter('ALL');
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <div>
        <DepartmentHeadBackLink href="/department-head" label="dashboard" />
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Company Management
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          View registered companies and manage their internship opportunities.
        </p>
      </div>

      <form
        onSubmit={handleSearch}
        className="grid items-end gap-4 sm:grid-cols-[minmax(0,1fr)_220px_auto]"
      >
        <Input
          label="Search companies"
          placeholder="Search by company name"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
        />
        <Select
          label="Company status"
          options={STATUS_OPTIONS}
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value as CompanyStatus | 'ALL');
            setPage(1);
          }}
        />
        <Button type="submit" variant="outline">Search</Button>
      </form>

      {mutationError && (
        <Alert variant="error" title="Company status update failed">
          {mutationError}
        </Alert>
      )}
      {mutationSuccess && (
        <Alert variant="success" title="Company status updated">
          {mutationSuccess}
        </Alert>
      )}

      {isLoading ? (
        <PageLoader message="Loading registered companies..." />
      ) : errorMessage ? (
        <Alert variant="error" title="Could not load companies">
          <p>{errorMessage}</p>
          <Button className="mt-3" size="sm" variant="outline" onClick={refresh}>
            Retry
          </Button>
        </Alert>
      ) : companies.length === 0 ? (
        <EmptyState
          title={pagination?.totalItems === 0 ? 'No registered companies' : 'No matching companies'}
          description={
            pagination?.totalItems === 0
              ? 'Registered companies will appear here.'
              : 'Try changing your search or status filter.'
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
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Company</th>
                  <th scope="col" className="px-4 py-3 font-medium">Contact</th>
                  <th scope="col" className="px-4 py-3 font-medium">City</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  <th scope="col" className="px-4 py-3 font-medium">Opportunities</th>
                  <th scope="col" className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {companies.map((company) => (
                  <tr key={company.id} className="align-middle">
                    <td className="px-4 py-4 font-medium text-foreground">{company.name}</td>
                    <td className="px-4 py-4">
                      <p className="text-foreground">{company.contactPerson || 'Not provided'}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {company.contactEmail || 'No contact email'}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-muted-foreground">{company.city || '—'}</td>
                    <td className="px-4 py-4">
                      <Badge variant={companyStatusVariant(company.partnershipStatus)}>
                        {companyStatusLabel(company.partnershipStatus)}
                      </Badge>
                    </td>
                    <td className="px-4 py-4 text-muted-foreground">
                      {company.opportunityCount}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <Link
                          className={buttonVariants({ variant: 'outline', size: 'sm' })}
                          href={`/department-head/companies/${encodeURIComponent(company.id)}`}
                        >
                          View
                        </Link>
                        <Button
                          size="sm"
                          variant={company.partnershipStatus === 'ACTIVE' ? 'destructive' : 'outline'}
                          isLoading={updatingCompanyId === company.id}
                          onClick={() =>
                            void handleCompanyStatusChange(
                              company.id,
                              company.name,
                              company.partnershipStatus
                            )
                          }
                        >
                          {company.partnershipStatus === 'ACTIVE' ? 'Suspend' : 'Activate'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Showing {companies.length} of {pagination?.totalItems ?? 0} companies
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
  );
}
