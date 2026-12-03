'use client';

import React, { useState } from 'react';
import type { RegisterMentorDTO, RegistrationSuccessPayload, MentorTitle } from '../types/department-head.types';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/feedback/alert';
import { provisionMentor } from '../api/department-head.api';

// TODO (Task #57): Replace with react-hook-form + zod resolver once packages are installed.

const TITLE_OPTIONS = [
  { value: 'Dr',   label: 'Dr.' },
  { value: 'Prof', label: 'Prof.' },
  { value: 'Mr',   label: 'Mr.' },
  { value: 'Ms',   label: 'Ms.' },
  { value: 'Mrs',  label: 'Mrs.' },
];

interface MentorRegistrationFormProps {
  onSuccess: (payload: RegistrationSuccessPayload) => void;
}

interface FormErrors {
  title?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
}

function validateMentorForm(data: Partial<RegisterMentorDTO>): FormErrors {
  const errors: FormErrors = {};

  if (!data.title) errors.title = 'Title is required.';
  if (!data.firstName?.trim()) errors.firstName = 'First name is required.';
  if (!data.lastName?.trim())  errors.lastName  = 'Last name is required.';

  if (!data.email?.trim()) {
    errors.email = 'Email address is required.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    errors.email = 'Enter a valid email address.';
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
      const result = await provisionMentor(form as RegisterMentorDTO);
      onSuccess({ stakeholderType: 'MENTOR', result });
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
          Enter the mentor&apos;s information. Fields marked with{' '}
          <span className="text-destructive">*</span> are required.
        </p>
      </div>

      {serverError && (
        <Alert variant="error" title="Registration failed">
          {serverError}
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Select
          label="Title"
          required
          options={TITLE_OPTIONS}
          placeholder="Select title"
          value={form.title ?? ''}
          onChange={(e) => handleChange('title', e.target.value as MentorTitle)}
          error={errors.title}
        />
        <Input
          label="First Name"
          placeholder="e.g. Girma"
          required
          value={form.firstName ?? ''}
          onChange={(e) => handleChange('firstName', e.target.value)}
          error={errors.firstName}
        />
        <Input
          label="Middle Name"
          placeholder="e.g. Alemu (optional)"
          value={form.middleName ?? ''}
          onChange={(e) => handleChange('middleName', e.target.value)}
        />
        <Input
          label="Last Name"
          placeholder="e.g. Tesfaye"
          required
          value={form.lastName ?? ''}
          onChange={(e) => handleChange('lastName', e.target.value)}
          error={errors.lastName}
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
