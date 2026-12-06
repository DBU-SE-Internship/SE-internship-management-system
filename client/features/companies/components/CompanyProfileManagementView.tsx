'use client';

import React, { useState } from 'react';
import { Alert } from '@/components/feedback/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import type {
  CompanyProfileDetail,
  UpdateCompanyProfileDTO,
} from '../types/companies.types';

interface CompanyProfileManagementViewProps {
  profile: CompanyProfileDetail;
  isSubmitting: boolean;
  onUpdate: (dto: UpdateCompanyProfileDTO) => Promise<CompanyProfileDetail>;
}

interface FormState {
  name: string;
  tinNumber: string;
  industrySector: string;
  city: string;
  region: string;
  address: string;
  website: string;
  contactEmail: string;
  contactPhone: string;
  description: string;
  companySize: string;
  repPhoneNumber: string;
  repJobTitle: string;
  repDepartment: string;
}

interface FormErrors {
  name?: string;
  tinNumber?: string;
  industrySector?: string;
  city?: string;
  region?: string;
  address?: string;
  website?: string;
  contactEmail?: string;
  contactPhone?: string;
}

const COMPANY_SIZE_OPTIONS = [
  { value: '1-10', label: '1 – 10 employees' },
  { value: '11-50', label: '11 – 50 employees' },
  { value: '51-200', label: '51 – 200 employees' },
  { value: '201-500', label: '201 – 500 employees' },
  { value: '500+', label: '500+ employees' },
];

