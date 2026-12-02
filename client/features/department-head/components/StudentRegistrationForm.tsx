'use client';

import React, { useState } from 'react';
import type { RegisterStudentDTO, RegistrationSuccessPayload } from '../types/department-head.types';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/feedback/alert';

// TODO (Task #56): Replace with react-hook-form + zod resolver once packages are installed.
// TODO (Task #59): Replace stubSubmit with real API call via useProvisionStudent hook.

const ACADEMIC_YEAR_OPTIONS = [
  { value: '1', label: 'Year 1' },
  { value: '2', label: 'Year 2' },
  { value: '3', label: 'Year 3' },
  { value: '4', label: 'Year 4' },
];

interface StudentRegistrationFormProps {
  onSuccess: (payload: RegistrationSuccessPayload) => void;
}

interface FormErrors {
  name?: string;
  email?: string;
  identifier?: string;
  academicYear?: string;
  batch?: string;
  cgpa?: string;
}

function validateStudentForm(data: Partial<RegisterStudentDTO>): FormErrors {
  const errors: FormErrors = {};

  if (!data.name?.trim()) errors.name = 'Full name is required.';
  if (!data.email?.trim()) {
    errors.email = 'Email address is required.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (!data.identifier?.trim()) {
    errors.identifier = 'Student ID is required.';
  } else if (!/^[A-Z]{2,4}\/\d{4}\/\d{2,4}$/.test(data.identifier.toUpperCase())) {
    errors.identifier = 'Use format UGR/1234/14.';
  }
  if (!data.academicYear) errors.academicYear = 'Academic year is required.';
  if (!data.batch?.trim()) errors.batch = 'Batch is required.';
  if (data.cgpa === undefined || data.cgpa === null || isNaN(Number(data.cgpa))) {
    errors.cgpa = 'CGPA is required.';
  } else if (Number(data.cgpa) < 0 || Number(data.cgpa) > 4) {
    errors.cgpa = 'CGPA must be between 0.00 and 4.00.';
  }

  return errors;
}

export function StudentRegistrationForm({ onSuccess }: StudentRegistrationFormProps) {
  const [form, setForm] = useState<Partial<RegisterStudentDTO>>({});
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleChange(field: keyof RegisterStudentDTO, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    // Clear field error on change
    if (errors[field as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);

    const validationErrors = validateStudentForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      // ── STUB: Replace with real API call in Task #59 ──────────────────────
      // const result = await provisionStudent(form as RegisterStudentDTO);
      await new Promise((r) => setTimeout(r, 800)); // simulate latency
      const stubResult = {
        id: 'stub-id-001',
        name: form.name!,
        email: form.email!,
        identifier: form.identifier!.toUpperCase(),
        role: 'STUDENT',
        status: 'PENDING_PASSWORD_CHANGE',
        portalType: 'INSIDER',
        createdAt: new Date().toISOString(),
      };
      // ─────────────────────────────────────────────────────────────────────

      onSuccess({ stakeholderType: 'STUDENT', result: stubResult });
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
        <h2 className="text-base font-semibold text-foreground">Student Registration</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter the student's information. Fields marked with{' '}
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
          placeholder="e.g. Abebe Kebede"
          required
          value={form.name ?? ''}
          onChange={(e) => handleChange('name', e.target.value)}
          error={errors.name}
        />
        <Input
          label="Email Address"
          type="email"
          placeholder="student@dbu.edu.et"
          required
          value={form.email ?? ''}
          onChange={(e) => handleChange('email', e.target.value)}
          error={errors.email}
        />
        <Input
          label="Student ID"
          placeholder="e.g. UGR/1234/14"
          required
          value={form.identifier ?? ''}
          onChange={(e) => handleChange('identifier', e.target.value)}
          hint="Format: UGR/1234/14"
          error={errors.identifier}
        />
        <Input
          label="Phone Number"
          type="tel"
          placeholder="+251 9XX XXX XXX (optional)"
          value={form.phoneNumber ?? ''}
          onChange={(e) => handleChange('phoneNumber', e.target.value)}
        />
        <Select
          label="Academic Year"
          required
          options={ACADEMIC_YEAR_OPTIONS}
          placeholder="Select year"
          value={form.academicYear ?? ''}
          onChange={(e) => handleChange('academicYear', e.target.value)}
          error={errors.academicYear}
        />
        <Input
          label="Batch"
          placeholder="e.g. 2021"
          required
          value={form.batch ?? ''}
          onChange={(e) => handleChange('batch', e.target.value)}
          error={errors.batch}
        />
        <Input
          label="CGPA"
          type="number"
          placeholder="e.g. 3.75"
          min={0}
          max={4}
          step={0.01}
          required
          value={form.cgpa ?? ''}
          onChange={(e) => handleChange('cgpa', e.target.value)}
          error={errors.cgpa}
          hint="Scale: 0.00 – 4.00"
        />
      </div>

      <div className="flex justify-end pt-2">
        <Button type="submit" variant="primary" isLoading={isSubmitting}>
          Register Student
        </Button>
      </div>
    </form>
  );
}
