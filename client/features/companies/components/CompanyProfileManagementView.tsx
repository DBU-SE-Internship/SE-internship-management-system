'use client';

import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Alert } from '@/components/feedback/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  companyProfileUpdateSchema,
  type CompanyProfileUpdateFormValues,
} from '../schemas/company-profile.schema';
import type {
  CompanyProfileDetail,
  UpdateCompanyProfileDTO,
} from '../types/companies.types';

interface CompanyProfileManagementViewProps {
  profile: CompanyProfileDetail;
  isSubmitting: boolean;
  onUpdate: (dto: UpdateCompanyProfileDTO) => Promise<CompanyProfileDetail>;
}

const COMPANY_SIZE_OPTIONS = [
  { value: '1-10', label: '1 – 10 employees' },
  { value: '11-50', label: '11 – 50 employees' },
  { value: '51-200', label: '51 – 200 employees' },
  { value: '201-500', label: '201 – 500 employees' },
  { value: '500+', label: '500+ employees' },
];

function buildInitialState(
  profile: CompanyProfileDetail
): CompanyProfileUpdateFormValues {
  return {
    name: profile.name ?? '',
    tinNumber: profile.tinNumber ?? '',
    industrySector: profile.industrySector ?? '',
    city: profile.city ?? '',
    region: profile.region ?? '',
    address: profile.address ?? '',
    website: profile.website ?? '',
    contactEmail: profile.contactEmail ?? '',
    contactPhone: profile.contactPhone ?? '',
    description: profile.description ?? '',
    companySize: profile.companySize ?? '',
    repPhoneNumber: profile.representative?.phoneNumber ?? '',
    repJobTitle: profile.representative?.jobTitle ?? '',
    repDepartment: profile.representative?.department ?? '',
  };
}

function displayValue(value: string | null | undefined): string {
  return value?.trim() || 'Not provided';
}

