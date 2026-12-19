'use client';

import { useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { requestPasswordReset } from '@/features/auth';
import {
  updateManagedCompanyProfile,
  updateManagedCompanyStatus,
} from '../api/company-management.api';
import { useManagedCompany } from '../hooks/useCompanyManagement';
import { DepartmentHeadBackLink } from './DepartmentHeadBackLink';
import type {
  CompanyStatus,
  InternshipOpportunityStatus,
  UpdateCompanyProfilePayload,
} from '../types/company-management.types';

interface CompanyDetailsPageProps {
  companyId: string;
}

const OPPORTUNITY_STATUS_OPTIONS = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'SUBMITTED', label: 'Submitted' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REVISION_REQUESTED', label: 'Revision requested' },
  { value: 'CLOSED', label: 'Closed' },
];

function statusBadgeVariant(status: CompanyStatus | InternshipOpportunityStatus) {
  if (status === 'ACTIVE') return 'success';
  if (status === 'SUSPENDED' || status === 'EXPIRED' || status === 'CLOSED') return 'warning';
  if (status === 'DRAFT') return 'outline';
  if (status === 'PENDING' || status === 'SUBMITTED' || status === 'REVISION_REQUESTED') {
    return 'secondary';
  }
  return 'secondary';
}

function statusLabel(status: CompanyStatus | InternshipOpportunityStatus): string {
  if (status === 'APPROVED') return 'Active (approved)';
  return status.replaceAll('_', ' ').toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase());
}

function displayValue(value: string | null | undefined): string {
  return value?.trim() || 'Not provided';
}

function formatDeadline(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Not provided' : date.toLocaleDateString();
}

type CompanyProfileErrors = Partial<Record<keyof UpdateCompanyProfilePayload, string>>;

function validateCompanyProfile(
  profile: UpdateCompanyProfilePayload
): CompanyProfileErrors {
  const errors: CompanyProfileErrors = {};
  if (profile.name.trim().length < 2) errors.name = 'Company name must have at least 2 characters.';
  if (profile.industrySector.trim().length < 2) {
    errors.industrySector = 'Industry sector must have at least 2 characters.';
  }
  if (profile.address.trim().length < 2) errors.address = 'Address must have at least 2 characters.';
  if (profile.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.contactEmail)) {
    errors.contactEmail = 'Enter a valid contact email.';
  }
  if (profile.website) {
    try {
      new URL(profile.website);
    } catch {
      errors.website = 'Enter a valid website URL including https://.';
    }
  }
  return errors;
}

