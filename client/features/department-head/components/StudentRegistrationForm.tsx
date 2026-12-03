'use client';

import React, { useState } from 'react';
import type {
  RegisterStudentDTO,
  RegistrationSuccessPayload,
  StudentDepartment,
  StudentEnrollmentStatus,
  StudentGender,
  StudentProgram,
} from '../types/department-head.types';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/feedback/alert';

// TODO (Task #56): Replace with react-hook-form + zod resolver once packages are installed.
// TODO (Task #59): Replace stubSubmit with real API call via useProvisionStudent hook.

const GENDER_OPTIONS = [
  { value: 'MALE',   label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
];

const DEPARTMENT_OPTIONS = [
  { value: 'SE', label: 'Software Engineering' },
];

const PROGRAM_OPTIONS = [
  { value: 'REGULAR',   label: 'Regular' },
  { value: 'EXTENSION', label: 'Extension' },
];

const ENROLLMENT_STATUS_OPTIONS = [
  { value: 'ACTIVE',     label: 'Active' },
  { value: 'INACTIVE',   label: 'Inactive' },
  { value: 'GRADUATED',  label: 'Graduated' },
  { value: 'SUSPENDED',  label: 'Suspended' },
  { value: 'WITHDRAWN',  label: 'Withdrawn' },
];

interface StudentRegistrationFormProps {
  onSuccess: (payload: RegistrationSuccessPayload) => void;
}

interface FormErrors {
  studentId?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  department?: string;
  program?: string;
  batch?: string;
  enrollmentStatus?: string;
}

function validateStudentForm(data: Partial<RegisterStudentDTO>): FormErrors {
  const errors: FormErrors = {};

  if (!data.studentId?.trim()) {
    errors.studentId = 'Student ID is required.';
  } else if (!/^DBU\d{7}$/.test(data.studentId.trim())) {
    errors.studentId = 'Use format DBU1601321 (DBU + 7 digits).';
  }

  if (!data.firstName?.trim()) errors.firstName = 'First name is required.';
  if (!data.lastName?.trim())  errors.lastName  = 'Last name is required.';

  if (!data.email?.trim()) {
    errors.email = 'Email address is required.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!data.department) errors.department = 'Department is required.';
  if (!data.program)    errors.program    = 'Program is required.';

  if (!data.batch?.trim()) {
    errors.batch = 'Batch is required.';
  } else if (!/^\d{4}$/.test(data.batch.trim())) {
    errors.batch = 'Enter a 4-digit year, e.g. 2015.';
  }

  if (!data.enrollmentStatus) errors.enrollmentStatus = 'Enrollment status is required.';

  return errors;
}

export function StudentRegistrationForm({ onSuccess }: StudentRegistrationFormProps) {
  const [form, setForm] = useState<Partial<RegisterStudentDTO>>({});
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleChange(field: keyof RegisterStudentDTO, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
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
      await new Promise((r) => setTimeout(r, 800));
      const stubResult = {
        id: 'stub-id-001',
        name: `${form.firstName} ${form.middleName ? form.middleName + ' ' : ''}${form.lastName}`.trim(),
        email: form.email!,
        identifier: form.studentId!.toUpperCase(),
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
          Enter the student&apos;s information. Fields marked with{' '}
          <span className="text-destructive">*</span> are required.
        </p>
      </div>

      {serverError && (
        <Alert variant="error" title="Registration failed">
          {serverError}
        </Alert>
      )}

      {/* ── Identity ── */}
      <div className="flex flex-col gap-3">
        <h3 className="border-b border-border pb-2 text-sm font-semibold text-foreground">
          Identity
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Student ID"
            placeholder="e.g. DBU1601321"
            required
            value={form.studentId ?? ''}
            onChange={(e) => handleChange('studentId', e.target.value)}
            hint="Format: DBU followed by 7 digits"
            error={errors.studentId}
          />
          <Select
            label="Gender"
            options={GENDER_OPTIONS}
            placeholder="Select gender (optional)"
            value={form.gender ?? ''}
            onChange={(e) => handleChange('gender', e.target.value as StudentGender)}
          />
          <Input
            label="First Name"
            placeholder="e.g. Abebe"
            required
            value={form.firstName ?? ''}
            onChange={(e) => handleChange('firstName', e.target.value)}
            error={errors.firstName}
          />
          <Input
            label="Middle Name"
            placeholder="e.g. Kebede (optional)"
            value={form.middleName ?? ''}
            onChange={(e) => handleChange('middleName', e.target.value)}
          />
          <Input
            label="Last Name"
            placeholder="e.g. Tadesse"
            required
            value={form.lastName ?? ''}
            onChange={(e) => handleChange('lastName', e.target.value)}
            error={errors.lastName}
          />
        </div>
      </div>

      {/* ── Contact ── */}
      <div className="flex flex-col gap-3">
        <h3 className="border-b border-border pb-2 text-sm font-semibold text-foreground">
          Contact
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
            label="Phone Number"
            type="tel"
            placeholder="+251 9XX XXX XXX (optional)"
            value={form.phoneNumber ?? ''}
            onChange={(e) => handleChange('phoneNumber', e.target.value)}
          />
        </div>
      </div>

      {/* ── Academic ── */}
      <div className="flex flex-col gap-3">
        <h3 className="border-b border-border pb-2 text-sm font-semibold text-foreground">
          Academic Details
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Department"
            required
            options={DEPARTMENT_OPTIONS}
            placeholder="Select department"
            value={form.department ?? ''}
            onChange={(e) => handleChange('department', e.target.value as StudentDepartment)}
            error={errors.department}
          />
          <Select
            label="Program"
            required
            options={PROGRAM_OPTIONS}
            placeholder="Select program"
            value={form.program ?? ''}
            onChange={(e) => handleChange('program', e.target.value as StudentProgram)}
            error={errors.program}
          />
          <Input
            label="Batch"
            placeholder="e.g. 2015"
            required
            value={form.batch ?? ''}
            onChange={(e) => handleChange('batch', e.target.value)}
            hint="4-digit admission year"
            error={errors.batch}
          />
          <Select
            label="Enrollment Status"
            required
            options={ENROLLMENT_STATUS_OPTIONS}
            placeholder="Select status"
            value={form.enrollmentStatus ?? ''}
            onChange={(e) => handleChange('enrollmentStatus', e.target.value as StudentEnrollmentStatus)}
            error={errors.enrollmentStatus}
          />
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <Button type="submit" variant="primary" isLoading={isSubmitting}>
          Register Student
        </Button>
      </div>
    </form>
  );
}