function buildInitialState(profile: CompanyProfileDetail): FormState {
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

function validateForm(data: FormState): FormErrors {
  const errors: FormErrors = {};

  if (!data.name.trim() || data.name.trim().length < 2) {
    errors.name = 'Company name must have at least 2 characters.';
  }
  if (!data.tinNumber.trim()) {
    errors.tinNumber = 'TIN / registration number cannot be empty.';
  }
  if (!data.industrySector.trim() || data.industrySector.trim().length < 2) {
    errors.industrySector = 'Industry sector must have at least 2 characters.';
  }
  if (!data.city.trim() || data.city.trim().length < 2) {
    errors.city = 'City is required.';
  }
  if (!data.region.trim() || data.region.trim().length < 2) {
    errors.region = 'Region is required.';
  }
  if (!data.address.trim() || data.address.trim().length < 2) {
    errors.address = 'Address must have at least 2 characters.';
  }
  if (data.website.trim() && !/^https?:\/\/\S+\.\S+/i.test(data.website.trim())) {
    errors.website = 'Enter a valid website URL including https://.';
  }
  if (
    data.contactEmail.trim() &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.contactEmail.trim())
  ) {
    errors.contactEmail = 'Enter a valid contact email.';
  }
  if (data.contactPhone.trim() && data.contactPhone.trim().length < 7) {
    errors.contactPhone = 'Contact phone must be at least 7 characters.';
  }

  return errors;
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
  const [form, setForm] = useState<FormState>(() => buildInitialState(profile));
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  function startEditing() {
    setForm(buildInitialState(profile));
    setErrors({});
    setServerError(null);
    setSuccessMessage(null);
    setIsEditing(true);
  }

  function cancelEditing() {
    setForm(buildInitialState(profile));
    setErrors({});
    setServerError(null);
    setIsEditing(false);
  }

  function handleChange(field: keyof FormState, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);
    setSuccessMessage(null);

    const validationErrors = validateForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const dto: UpdateCompanyProfileDTO = {};
    if (form.name.trim() !== (profile.name ?? '')) dto.name = form.name.trim();
    if (form.tinNumber.trim().toUpperCase() !== (profile.tinNumber ?? '')) {
      dto.tinNumber = form.tinNumber.trim().toUpperCase();
    }
    if (form.industrySector.trim() !== (profile.industrySector ?? '')) {
      dto.industrySector = form.industrySector.trim();
    }
    if (form.city.trim() !== (profile.city ?? '')) dto.city = form.city.trim();
    if (form.region.trim() !== (profile.region ?? '')) dto.region = form.region.trim();
    if (form.address.trim() !== (profile.address ?? '')) {
      dto.address = form.address.trim();
    }
    if (form.website.trim() && form.website.trim() !== (profile.website ?? '')) {
      dto.website = form.website.trim();
    }
    if (
      form.contactEmail.trim() &&
      form.contactEmail.trim().toLowerCase() !== (profile.contactEmail ?? '')
    ) {
      dto.contactEmail = form.contactEmail.trim().toLowerCase();
    }
    if (
      form.contactPhone.trim() &&
      form.contactPhone.trim() !== (profile.contactPhone ?? '')
    ) {
      dto.contactPhone = form.contactPhone.trim();
    }
    if (
      form.description.trim() &&
      form.description.trim() !== (profile.description ?? '')
    ) {
      dto.description = form.description.trim();
    }
    if (
      form.companySize.trim() &&
      form.companySize.trim() !== (profile.companySize ?? '')
    ) {
      dto.companySize = form.companySize.trim();
    }
    if (
      form.repPhoneNumber.trim() &&
      form.repPhoneNumber.trim() !== (profile.representative?.phoneNumber ?? '')
    ) {
      dto.repPhoneNumber = form.repPhoneNumber.trim();
    }
    if (
      form.repJobTitle.trim() &&
      form.repJobTitle.trim() !== (profile.representative?.jobTitle ?? '')
    ) {
      dto.repJobTitle = form.repJobTitle.trim();
    }
    if (
      form.repDepartment.trim() &&
      form.repDepartment.trim() !== (profile.representative?.department ?? '')
    ) {
      dto.repDepartment = form.repDepartment.trim();
    }

    if (Object.keys(dto).length === 0) {
      setIsEditing(false);
      return;
    }

    try {
      const updated = await onUpdate(dto);
      setIsEditing(false);
      const triggeredReverification =
        profile.verificationStatus === 'VERIFIED' &&
        updated.verificationStatus === 'PENDING_VERIFICATION';
      setSuccessMessage(
        triggeredReverification
          ? 'Profile updated. Because core company identity fields changed, your profile has been queued for Department Head re-verification.'
          : 'Company profile updated successfully.'
      );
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
        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
          {profile.verificationStatus === 'VERIFIED' && (
            <Alert variant="warning" title="Re-verification policy">
              Updating core legal details (Company name, TIN / registration number, or
              Industry sector) resets verification status to{' '}
              <strong>Pending verification</strong> until reviewed by the Department Head.
            </Alert>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Company name"
              required
              value={form.name}
              onChange={(e) => handleChange('name', e.target.value)}
              error={errors.name}
            />
            <Input
              label="Industry sector"
              required
              value={form.industrySector}
              onChange={(e) => handleChange('industrySector', e.target.value)}
              error={errors.industrySector}
            />
            <Input
              label="TIN / registration number"
              required
              value={form.tinNumber}
              onChange={(e) => handleChange('tinNumber', e.target.value)}
              error={errors.tinNumber}
            />
            <Select
              label="Company size"
              placeholder="Select company size (optional)"
              options={COMPANY_SIZE_OPTIONS}
              value={form.companySize}
              onChange={(e) => handleChange('companySize', e.target.value)}
            />
            <Input
              label="Address"
              required
              value={form.address}
              onChange={(e) => handleChange('address', e.target.value)}
              error={errors.address}
            />
            <Input
              label="City"
              required
              value={form.city}
              onChange={(e) => handleChange('city', e.target.value)}
              error={errors.city}
            />
            <Input
              label="Region"
              required
              value={form.region}
              onChange={(e) => handleChange('region', e.target.value)}
              error={errors.region}
            />
            <Input
              label="Website"
              type="url"
              placeholder="https://example.com"
              value={form.website}
              onChange={(e) => handleChange('website', e.target.value)}
              error={errors.website}
            />
            <Input
              label="Contact email"
              type="email"
              value={form.contactEmail}
              onChange={(e) => handleChange('contactEmail', e.target.value)}
              error={errors.contactEmail}
            />
            <Input
              label="Contact phone"
              type="tel"
              value={form.contactPhone}
              onChange={(e) => handleChange('contactPhone', e.target.value)}
              error={errors.contactPhone}
            />
            <Input
              label="Representative phone"
              type="tel"
              value={form.repPhoneNumber}
              onChange={(e) => handleChange('repPhoneNumber', e.target.value)}
            />
            <Input
              label="Representative job title"
              value={form.repJobTitle}
              onChange={(e) => handleChange('repJobTitle', e.target.value)}
            />
            <Input
              label="Representative department"
              value={form.repDepartment}
              onChange={(e) => handleChange('repDepartment', e.target.value)}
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
                value={form.description}
                onChange={(e) => handleChange('description', e.target.value)}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-transparent focus:outline-none focus:ring-2 focus:ring-ring"
              />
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
