'use client';

import React, { useState } from 'react';
import { Alert } from '@/components/feedback/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import type {
  CompanyProfileDetail,
  CompleteCompanyProfileDTO,
} from '../types/companies.types';

interface CompanyProfileCompletionFormProps {
  profile: CompanyProfileDetail;
  isSubmitting: boolean;
  onSubmit: (dto: CompleteCompanyProfileDTO) => Promise<CompanyProfileDetail>;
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

function validateCompletionForm(data: CompleteCompanyProfileDTO): FormErrors {
  const errors: FormErrors = {};

  if (!data.name.trim() || data.name.trim().length < 2) {
    errors.name = 'Company name must be at least 2 characters.';
  }
  if (!data.tinNumber.trim()) {
    errors.tinNumber = 'Commercial registration / TIN number is required.';
  }
  if (!data.industrySector.trim() || data.industrySector.trim().length < 2) {
    errors.industrySector = 'Industry sector is required.';
  }
  if (!data.city.trim() || data.city.trim().length < 2) {
    errors.city = 'City is required.';
  }
  if (!data.region.trim() || data.region.trim().length < 2) {
    errors.region = 'Region is required.';
  }
  if (!data.address.trim() || data.address.trim().length < 2) {
    errors.address = 'Office address is required.';
  }
  if (!data.website.trim() || !/^https?:\/\/\S+\.\S+/i.test(data.website.trim())) {
    errors.website = 'Enter a valid official website URL (including http:// or https://).';
  }
  if (
    !data.contactEmail.trim() ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.contactEmail.trim())
  ) {
    errors.contactEmail = 'Enter a valid company contact email.';
  }
  if (!data.contactPhone.trim() || data.contactPhone.trim().length < 7) {
    errors.contactPhone = 'Contact phone number must be at least 7 characters.';
  }

  return errors;
}

