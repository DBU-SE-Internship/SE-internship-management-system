'use client';

import React, { useState } from 'react';
import type { RegisterCompanyDTO, RegistrationSuccessPayload } from '../types/department-head.types';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/feedback/alert';

// TODO (Task #58): Replace with react-hook-form + zod resolver once packages are installed.
// TODO (Task #59): Replace stubSubmit with real API call via useProvisionCompany hook.
// NOTE: The backend for this form must use a Prisma transaction (Company + User records).

interface CompanyRegistrationFormProps {
  onSuccess: (payload: RegistrationSuccessPayload) => void;
}

interface FormErrors {
  companyName?: string;
  industrySector?: string;
  address?: string;
  repName?: string;
  repEmail?: string;
  repIdentifier?: string;
}

function validateCompanyForm(data: Partial<RegisterCompanyDTO>): FormErrors {
  const errors: FormErrors = {};

  if (!data.companyName?.trim()) errors.companyName = 'Company name is required.';
  if (!data.industrySector?.trim()) errors.industrySector = 'Industry sector is required.';
  if (!data.address?.trim()) errors.address = 'Address is required.';
  if (!data.repName?.trim()) errors.repName = "Representative's full name is required.";
  if (!data.repEmail?.trim()) {
    errors.repEmail = "Representative's email is required.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.repEmail)) {
    errors.repEmail = 'Enter a valid email address.';
  }
  if (!data.repIdentifier?.trim()) {
    errors.repIdentifier = 'Representative identifier (Corporate ID) is required.';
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
      // ── STUB: Replace with real API call in Task #59 ──────────────────────
      // const result = await provisionCompany(form as RegisterCompanyDTO);
      await new Promise((r) => setTimeout(r, 800));
      const stubResult = {
        company: {
          id: 'stub-company-001',
          name: form.companyName!,
          industrySector: form.industrySector!,
          address: form.address!,
        },
        representative: {
          id: 'stub-rep-001',
          name: form.repName!,
          email: form.repEmail!,
          identifier: form.repIdentifier!,
          role: 'COMPANY_REP',
          status: 'PENDING_PASSWORD_CHANGE',
          portalType: 'OUTSIDER',
          createdAt: new Date().toISOString(),
        },
      };
      // ─────────────────────────────────────────────────────────────────────

      onSuccess({ stakeholderType: 'COMPANY', result: stubResult });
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
          <div className="sm:col-span-2">
            <Input
              label="Address"
              placeholder="e.g. Addis Ababa, Bole Sub-City"
              required
              value={form.address ?? ''}
              onChange={(e) => handleChange('address', e.target.value)}
              error={errors.address}
            />
          </div>
        </div>
      </div>

      {/* Representative Details */}
      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2">
          Company Representative
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Full Name"
            placeholder="e.g. Tigist Haile"
            required
            value={form.repName ?? ''}
            onChange={(e) => handleChange('repName', e.target.value)}
            error={errors.repName}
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
            label="Corporate ID"
            placeholder="e.g. ET-EMP-00123"
            required
            value={form.repIdentifier ?? ''}
            onChange={(e) => handleChange('repIdentifier', e.target.value)}
            hint="Unique company-issued identifier"
            error={errors.repIdentifier}
          />
          <Input
            label="Phone Number"
            type="tel"
            placeholder="+251 9XX XXX XXX (optional)"
            value={form.repPhoneNumber ?? ''}
            onChange={(e) => handleChange('repPhoneNumber', e.target.value)}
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
