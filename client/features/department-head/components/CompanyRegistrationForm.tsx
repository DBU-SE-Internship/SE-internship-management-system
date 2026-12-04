'use client';

import React, { useState } from 'react';
import type { RegisterCompanyDTO, RegistrationSuccessPayload } from '../types/department-head.types';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/feedback/alert';
import { provisionCompany } from '../api/department-head.api';

// TODO (Task #58): Replace with react-hook-form + zod resolver once packages are installed.
// NOTE: The backend for this form must use a Prisma transaction (Company + User records).

interface CompanyRegistrationFormProps {
  onSuccess: (payload: RegistrationSuccessPayload) => void;
}

interface FormErrors {
  companyName?: string;
  industrySector?: string;
  tinNumber?: string;
  city?: string;
  region?: string;
  specificAddress?: string;
  website?: string;
  companyEmail?: string;
  repFirstName?: string;
  repLastName?: string;
  repEmail?: string;
}

function validateCompanyForm(data: Partial<RegisterCompanyDTO>): FormErrors {
  const errors: FormErrors = {};

  if (!data.companyName?.trim()) errors.companyName = 'Company name is required.';
  if (!data.industrySector?.trim()) errors.industrySector = 'Industry sector is required.';
  if (!data.tinNumber?.trim()) errors.tinNumber = 'TIN / business registration number is required.';
  if (!data.city?.trim()) errors.city = 'City is required.';
  if (!data.region?.trim()) errors.region = 'Region is required.';
  if (!data.specificAddress?.trim()) errors.specificAddress = 'Specific address is required.';
  if (data.website?.trim() && !/^https?:\/\/\S+\.\S+/i.test(data.website.trim())) {
    errors.website = 'Enter a valid website URL, including http:// or https://.';
  }
  if (
    data.companyEmail?.trim() &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.companyEmail.trim())
  ) {
    errors.companyEmail = 'Enter a valid company email address.';
  }
  if (!data.repFirstName?.trim()) {
    errors.repFirstName = "Representative's first name is required.";
  }
  if (!data.repLastName?.trim()) {
    errors.repLastName = "Representative's last name is required.";
  }
  if (!data.repEmail?.trim()) {
    errors.repEmail = "Representative's email is required.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.repEmail)) {
    errors.repEmail = 'Enter a valid email address.';
  }

  return errors;
}

export function CompanyRegistrationForm({ onSuccess }: CompanyRegistrationFormProps) {
  const [form, setForm] = useState<Partial<RegisterCompanyDTO>>({});
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleChange(field: keyof RegisterCompanyDTO, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);

    const validationErrors = validateCompanyForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await provisionCompany(form as RegisterCompanyDTO);
      onSuccess({ stakeholderType: 'COMPANY', result });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Registration failed. Please try again.';
      setServerError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      <div>
        <h2 className="text-base font-semibold text-foreground">Company Registration</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter the company and representative information. Fields marked with{' '}
          <span className="text-destructive">*</span> are required.
        </p>
      </div>

      {serverError && (
        <Alert variant="error" title="Registration failed">
          {serverError}
        </Alert>
      )}

      {/* Company Details */}
      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2">
          Company Information
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Company Name"
            placeholder="e.g. Ethio Telecom"
            required
            value={form.companyName ?? ''}
            onChange={(e) => handleChange('companyName', e.target.value)}
            error={errors.companyName}
          />
          <Input
            label="Industry Sector"
            placeholder="e.g. Telecommunications"
            required
            value={form.industrySector ?? ''}
            onChange={(e) => handleChange('industrySector', e.target.value)}
            error={errors.industrySector}
          />
          <Input
            label="TIN / Business Registration Number"
            required
            value={form.tinNumber ?? ''}
            onChange={(e) => handleChange('tinNumber', e.target.value)}
            error={errors.tinNumber}
          />
          <Input
            label="City"
            required
            value={form.city ?? ''}
            onChange={(e) => handleChange('city', e.target.value)}
            error={errors.city}
          />
          <Input
            label="Region"
            required
            value={form.region ?? ''}
            onChange={(e) => handleChange('region', e.target.value)}
            error={errors.region}
          />
          <div className="sm:col-span-2">
            <Input
              label="Specific Address"
              placeholder="Sub-city, street, building, or office location"
              required
              value={form.specificAddress ?? ''}
              onChange={(e) => handleChange('specificAddress', e.target.value)}
              error={errors.specificAddress}
            />
          </div>
          <Input
            label="Company Website"
            type="url"
            placeholder="https://example.com (optional)"
            value={form.website ?? ''}
            onChange={(e) => handleChange('website', e.target.value)}
            error={errors.website}
          />
          <Input
            label="Company Email"
            type="email"
            placeholder="info@example.com (optional)"
            value={form.companyEmail ?? ''}
            onChange={(e) => handleChange('companyEmail', e.target.value)}
            error={errors.companyEmail}
          />
          <Input
            label="MoU Reference Number"
            placeholder="e.g. DBU-SE-MOU-2026-01 (optional)"
            value={form.mouReferenceNumber ?? ''}
            onChange={(e) => handleChange('mouReferenceNumber', e.target.value)}
          />
        </div>
      </div>

      {/* Representative Details */}
      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2">
          Company Representative
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="First Name"
            placeholder="e.g. Tigist"
            required
            value={form.repFirstName ?? ''}
            onChange={(e) => handleChange('repFirstName', e.target.value)}
            error={errors.repFirstName}
          />
          <Input
            label="Middle Name"
            placeholder="(optional)"
            value={form.repMiddleName ?? ''}
            onChange={(e) => handleChange('repMiddleName', e.target.value)}
          />
          <Input
            label="Last Name"
            placeholder="e.g. Haile"
            required
            value={form.repLastName ?? ''}
            onChange={(e) => handleChange('repLastName', e.target.value)}
            error={errors.repLastName}
          />
          <Input
            label="Email Address"
            type="email"
            placeholder="rep@company.com"
            required
            value={form.repEmail ?? ''}
            onChange={(e) => handleChange('repEmail', e.target.value)}
            error={errors.repEmail}
          />
          <Input
            label="Phone Number"
            type="tel"
            placeholder="+251 9XX XXX XXX (optional)"
            value={form.repPhoneNumber ?? ''}
            onChange={(e) => handleChange('repPhoneNumber', e.target.value)}
          />
          <Input
            label="Job Title"
            placeholder="e.g. HR Manager (optional)"
            value={form.repJobTitle ?? ''}
            onChange={(e) => handleChange('repJobTitle', e.target.value)}
          />
          <Input
            label="Department / Unit"
            placeholder="e.g. Software Engineering (optional)"
            value={form.repDepartment ?? ''}
            onChange={(e) => handleChange('repDepartment', e.target.value)}
          />
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <Button type="submit" variant="primary" isLoading={isSubmitting}>
          Register Company
        </Button>
      </div>
    </form>
  );
}