export function CompanyDetailsPage({ companyId }: CompanyDetailsPageProps) {
  const { company, isLoading, errorMessage, refresh } = useManagedCompany(companyId);
  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isUpdatingCompany, setIsUpdatingCompany] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [statusSuccess, setStatusSuccess] = useState<string | null>(null);
  const [passwordResetError, setPasswordResetError] = useState<string | null>(null);
  const [passwordResetSuccess, setPasswordResetSuccess] = useState<string | null>(null);
  const [isRequestingPasswordReset, setIsRequestingPasswordReset] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState<UpdateCompanyProfilePayload | null>(null);
  const [profileErrors, setProfileErrors] = useState<CompanyProfileErrors>({});
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const academicYears = useMemo(
    () => [...new Set(company?.opportunities.map((item) => item.academicYear) ?? [])].sort(),
    [company]
  );
  const opportunities = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();
    return (company?.opportunities ?? []).filter((opportunity) => {
      const matchesTitle = opportunity.title.toLocaleLowerCase().includes(normalizedSearch);
      const matchesYear =
        yearFilter === 'ALL' || opportunity.academicYear === yearFilter;
      const matchesStatus =
        statusFilter === 'ALL' || opportunity.status === statusFilter;
      return matchesTitle && matchesYear && matchesStatus;
    });
  }, [company, search, statusFilter, yearFilter]);

  async function toggleCompanyStatus() {
    if (!company) return;
    const nextStatus = company.partnershipStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    const action = nextStatus === 'ACTIVE' ? 'activate' : 'suspend';
    if (!window.confirm(`Are you sure you want to ${action} ${company.name}?`)) return;

    setStatusError(null);
    setStatusSuccess(null);
    setIsUpdatingCompany(true);
    try {
      await updateManagedCompanyStatus(company.id, nextStatus);
      setStatusSuccess(`${company.name} is now ${nextStatus.toLowerCase()}.`);
      refresh();
    } catch (error: unknown) {
      setStatusError(
        error instanceof Error ? error.message : 'Unable to update company status.'
      );
    } finally {
      setIsUpdatingCompany(false);
    }
  }

  async function requestRepresentativePasswordReset() {
    if (!company?.representativeEmail) return;
    if (
      !window.confirm(
        `Send password reset instructions to ${company.representativeEmail}?`
      )
    ) {
      return;
    }

    setPasswordResetError(null);
    setPasswordResetSuccess(null);
    setIsRequestingPasswordReset(true);
    try {
      await requestPasswordReset(company.representativeEmail);
      setPasswordResetSuccess(
        `If an account exists for ${company.representativeEmail}, password reset instructions will be sent.`
      );
    } catch (error: unknown) {
      setPasswordResetError(
        error instanceof Error
          ? error.message
          : 'Unable to request password reset instructions.'
      );
    } finally {
      setIsRequestingPasswordReset(false);
    }
  }

  function startProfileEdit() {
    if (!company) return;
    setProfileForm({
      name: company.name,
      industrySector: company.industrySector,
      tinNumber: company.tinNumber,
      address: company.address,
      city: company.city,
      region: company.region,
      website: company.website,
      contactEmail: company.contactEmail,
      contactPhone: company.contactPhone,
    });
    setProfileErrors({});
    setProfileError(null);
    setProfileSuccess(null);
    setIsEditingProfile(true);
  }

  function updateProfileField(field: keyof UpdateCompanyProfilePayload, value: string) {
    setProfileForm((current) => (current ? { ...current, [field]: value } : current));
    setProfileErrors((current) => ({ ...current, [field]: undefined }));
  }

  function cancelProfileEdit() {
    setIsEditingProfile(false);
    setProfileForm(null);
    setProfileErrors({});
    setProfileError(null);
  }

  async function saveCompanyProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!company || !profileForm) return;

    const normalizedProfile: UpdateCompanyProfilePayload = {
      name: profileForm.name.trim(),
      industrySector: profileForm.industrySector.trim(),
      tinNumber: profileForm.tinNumber?.trim() || null,
      address: profileForm.address.trim(),
      city: profileForm.city?.trim() || null,
      region: profileForm.region?.trim() || null,
      website: profileForm.website?.trim() || null,
      contactEmail: profileForm.contactEmail?.trim() || null,
      contactPhone: profileForm.contactPhone?.trim() || null,
    };
    const validationErrors = validateCompanyProfile(normalizedProfile);
    setProfileErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setProfileError(null);
    setProfileSuccess(null);
    setIsSavingProfile(true);
    try {
      await updateManagedCompanyProfile(company.id, normalizedProfile);
      setProfileSuccess('Company profile updated successfully.');
      setIsEditingProfile(false);
      setProfileForm(null);
      refresh();
    } catch (error: unknown) {
      setProfileError(
        error instanceof Error ? error.message : 'Unable to update the company profile.'
      );
    } finally {
      setIsSavingProfile(false);
    }
  }

  if (isLoading) {
    return <PageLoader message="Loading company details..." />;
  }

  if (errorMessage || !company) {
    return (
      <div className="space-y-4">
        <DepartmentHeadBackLink
          href="/department-head/companies"
          label="companies"
        />
        <Alert variant="error" title="Could not load this company">
          <p>{errorMessage ?? 'The requested company was not found.'}</p>
          <Button className="mt-3" size="sm" variant="outline" onClick={refresh}>
            Retry
          </Button>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <DepartmentHeadBackLink
          href="/department-head/companies"
          label="companies"
        />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {company.name}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Company profile and its internship opportunities.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Representative account:{' '}
              {company.representativeEmail ?? 'No representative account found'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={statusBadgeVariant(company.partnershipStatus)}>
              {statusLabel(company.partnershipStatus)}
            </Badge>
            <Button
              size="sm"
              variant={company.partnershipStatus === 'ACTIVE' ? 'destructive' : 'outline'}
              isLoading={isUpdatingCompany}
              onClick={() => void toggleCompanyStatus()}
            >
              {company.partnershipStatus === 'ACTIVE' ? 'Suspend company' : 'Activate company'}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!company.representativeEmail || isRequestingPasswordReset}
              isLoading={isRequestingPasswordReset}
              title={
                company.representativeEmail
                  ? undefined
                  : 'A representative account is not associated with this company.'
              }
              onClick={() => void requestRepresentativePasswordReset()}
            >
              Reset representative password
            </Button>
          </div>
        </div>
      </div>

      {statusError && (
        <Alert variant="error" title="Company status update failed">
          {statusError}
        </Alert>
      )}
      {statusSuccess && (
        <Alert variant="success" title="Company status updated">
          {statusSuccess}
        </Alert>
      )}
      {passwordResetError && (
        <Alert variant="error" title="Password reset request failed">
          {passwordResetError}
        </Alert>
      )}
      {passwordResetSuccess && (
        <Alert variant="success" title="Password reset requested">
          {passwordResetSuccess}
        </Alert>
      )}

      <section aria-labelledby="company-information-heading" className="rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="company-information-heading"
            className="text-lg font-semibold text-foreground"
          >
            Company information
          </h2>
          {!isEditingProfile && (
            <Button size="sm" variant="outline" onClick={startProfileEdit}>
              Edit profile
            </Button>
          )}
        </div>
        {profileError && (
          <Alert className="mt-4" variant="error" title="Company profile update failed">
            {profileError}
          </Alert>
        )}
        {profileSuccess && (
          <Alert className="mt-4" variant="success" title="Company profile updated">
            {profileSuccess}
          </Alert>
        )}
        {isEditingProfile && profileForm ? (
          <form onSubmit={saveCompanyProfile} className="mt-5 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Company name"
                required
                value={profileForm.name}
                onChange={(event) => updateProfileField('name', event.target.value)}
                error={profileErrors.name}
              />
              <Input
                label="Industry sector"
                required
                value={profileForm.industrySector}
                onChange={(event) => updateProfileField('industrySector', event.target.value)}
                error={profileErrors.industrySector}
              />
              <Input
                label="TIN / registration number"
                value={profileForm.tinNumber ?? ''}
                onChange={(event) => updateProfileField('tinNumber', event.target.value)}
                error={profileErrors.tinNumber}
              />
              <Input
                label="Address"
                required
                value={profileForm.address}
                onChange={(event) => updateProfileField('address', event.target.value)}
                error={profileErrors.address}
              />
              <Input
                label="City"
                value={profileForm.city ?? ''}
                onChange={(event) => updateProfileField('city', event.target.value)}
                error={profileErrors.city}
              />
              <Input
                label="Region"
                value={profileForm.region ?? ''}
                onChange={(event) => updateProfileField('region', event.target.value)}
                error={profileErrors.region}
              />
              <Input
                label="Website"
                type="url"
                placeholder="https://example.com"
                value={profileForm.website ?? ''}
                onChange={(event) => updateProfileField('website', event.target.value)}
                error={profileErrors.website}
              />
              <Input
                label="Contact email"
                type="email"
                value={profileForm.contactEmail ?? ''}
                onChange={(event) => updateProfileField('contactEmail', event.target.value)}
                error={profileErrors.contactEmail}
              />
              <Input
                label="Contact phone"
                type="tel"
                value={profileForm.contactPhone ?? ''}
                onChange={(event) => updateProfileField('contactPhone', event.target.value)}
                error={profileErrors.contactPhone}
              />
              <div>
                <p className="text-sm font-medium text-foreground">Contact person</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  {displayValue(company.contactPerson)} (linked representative account)
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-3 border-t border-border pt-4">
              <Button type="button" variant="outline" onClick={cancelProfileEdit}>
                Cancel
              </Button>
              <Button type="submit" isLoading={isSavingProfile}>
                Save profile
              </Button>
            </div>
          </form>
        ) : (
        <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Contact person</dt>
            <dd className="mt-1 text-sm text-foreground">{displayValue(company.contactPerson)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Contact email</dt>
            <dd className="mt-1 break-words text-sm text-foreground">{displayValue(company.contactEmail)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Phone</dt>
            <dd className="mt-1 text-sm text-foreground">{displayValue(company.contactPhone)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Industry sector</dt>
            <dd className="mt-1 text-sm text-foreground">{displayValue(company.industrySector)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">TIN / registration number</dt>
            <dd className="mt-1 text-sm text-foreground">{displayValue(company.tinNumber)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Address</dt>
            <dd className="mt-1 text-sm text-foreground">{displayValue(company.address)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">City / region</dt>
            <dd className="mt-1 text-sm text-foreground">
              {[company.city, company.region].filter(Boolean).join(', ') || 'Not provided'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Website</dt>
            <dd className="mt-1 break-words text-sm text-foreground">{displayValue(company.website)}</dd>
          </div>
        </dl>
        )}
      </section>

      <section aria-labelledby="opportunities-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="opportunities-heading" className="text-lg font-semibold text-foreground">
              Internship opportunities
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Opportunities associated with {company.name}.
            </p>
          </div>
          <Link
            className={buttonVariants({ variant: 'primary' })}
            href={`/department-head/companies/${encodeURIComponent(company.id)}/opportunities/new`}
          >
            Create opportunity
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Search opportunities"
            placeholder="Search by title"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Select
            label="Academic year"
            value={yearFilter}
            onChange={(event) => setYearFilter(event.target.value)}
            options={[
              { value: 'ALL', label: 'All academic years' },
              ...academicYears.map((year) => ({ value: year, label: year })),
            ]}
          />
          <Select
            label="Opportunity status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            options={OPPORTUNITY_STATUS_OPTIONS}
          />
        </div>

        {opportunities.length === 0 ? (
          <EmptyState
            title={company.opportunities.length === 0 ? 'No opportunities yet' : 'No matching opportunities'}
            description={
              company.opportunities.length === 0
                ? 'Create an opportunity to associate it with this company.'
                : 'Try changing the search or filters.'
            }
            action={
              company.opportunities.length > 0 ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch('');
                    setYearFilter('ALL');
                    setStatusFilter('ALL');
                  }}
                >
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Title / field</th>
                  <th scope="col" className="px-4 py-3 font-medium">Academic year</th>
                  <th scope="col" className="px-4 py-3 font-medium">Capacity</th>
                  <th scope="col" className="px-4 py-3 font-medium">Deadline</th>
                  <th scope="col" className="px-4 py-3 font-medium">Duration / location</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  <th scope="col" className="px-4 py-3 font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {opportunities.map((opportunity) => (
                  <tr key={opportunity.id}>
                    <td className="px-4 py-4">
                      <p className="font-medium text-foreground">{opportunity.title}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {opportunity.availablePositions.length > 0
                          ? opportunity.availablePositions.join(', ')
                          : opportunity.specialization}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-muted-foreground">{opportunity.academicYear}</td>
                    <td className="px-4 py-4 text-muted-foreground">
                      {opportunity.remainingSlots} available / {opportunity.capacity} total
                    </td>
                    <td className="px-4 py-4 text-muted-foreground">
                      {formatDeadline(opportunity.applicationDeadline)}
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-foreground">{opportunity.duration}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{opportunity.location}</p>
                    </td>
                    <td className="px-4 py-4">
                      <Badge variant={statusBadgeVariant(opportunity.status)}>
                        {statusLabel(opportunity.status)}
                      </Badge>
                    </td>
                    <td className="px-4 py-4">
                      <Link
                        className={buttonVariants({ variant: 'outline', size: 'sm' })}
                        href={`/department-head/companies/${encodeURIComponent(company.id)}/opportunities/${encodeURIComponent(opportunity.id)}`}
                      >
                        View details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
