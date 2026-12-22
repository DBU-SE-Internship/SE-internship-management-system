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
import { cn, formatEnum } from '@/lib/utils';
import type { UserStatus } from '@/types/auth.types';
import {
  deactivateCompanySupervisor,
  reactivateCompanySupervisor,
} from '../api/supervisors.api';
import { useCompanySupervisors } from '../hooks/useCompanySupervisors';
import type { SupervisorServiceStatus } from '../types/supervisors.types';
import {
  accountStatusLabel,
  accountStatusVariant,
  serviceStatusVariant,
} from './supervisor-ui.utils';
import { ConfirmActionModal } from './ConfirmActionModal';

const PAGE_SIZE = 10;

const SERVICE_STATUS_OPTIONS = [
  { value: 'ALL', label: 'All service statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
];

const ACCOUNT_STATUS_OPTIONS = [
  { value: 'ALL', label: 'All account statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'PENDING_PASSWORD_CHANGE', label: 'Pending activation' },
  { value: 'INACTIVE', label: 'Inactive' },
];

export function SupervisorsManagementWorkspace() {
  const [searchInput, setSearchInput] = useState('');
  const [searchFilter, setSearchFilter] = useState('');
  const [serviceStatusFilter, setServiceStatusFilter] = useState<
    SupervisorServiceStatus | 'ALL'
  >('ALL');
  const [accountStatusFilter, setAccountStatusFilter] = useState<
    UserStatus | 'ALL'
  >('ALL');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingToggle, setPendingToggle] = useState<{
    supervisorId: string;
    fullName: string;
    corporateEmail: string;
    currentlyActive: boolean;
  } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const { supervisors, summary, pagination, isLoading, errorMessage, refresh } =
    useCompanySupervisors({
      page,
      limit: PAGE_SIZE,
      ...(serviceStatusFilter !== 'ALL'
        ? { serviceStatus: serviceStatusFilter }
        : {}),
      ...(accountStatusFilter !== 'ALL'
        ? { accountStatus: accountStatusFilter }
        : {}),
      ...(searchFilter ? { search: searchFilter } : {}),
    });

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearchFilter(searchInput.trim());
    setActionError(null);
    setActionSuccess(null);
  }

  function clearFilters() {
    setSearchInput('');
    setSearchFilter('');
    setServiceStatusFilter('ALL');
    setAccountStatusFilter('ALL');
    setPage(1);
    setActionError(null);
    setActionSuccess(null);
  }

  async function confirmToggleStatus() {
    if (!pendingToggle) return;
    const { supervisorId, fullName, currentlyActive } = pendingToggle;

    setActionError(null);
    setActionSuccess(null);
    setBusyId(supervisorId);
    try {
      if (currentlyActive) {
        await deactivateCompanySupervisor(supervisorId);
        setPendingToggle(null);
        setActionSuccess(
          `${fullName} has been deactivated. Historical assignments remain intact.`
        );
      } else {
        await reactivateCompanySupervisor(supervisorId);
        setPendingToggle(null);
        setActionSuccess(`${fullName} has been reactivated for service.`);
      }
      refresh();
    } catch (err: unknown) {
      setPendingToggle(null);
      setActionError(
        err instanceof Error
          ? err.message
          : 'Unable to update supervisor service status.'
      );
    } finally {
      setBusyId(null);
    }
  }

  const hasFilters =
    Boolean(searchFilter) ||
    serviceStatusFilter !== 'ALL' ||
    accountStatusFilter !== 'ALL';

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
              Industry Supervisors
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage registered industry supervisors, monitor account
              activation, and govern supervision service status.
            </p>
          </div>
          <Link
            href="/company-rep/register"
            className={buttonVariants({ variant: 'primary' })}
          >
            Register supervisor
          </Link>
        </div>

        <section
          aria-label="Supervisor summary"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <SummaryCard
            title="Total supervisors"
            value={summary?.totalSupervisors}
            isLoading={isLoading}
          />
          <SummaryCard
            title="Active service"
            value={summary?.activeServiceCount}
            isLoading={isLoading}
          />
          <SummaryCard
            title="Deactivated"
            value={summary?.inactiveServiceCount}
            isLoading={isLoading}
          />
          <SummaryCard
            title="Pending activation"
            value={summary?.pendingActivationCount}
            isLoading={isLoading}
          />
        </section>

        {actionError && (
          <Alert variant="error" title="Action failed">
            {actionError}
          </Alert>
        )}
        {actionSuccess && (
          <Alert variant="success" title="Supervisor updated">
            {actionSuccess}
          </Alert>
        )}

        <form
          onSubmit={applyFilters}
          className="grid items-end gap-4 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.4fr)_minmax(180px,0.8fr)_minmax(200px,0.9fr)_auto_auto]"
        >
          <Input
            label="Search supervisors"
            placeholder="Name, email, position, or team"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
          />
          <Select
            label="Service status"
            options={SERVICE_STATUS_OPTIONS}
            value={serviceStatusFilter}
            onChange={(event) => {
              setServiceStatusFilter(
                event.target.value as SupervisorServiceStatus | 'ALL'
              );
              setPage(1);
            }}
          />
          <Select
            label="Account status"
            options={ACCOUNT_STATUS_OPTIONS}
            value={accountStatusFilter}
            onChange={(event) => {
              setAccountStatusFilter(event.target.value as UserStatus | 'ALL');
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
          <Alert variant="error" title="Could not load supervisors">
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
          <PageLoader message="Loading registered supervisors..." />
        ) : supervisors.length === 0 ? (
          <Card>
            <CardContent>
              <EmptyState
                title={
                  hasFilters
                    ? 'No matching supervisors'
                    : 'No industry supervisors yet'
                }
                description={
                  hasFilters
                    ? 'Try adjusting your search query or filters.'
                    : 'Register an industry supervisor under your company so they can activate their account and supervise assigned interns.'
                }
                action={
                  hasFilters ? (
                    <Button variant="outline" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  ) : (
                    <Link
                      href="/company-rep/register"
                      className={buttonVariants({ variant: 'primary' })}
                    >
                      Register supervisor
                    </Link>
                  )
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
                      Supervisor
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Position &amp; department
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Account status
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Service status
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Interns
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {supervisors.map((sup) => {
                    const isActive = sup.serviceStatus === 'ACTIVE';
                    return (
                      <tr key={sup.id} className="align-middle">
                        <td className="px-4 py-4">
                          <p className="font-medium text-foreground">
                            {sup.fullName}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {sup.corporateEmail}
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-foreground">
                            {sup.technicalPosition}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {sup.department}
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <Badge
                            variant={accountStatusVariant(sup.accountStatus)}
                          >
                            {accountStatusLabel(sup.accountStatus)}
                          </Badge>
                        </td>
                        <td className="px-4 py-4">
                          <Badge
                            variant={serviceStatusVariant(sup.serviceStatus)}
                          >
                            {formatEnum(sup.serviceStatus)}
                          </Badge>
                        </td>
                        <td className="px-4 py-4 text-muted-foreground">
                          {sup.activePlacementsCount} active /{' '}
                          {sup.historicalPlacementsCount} total
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <Link
                              href={`/company-rep/supervisors/${encodeURIComponent(sup.id)}`}
                              className={cn(
                                buttonVariants({
                                  variant: 'outline',
                                  size: 'sm',
                                })
                              )}
                            >
                              View
                            </Link>
                            <Button
                              size="sm"
                              variant={isActive ? 'destructive' : 'secondary'}
                              isLoading={busyId === sup.id}
                              onClick={() =>
                                setPendingToggle({
                                  supervisorId: sup.id,
                                  fullName: sup.fullName,
                                  corporateEmail: sup.corporateEmail,
                                  currentlyActive: isActive,
                                })
                              }
                            >
                              {isActive ? 'Deactivate' : 'Reactivate'}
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
                Showing {supervisors.length} of {pagination?.totalItems ?? 0}{' '}
                supervisors
              </p>
              {pagination && pagination.totalPages > 1 && (
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!pagination.hasPrevPage}
                    onClick={() => setPage((p) => p - 1)}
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
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          </>
        )}

        <ConfirmActionModal
          open={Boolean(pendingToggle)}
          title={
            pendingToggle?.currentlyActive
              ? 'Deactivate Supervisor'
              : 'Reactivate Supervisor'
          }
          subtitle={
            pendingToggle
              ? `${pendingToggle.fullName} · ${pendingToggle.corporateEmail}`
              : undefined
          }
          question={
            pendingToggle?.currentlyActive
              ? `Deactivate ${pendingToggle.fullName}?`
              : `Reactivate ${pendingToggle?.fullName ?? 'this supervisor'}?`
          }
          description={
            pendingToggle?.currentlyActive
              ? 'They will no longer receive new student assignments or access protected supervisor features, while all historical supervision records remain preserved.'
              : 'They will regain supervisor portal access and eligibility for active internship supervision.'
          }
          confirmLabel={
            pendingToggle?.currentlyActive
              ? 'Confirm deactivation'
              : 'Confirm reactivation'
          }
          tone={pendingToggle?.currentlyActive ? 'destructive' : 'primary'}
          icon="power"
          isLoading={Boolean(pendingToggle && busyId === pendingToggle.supervisorId)}
          onCancel={() => setPendingToggle(null)}
          onConfirm={confirmToggleStatus}
        />
      </div>
    </RoleGuard>
  );
}