export function CompanyProfileCompletionForm({
  profile,
  isSubmitting,
  onSubmit,
}: CompanyProfileCompletionFormProps) {
  const [form, setForm] = useState<CompleteCompanyProfileDTO>({
    name: profile.name ?? '',
    tinNumber: profile.tinNumber ?? '',
    industrySector: profile.industrySector ?? '',
    city: profile.city ?? '',
    region: profile.region ?? '',
    address: profile.address ?? '',
    website: profile.website ?? '',
    contactEmail: profile.contactEmail ?? profile.representative?.email ?? '',
    contactPhone: profile.contactPhone ?? profile.representative?.phoneNumber ?? '',
    description: profile.description ?? '',
    companySize: profile.companySize ?? '',
    repPhoneNumber: profile.representative?.phoneNumber ?? '',
    repJobTitle: profile.representative?.jobTitle ?? '',
    repDepartment: profile.representative?.department ?? '',
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);

  function handleChange<K extends keyof CompleteCompanyProfileDTO>(
    field: K,
    value: string
  ) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);

    const validationErrors = validateCompletionForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    try {
      const payload: CompleteCompanyProfileDTO = {
        name: form.name.trim(),
        tinNumber: form.tinNumber.trim().toUpperCase(),
        industrySector: form.industrySector.trim(),
        city: form.city.trim(),
        region: form.region.trim(),
        address: form.address.trim(),
        website: form.website.trim(),
        contactEmail: form.contactEmail.trim().toLowerCase(),
        contactPhone: form.contactPhone.trim(),
        ...(form.description?.trim() ? { description: form.description.trim() } : {}),
        ...(form.companySize?.trim() ? { companySize: form.companySize.trim() } : {}),
        ...(form.repPhoneNumber?.trim()
          ? { repPhoneNumber: form.repPhoneNumber.trim() }
          : {}),
        ...(form.repJobTitle?.trim() ? { repJobTitle: form.repJobTitle.trim() } : {}),
        ...(form.repDepartment?.trim()
          ? { repDepartment: form.repDepartment.trim() }
          : {}),
      };
      await onSubmit(payload);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Failed to complete company profile. Please try again.';
      setServerError(message);
    }
  }

  return (
    <section
      aria-labelledby="complete-profile-heading"
      className="rounded-xl border border-border bg-card shadow-sm"
    >
      {/* Blue top accent bar — matches Department Head registration form card */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-xl border-b-4 border-primary px-6 py-5">
        <div>
          <h2
            id="complete-profile-heading"
            className="text-lg font-semibold text-foreground"
          >
            Complete company profile
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Review the details registered by the Department Head and provide any missing
            required information to submit your company for verification.
          </p>
        </div>
        <Badge variant="warning">Profile incomplete</Badge>
      </div>

      <div className="px-6 py-6">
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          <Alert variant="info" title="Verification policy">
            Completing your company profile submits it for Department Head review.
            Internship management features remain locked until both your profile and
            university partnership are verified.
          </Alert>

          {serverError && (
            <Alert variant="error" title="Could not save profile">
              {serverError}
            </Alert>
          )}

          {/* Company Legal & Profile Information */}
          <div className="space-y-4">
            <h3 className="border-b border-border pb-2 text-base font-semibold text-foreground">
              Company information
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Company name"
                required
                value={form.name}
                onChange={(e) => handleChange('name', e.target.value)}
                error={errors.name}
              />
              <Input
                label="TIN / registration number"
                required
                value={form.tinNumber}
                onChange={(e) => handleChange('tinNumber', e.target.value)}
                error={errors.tinNumber}
              />
              <Input
                label="Industry sector"
                required
                value={form.industrySector}
                onChange={(e) => handleChange('industrySector', e.target.value)}
                error={errors.industrySector}
              />
              <Select
                label="Company size"
                placeholder="Select company size (optional)"
                options={COMPANY_SIZE_OPTIONS}
                value={form.companySize ?? ''}
                onChange={(e) => handleChange('companySize', e.target.value)}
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
              <div className="sm:col-span-2">
                <Input
                  label="Address"
                  placeholder="Sub-city, street, building, or office location"
                  required
                  value={form.address}
                  onChange={(e) => handleChange('address', e.target.value)}
                  error={errors.address}
                />
              </div>
              <Input
                label="Website"
                type="url"
                placeholder="https://company.com"
                required
                value={form.website}
                onChange={(e) => handleChange('website', e.target.value)}
                error={errors.website}
              />
              <Input
                label="Contact email"
                type="email"
                placeholder="internships@company.com"
                required
                value={form.contactEmail}
                onChange={(e) => handleChange('contactEmail', e.target.value)}
                error={errors.contactEmail}
              />
              <Input
                label="Contact phone"
                type="tel"
                placeholder="+251 11 XXX XXXX"
                required
                value={form.contactPhone}
                onChange={(e) => handleChange('contactPhone', e.target.value)}
                error={errors.contactPhone}
              />
              <div className="sm:col-span-2 flex flex-col gap-1.5">
                <label
                  htmlFor="company-description"
                  className="text-sm font-medium text-foreground"
                >
                  Company overview
                </label>
                <textarea
                  id="company-description"
                  rows={3}
                  placeholder="Brief overview of your engineering teams, tech stack, and internship environment (optional)"
                  value={form.description ?? ''}
                  onChange={(e) => handleChange('description', e.target.value)}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-transparent focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>
          </div>

          {/* Representative Contact Information */}
          <div className="space-y-4">
            <h3 className="border-b border-border pb-2 text-base font-semibold text-foreground">
              Representative contact details
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Representative name"
                value={profile.representative?.name ?? ''}
                disabled
                hint="Managed by Department Head registration"
              />
              <Input
                label="Official representative email"
                value={profile.representative?.email ?? ''}
                disabled
                hint="Login email cannot be changed here"
              />
              <Input
                label="Representative phone"
                type="tel"
                placeholder="+251 9XX XXX XXX (optional)"
                value={form.repPhoneNumber ?? ''}
                onChange={(e) => handleChange('repPhoneNumber', e.target.value)}
              />
              <Input
                label="Job title / position"
                placeholder="e.g. HR Manager, Engineering Lead"
                value={form.repJobTitle ?? ''}
                onChange={(e) => handleChange('repJobTitle', e.target.value)}
              />
              <Input
                label="Department / division"
                placeholder="e.g. Software Engineering"
                value={form.repDepartment ?? ''}
                onChange={(e) => handleChange('repDepartment', e.target.value)}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-border pt-4">
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              Complete & submit profile
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
}
