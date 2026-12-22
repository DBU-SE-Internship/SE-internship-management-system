'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useStudentCompanies } from '../hooks/useStudentCompanies';
import type {
  AvailableCompanyCapacityItem,
  SubmitApplicationPayload,
} from '../types/student.types';
import { ApplicationSubmitModal } from './ApplicationSubmitModal';
import { CompanyCapacityCard } from './CompanyCapacityCard';
import { CompanyFiltersBar } from './CompanyFiltersBar';
import { MyApplicationsPanel } from './MyApplicationsPanel';
import { SubmittedApplicationsTable } from './SubmittedApplicationsTable';

type ActiveTab = 'browse' | 'applications';

export function AvailableCompaniesView() {
  const router = useRouter();
  const {
    companies,
    pagination,
    filters,
    filterOptions,
    eligibility,
    eligibilityError,
    applications,
    totalApplicationsCount,
    usedPriorities,
    applicationStatusFilter,
    isLoading,
    isApplicationsLoading,
    isSubmitting,
    withdrawingId,
    errorMessage,
    applicationsError,
    updateFilters,
    resetFilters,
    changeApplicationStatusFilter,
    submitApplication,
    withdrawApplication,
    refresh,
  } = useStudentCompanies();

  const [activeTab, setActiveTab] = useState<ActiveTab>('browse');
  const [expandedCapacityId, setExpandedCapacityId] = useState<string | null>(null);
  const [selectedCompany, setSelectedCompany] =
    useState<AvailableCompanyCapacityItem | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const canBrowseOpportunities =
    eligibility?.applicationCycle.canAccessOpportunities === true;
  const visibleTab = canBrowseOpportunities ? activeTab : 'applications';

  const handleApplicationSubmit = async (payload: SubmitApplicationPayload) => {
    const created = await submitApplication(payload);
    setSelectedCompany(null);
    setSuccessBanner(
      `Your priority #${created.priority} application to ${created.companyName} (${created.academicYear}) has been submitted for Department Head matching.`
    );
  };

  const handleApplicationWithdraw = async (applicationId: string) => {
    const updated = await withdrawApplication(applicationId);
    setSuccessBanner(
      `Your application to ${updated.companyName} has been withdrawn.`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Internship Companies &amp; Applications
          </h1>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-border bg-card p-1">
          {canBrowseOpportunities && (
            <Button
              size="sm"
              variant={activeTab === 'browse' ? 'primary' : 'ghost'}
              onClick={() => setActiveTab('browse')}
            >
              Browse Companies
            </Button>
          )}
          <Button
            size="sm"
            variant={visibleTab === 'applications' ? 'primary' : 'ghost'}
            onClick={() => {
              if (eligibility?.hasActivePlacement) {
                router.push('/student/placement#submitted-applications');
                return;
              }
              setActiveTab('applications');
            }}
          >
            <span>My Applications</span>
            <Badge
              variant={activeTab === 'applications' ? 'secondary' : 'outline'}
            >
              {totalApplicationsCount}
            </Badge>
          </Button>
        </div>
      </div>

      {eligibilityError && (
        <EmptyState
          title="Opportunity access could not be checked"
          description={eligibilityError}
          action={
            <Button variant="outline" onClick={refresh}>
              Retry
            </Button>
          }
        />
      )}

      {successBanner && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-lg border border-primary/30 bg-primary-light px-4 py-3 text-sm text-primary"
        >
          <span>{successBanner}</span>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setSuccessBanner(null)}
          >
            Dismiss
          </Button>
        </div>
      )}

      {visibleTab === 'applications' ? (
        eligibility?.hasActivePlacement ? (
          <SubmittedApplicationsTable
            applications={applications}
            headerAction={
              <Link href="/student/placement">
                <Button size="sm" variant="outline">
                  Check My Placement
                </Button>
              </Link>
            }
          />
        ) : (
          <MyApplicationsPanel
            applications={applications}
            statusFilter={applicationStatusFilter}
            isLoading={isApplicationsLoading}
            withdrawingId={withdrawingId}
            errorMessage={applicationsError}
            onStatusFilterChange={changeApplicationStatusFilter}
            onWithdraw={handleApplicationWithdraw}
            onRetry={refresh}
            onBrowseCompanies={() => setActiveTab('browse')}
          />
        )
      ) : eligibility?.hasActivePlacement ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              title="You already have an assigned placement and application is closed."
              action={
                <Link href="/student/placement">
                  <Button size="sm" variant="outline">
                    Check My Placement
                  </Button>
                </Link>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <>
          <CompanyFiltersBar
            filters={filters}
            options={filterOptions}
            onFilterChange={updateFilters}
            onReset={resetFilters}
          />

          {isLoading ? (
            <PageLoader message="Loading approved internship opportunities..." />
          ) : errorMessage ? (
            <EmptyState
              title="Could not load companies"
              description={errorMessage}
              action={
                <Button variant="outline" onClick={refresh}>
                  Retry
                </Button>
              }
            />
          ) : companies.length === 0 ? (
            <EmptyState
              title="No matching internship capacities"
              description="No approved partner companies with available slots match your current search or filters."
              action={
                <Button variant="outline" onClick={resetFilters}>
                  Reset Search &amp; Filters
                </Button>
              }
            />
          ) : (
            <>
              <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card shadow-sm">
                {companies.map((company) => (
                  <CompanyCapacityCard
                    key={company.capacityId}
                    company={company}
                    canApply={Boolean(eligibility?.canApply)}
                    studentCgpa={eligibility?.cgpa ?? null}
                    isExpanded={expandedCapacityId === company.capacityId}
                    onToggleDetails={() =>
                      setExpandedCapacityId((current) =>
                        current === company.capacityId ? null : company.capacityId
                      )
                    }
                    onSelectApply={(item) => {
                      setSuccessBanner(null);
                      setSelectedCompany(item);
                    }}
                  />
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <p className="text-xs text-muted-foreground">
                  Showing page {pagination.page} of {pagination.totalPages} ({pagination.totalItems} approved opportunities)
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!pagination.hasPrevPage}
                    onClick={() => updateFilters({ page: pagination.page - 1 })}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!pagination.hasNextPage}
                    onClick={() => updateFilters({ page: pagination.page + 1 })}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </>
      )}

      {selectedCompany && eligibility && canBrowseOpportunities && (
        <ApplicationSubmitModal
          company={selectedCompany}
          eligibility={eligibility}
          usedPriorities={usedPriorities}
          isSubmitting={isSubmitting}
          onClose={() => setSelectedCompany(null)}
          onSubmit={handleApplicationSubmit}
        />
      )}
    </div>
  );
}