export function CompanyProfileManagementView({
  profile,
  isSubmitting,
  onUpdate,
}: CompanyProfileManagementViewProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CompanyProfileUpdateFormValues>({
    resolver: zodResolver(companyProfileUpdateSchema),
    defaultValues: buildInitialState(profile),
  });

  function startEditing() {
    reset(buildInitialState(profile));
    setServerError(null);
    setSuccessMessage(null);
    setIsEditing(true);
  }

  function cancelEditing() {
    reset(buildInitialState(profile));
    setServerError(null);
    setIsEditing(false);
  }

  async function onFormSubmit(values: CompanyProfileUpdateFormValues) {
    setServerError(null);
    setSuccessMessage(null);

    const dto: UpdateCompanyProfileDTO = {};
    if (values.name.trim() !== (profile.name ?? '')) {
      dto.name = values.name.trim();
    }
    if (values.tinNumber.trim().toUpperCase() !== (profile.tinNumber ?? '')) {
      dto.tinNumber = values.tinNumber.trim().toUpperCase();
    }
    if (values.industrySector.trim() !== (profile.industrySector ?? '')) {
      dto.industrySector = values.industrySector.trim();
    }
    if (values.city.trim() !== (profile.city ?? '')) {
      dto.city = values.city.trim();
    }
    if (values.region.trim() !== (profile.region ?? '')) {
      dto.region = values.region.trim();
    }
    if (values.address.trim() !== (profile.address ?? '')) {
      dto.address = values.address.trim();
    }
    if (values.website.trim() && values.website.trim() !== (profile.website ?? '')) {
      dto.website = values.website.trim();
    }
    if (
      values.contactEmail.trim() &&
      values.contactEmail.trim().toLowerCase() !== (profile.contactEmail ?? '')
    ) {
      dto.contactEmail = values.contactEmail.trim().toLowerCase();
    }
    if (
      values.contactPhone.trim() &&
      values.contactPhone.trim() !== (profile.contactPhone ?? '')
    ) {
      dto.contactPhone = values.contactPhone.trim();
    }
    if (
      values.description.trim() &&
      values.description.trim() !== (profile.description ?? '')
    ) {
      dto.description = values.description.trim();
    }
    if (
      values.companySize.trim() &&
      values.companySize.trim() !== (profile.companySize ?? '')
    ) {
      dto.companySize = values.companySize.trim();
    }
    if (
      values.repPhoneNumber.trim() &&
      values.repPhoneNumber.trim() !== (profile.representative?.phoneNumber ?? '')
    ) {
      dto.repPhoneNumber = values.repPhoneNumber.trim();
    }
    if (
      values.repJobTitle.trim() &&
      values.repJobTitle.trim() !== (profile.representative?.jobTitle ?? '')
    ) {
      dto.repJobTitle = values.repJobTitle.trim();
    }
    if (
      values.repDepartment.trim() &&
      values.repDepartment.trim() !== (profile.representative?.department ?? '')
    ) {
      dto.repDepartment = values.repDepartment.trim();
    }

    if (Object.keys(dto).length === 0) {
      setIsEditing(false);
      return;
    }

    try {
      await onUpdate(dto);
      setIsEditing(false);
      setSuccessMessage('Company profile updated successfully.');
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Failed to update company profile. Please try again.';
      setServerError(message);
    }
  }

  return (
    <section
      aria-labelledby="company-profile-heading"
      className="rounded-xl border border-border bg-card p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="company-profile-heading"
          className="text-lg font-semibold text-foreground"
        >
          Company information
        </h2>
        {!isEditing && (
          <Button size="sm" variant="outline" onClick={startEditing}>
            Edit profile
          </Button>
        )}
      </div>

      {successMessage && (
        <Alert className="mt-4" variant="success" title="Company profile updated">
          {successMessage}
        </Alert>
      )}

      {serverError && (
        <Alert className="mt-4" variant="error" title="Company profile update failed">
          {serverError}
        </Alert>
      )}

      {!isEditing ? (
        <div className="space-y-6">
          <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Contact person
              </dt>
              <dd className="mt-1 text-sm text-foreground">
                {displayValue(profile.representative?.name)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Contact email
              </dt>
              <dd className="mt-1 break-words text-sm text-foreground">
                {displayValue(profile.contactEmail)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Phone
              </dt>
              <dd className="mt-1 text-sm text-foreground">
                {displayValue(profile.contactPhone)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Industry sector
              </dt>
              <dd className="mt-1 text-sm text-foreground">
                {displayValue(profile.industrySector)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                TIN / registration number
              </dt>
              <dd className="mt-1 text-sm text-foreground">
                {displayValue(profile.tinNumber)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Company size
              </dt>
              <dd className="mt-1 text-sm text-foreground">
                {displayValue(profile.companySize)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Address
              </dt>
              <dd className="mt-1 text-sm text-foreground">
                {displayValue(profile.address)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                City / region
              </dt>
              <dd className="mt-1 text-sm text-foreground">
                {[profile.city, profile.region].filter(Boolean).join(', ') ||
                  'Not provided'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Website
              </dt>
              <dd className="mt-1 break-words text-sm text-foreground">
                {displayValue(profile.website)}
              </dd>
            </div>
          </dl>

          {profile.description && (
            <div className="border-t border-border pt-5">
              <h3 className="text-sm font-semibold text-foreground">Company overview</h3>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                {profile.description}
              </p>
            </div>
          )}

          {profile.representative && (
            <div className="border-t border-border pt-5">
              <h3 className="text-sm font-semibold text-foreground">
                Assigned representative
              </h3>
              <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Full name
                  </dt>
                  <dd className="mt-1 text-sm text-foreground">
                    {displayValue(profile.representative.name)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Official email
                  </dt>
                  <dd className="mt-1 break-words text-sm text-foreground">
                    {displayValue(profile.representative.email)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Phone number
                  </dt>
                  <dd className="mt-1 text-sm text-foreground">
                    {displayValue(profile.representative.phoneNumber)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Job title
                  </dt>
                  <dd className="mt-1 text-sm text-foreground">
                    {displayValue(profile.representative.jobTitle)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Department
                  </dt>
                  <dd className="mt-1 text-sm text-foreground">
                    {displayValue(profile.representative.department)}
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit(onFormSubmit)} noValidate className="mt-5 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Company name"
              required
              error={errors.name?.message}
              {...register('name')}
            />
            <Input
              label="Industry sector"
              required
              error={errors.industrySector?.message}
              {...register('industrySector')}
            />
            <Input
              label="TIN / registration number"
              required
              error={errors.tinNumber?.message}
              {...register('tinNumber')}
            />
            <Select
              label="Company size"
              placeholder="Select company size (optional)"
              options={COMPANY_SIZE_OPTIONS}
              error={errors.companySize?.message}
              {...register('companySize')}
            />
            <Input
              label="Address"
              required
              error={errors.address?.message}
              {...register('address')}
            />
            <Input
              label="City"
              required
              error={errors.city?.message}
              {...register('city')}
            />
            <Input
              label="Region"
              required
              error={errors.region?.message}
              {...register('region')}
            />
            <Input
              label="Website"
              type="url"
              placeholder="https://example.com"
              error={errors.website?.message}
              {...register('website')}
            />
            <Input
              label="Contact email"
              type="email"
              error={errors.contactEmail?.message}
              {...register('contactEmail')}
            />
            <Input
              label="Contact phone"
              type="tel"
              error={errors.contactPhone?.message}
              {...register('contactPhone')}
            />
            <Input
              label="Representative phone"
              type="tel"
              error={errors.repPhoneNumber?.message}
              {...register('repPhoneNumber')}
            />
            <Input
              label="Representative job title"
              error={errors.repJobTitle?.message}
              {...register('repJobTitle')}
            />
            <Input
              label="Representative department"
              error={errors.repDepartment?.message}
              {...register('repDepartment')}
            />
            <div className="sm:col-span-2 flex flex-col gap-1.5">
              <label
                htmlFor="edit-company-description"
                className="text-sm font-medium text-foreground"
              >
                Company overview
              </label>
              <textarea
                id="edit-company-description"
                rows={4}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-transparent focus:outline-none focus:ring-2 focus:ring-ring"
                {...register('description')}
              />
              {errors.description?.message && (
                <p className="text-xs text-destructive" role="alert">
                  {errors.description.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={cancelEditing}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              Save profile
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
