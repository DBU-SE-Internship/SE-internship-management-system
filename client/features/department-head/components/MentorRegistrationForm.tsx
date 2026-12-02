'use client';

import React, { useState } from 'react';
import type { RegisterMentorDTO, RegistrationSuccessPayload } from '../types/department-head.types';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/feedback/alert';

// TODO (Task #57): Replace with react-hook-form + zod resolver once packages are installed.
// TODO (Task #59): Replace stubSubmit with real API call via useProvisionMentor hook.

interface MentorRegistrationFormProps {
  onSuccess: (payload: RegistrationSuccessPayload) => void;
}

interface FormErrors {
  name?: string;
  email?: string;
  identifier?: string;
}

function validateMentorForm(data: Partial<RegisterMentorDTO>): FormErrors {
  const errors: FormErrors = {};

  if (!data.name?.trim()) errors.name = 'Full name is required.';
  if (!data.email?.trim()) {
    errors.email = 'Email address is required.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (!data.identifier?.trim()) {
    errors.identifier = 'Staff ID is required.';
  }

  return errors;
}

export function MentorRegistrationForm({ onSuccess }: MentorRegistrationFormProps) {
  const [form, setForm] = useState<Partial<RegisterMentorDTO>>({});
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleChange(field: keyof RegisterMentorDTO, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);

    const validationErrors = validateMentorForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      // ── STUB: Replace with real API call in Task #59 ──────────────────────
      // const result = await provisionMentor(form as RegisterMentorDTO);
      await new Promise((r) => setTimeout(r, 800));
      const stubResult = {
        id: 'stub-id-002',
        name: form.name!,
        email: form.email!,
        identifier: form.identifier!,
        role: 'MENTOR',
        status: 'PENDING_PASSWORD_CHANGE',
        portalType: 'INSIDER',
        createdAt: new Date().toISOString(),
      };
      // ─────────────────────────────────────────────────────────────────────

      onSuccess({ stakeholderType: 'MENTOR', result: stubResult });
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
        <h2 className="text-base font-semibold text-foreground">Academic Mentor Registration</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter the mentor's information. Fields marked with{' '}
          <span className="text-destructive">*</span> are required.
        </p>
      </div>

      {serverError && (
        <Alert variant="error" title="Registration failed">
          {serverError}
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Full Name"
          placeholder="e.g. Dr. Girma Alemu"
          required
          value={form.name ?? ''}
          onChange={(e) => handleChange('name', e.target.value)}
          error={errors.name}
        />
        <Input
          label="Email Address"
          type="email"
          placeholder="mentor@dbu.edu.et"
          required
          value={form.email ?? ''}
          onChange={(e) => handleChange('email', e.target.value)}
          error={errors.email}
        />
        <Input
          label="Staff ID"
          placeholder="e.g. DBU-STAFF-0042"
          required
          value={form.identifier ?? ''}
          onChange={(e) => handleChange('identifier', e.target.value)}
          hint="Unique faculty staff identifier"
          error={errors.identifier}
        />
        <Input
          label="Phone Number"
          type="tel"
          placeholder="+251 9XX XXX XXX (optional)"
          value={form.phoneNumber ?? ''}
          onChange={(e) => handleChange('phoneNumber', e.target.value)}
        />
      </div>

      <div className="flex justify-end pt-2">
        <Button type="submit" variant="primary" isLoading={isSubmitting}>
          Register Mentor
        </Button>
      </div>
    </form>
  );
}
