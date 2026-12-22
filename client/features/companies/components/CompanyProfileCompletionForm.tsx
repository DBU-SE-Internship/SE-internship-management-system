'use client';

import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Alert } from '@/components/feedback/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  companyProfileCompletionSchema,
  type CompanyProfileCompletionFormValues,
} from '../schemas/company-profile.schema';
import type {
  CompanyProfileDetail,
  CompleteCompanyProfileDTO,
} from '../types/companies.types';

interface CompanyProfileCompletionFormProps {
  profile: CompanyProfileDetail;
  isSubmitting: boolean;
  onSubmit: (dto: CompleteCompanyProfileDTO) => Promise<CompanyProfileDetail>;
}

const COMPANY_SIZE_OPTIONS = [
  { value: '1-10', label: '1 – 10 employees' },
  { value: '11-50', label: '11 – 50 employees' },
  { value: '51-200', label: '51 – 200 employees' },
  { value: '201-500', label: '201 – 500 employees' },
  { value: '500+', label: '500+ employees' },
];

export function CompanyProfileCompletionForm({
  profile,
  isSubmitting,
  onSubmit,
}: CompanyProfileCompletionFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CompanyProfileCompletionFormValues>({
    resolver: zodResolver(companyProfileCompletionSchema),
    defaultValues: {
      name: profile.name ?? '',
      tinNumber: profile.tinNumber ?? '',
      industrySector: profile.industrySector ?? '',
      city: profile.city ?? '',
      region: profile.region ?? '',
      address: profile.address ?? '',
      website: profile.website ?? '',
      contactEmail: profile.contactEmail ?? profile.representative?.email ?? '',
      contactPhone:
        profile.contactPhone ?? profile.representative?.phoneNumber ?? '',
      description: profile.description ?? '',
      companySize: profile.companySize ?? '',
      repPhoneNumber: profile.representative?.phoneNumber ?? '',
      repJobTitle: profile.representative?.jobTitle ?? '',
      repDepartment: profile.representative?.department ?? '',
    },
  });

  async function onFormSubmit(values: CompanyProfileCompletionFormValues) {
    setServerError(null);
    try {
      const payload: CompleteCompanyProfileDTO = {
        name: values.name.trim(),
        tinNumber: values.tinNumber.trim().toUpperCase(),
        industrySector: values.industrySector.trim(),
        city: values.city.trim(),
        region: values.region.trim(),
        address: values.address.trim(),
        website: values.website.trim(),
        contactEmail: values.contactEmail.trim().toLowerCase(),
        contactPhone: values.contactPhone.trim(),
        ...(values.description.trim()
          ? { description: values.description.trim() }
          : {}),
        ...(values.companySize.trim()
          ? { companySize: values.companySize.trim() }
          : {}),
        ...(values.repPhoneNumber.trim()
          ? { repPhoneNumber: values.repPhoneNumber.trim() }
          : {}),
        ...(values.repJobTitle.trim()
          ? { repJobTitle: values.repJobTitle.trim() }
          : {}),
        ...(values.repDepartment.trim()
          ? { repDepartment: values.repDepartment.trim() }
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
            required information to activate your company profile.
          </p>
        </div>
        <Badge variant="warning">Profile incomplete</Badge>
      </div>

      <div className="px-6 py-6">
        <form onSubmit={handleSubmit(onFormSubmit)} noValidate className="space-y-6">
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
                error={errors.name?.message}
                {...register('name')}
              />
              <Input
                label="TIN / registration number"
                required
                error={errors.tinNumber?.message}
                {...register('tinNumber')}
              />
              <Input
                label="Industry sector"
                required
                error={errors.industrySector?.message}
                {...register('industrySector')}
              />
              <Select
                label="Company size"
                placeholder="Select company size (optional)"
                options={COMPANY_SIZE_OPTIONS}
                error={errors.companySize?.message}
                {...register('companySize')}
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
              <div className="sm:col-span-2">
                <Input
                  label="Address"
                  placeholder="Sub-city, street, building, or office location"
                  required
                  error={errors.address?.message}
                  {...register('address')}
                />
              </div>
              <Input
                label="Website"
                type="url"
                placeholder="https://company.com"
                required
                error={errors.website?.message}
                {...register('website')}
              />
              <Input
                label="Contact email"
                type="email"
                placeholder="internships@company.com"
                required
                error={errors.contactEmail?.message}
                {...register('contactEmail')}
              />
              <Input
                label="Contact phone"
                type="tel"
                placeholder="+251 11 XXX XXXX"
                required
                error={errors.contactPhone?.message}
                {...register('contactPhone')}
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
                error={errors.repPhoneNumber?.message}
                {...register('repPhoneNumber')}
              />
              <Input
                label="Job title / position"
                placeholder="e.g. HR Manager, Engineering Lead"
                error={errors.repJobTitle?.message}
                {...register('repJobTitle')}
              />
              <Input
                label="Department / division"
                placeholder="e.g. Software Engineering"
                error={errors.repDepartment?.message}
                {...register('repDepartment')}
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
