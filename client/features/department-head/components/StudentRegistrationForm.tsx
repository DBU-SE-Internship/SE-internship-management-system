'use client';

import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import type {
  RegistrationSuccessPayload,
  StudentGender,
} from '../types/department-head.types';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/feedback/alert';
import { BatchYearPicker } from './BatchYearPicker';
import {
  InlineRegistrationBanner,
  RegisterMoreToggle,
} from './BulkRegistrationControls';
import { provisionStudent } from '../api/department-head.api';
import {
  registerStudentSchema,
  type StudentFormValues,
} from '../schemas/registration.schema';

const GENDER_OPTIONS = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
];

const DEPARTMENT_OPTIONS = [
  { value: 'SE', label: 'Software Engineering' },
];

const PROGRAM_OPTIONS = [
  { value: 'REGULAR', label: 'Regular' },
  { value: 'EXTENSION', label: 'Extension' },
];

const ENROLLMENT_STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
  { value: 'GRADUATED', label: 'Graduated' },
  { value: 'SUSPENDED', label: 'Suspended' },
  { value: 'WITHDRAWN', label: 'Withdrawn' },
];

const CURRENT_YEAR = new Date().getFullYear();

interface StudentRegistrationFormProps {
  onSuccess: (payload: RegistrationSuccessPayload) => void;
}

export function StudentRegistrationForm({ onSuccess }: StudentRegistrationFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [registerMore, setRegisterMore] = useState(false);
  const [lastCreated, setLastCreated] = useState<RegistrationSuccessPayload | null>(null);

  const {
    control,
    register,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<StudentFormValues>({
    resolver: zodResolver(registerStudentSchema),
    defaultValues: {
      studentId: '',
      firstName: '',
      middleName: '',
      lastName: '',
      gender: '' as unknown as StudentFormValues['gender'],
      email: '',
      phoneNumber: '',
      department: 'SE',
      program: 'REGULAR',
      batch: String(CURRENT_YEAR),
      enrollmentStatus: 'ACTIVE',
      cgpa: '',
    },
  });

  const phoneField = register('phoneNumber');

  async function onSubmit(values: StudentFormValues) {
    setServerError(null);
    try {
      const result = await provisionStudent({
        studentId: values.studentId.toUpperCase(),
        firstName: values.firstName,
        middleName: values.middleName,
        lastName: values.lastName,
        gender: values.gender as StudentGender,
        email: values.email.toLowerCase(),
        phoneNumber: values.phoneNumber || undefined,
        department: values.department,
        program: values.program,
        batch: values.batch,
        enrollmentStatus: values.enrollmentStatus,
        cgpa: Number(values.cgpa),
      });
      const payload: RegistrationSuccessPayload = { stakeholderType: 'STUDENT', result };
      if (registerMore) {
        setLastCreated(payload);
        reset({
          studentId: '',
          firstName: '',
          middleName: '',
          lastName: '',
          gender: '' as unknown as StudentFormValues['gender'],
          email: '',
          phoneNumber: '',
          cgpa: '',
          department: values.department,
          program: values.program,
          batch: values.batch,
          enrollmentStatus: values.enrollmentStatus,
        });
        setFocus('studentId');
      } else {
        onSuccess(payload);
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Registration failed. Please try again.';
      setServerError(message);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-6">
      <div>
        <h2 className="text-base font-semibold text-foreground">Student Registration</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter the student&apos;s information. Fields marked with{' '}
          <span className="text-destructive">*</span> are required.
        </p>
      </div>

      {lastCreated && (
        <InlineRegistrationBanner
          payload={lastCreated}
          onDismiss={() => setLastCreated(null)}
        />
      )}

      {serverError && (
        <Alert variant="error" title="Registration failed">
          {serverError}
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Student ID"
          placeholder="DBU1601321"
          required
          hint="Format: DBU followed by 7 digits"
          error={errors.studentId?.message}
          {...register('studentId')}
        />
        <Input
          label="Email Address"
          type="email"
          placeholder="student@dbu.edu.et"
          required
          error={errors.email?.message}
          {...register('email')}
        />
        <Input
          label="First Name"
          placeholder="Abebe"
          required
          error={errors.firstName?.message}
          {...register('firstName')}
        />
        <Input
          label="Middle Name"
          placeholder="Bikila"
          required
          error={errors.middleName?.message}
          {...register('middleName')}
        />
        <Input
          label="Last Name"
          placeholder="Kebede"
          required
          error={errors.lastName?.message}
          {...register('lastName')}
        />
        <Select
          label="Gender"
          required
          options={GENDER_OPTIONS}
          placeholder="Select gender"
          error={errors.gender?.message}
          {...register('gender')}
        />
        <Input
          label="Phone Number"
          type="tel"
          inputMode="tel"
          maxLength={13}
          placeholder="+2519... (optional)"
          hint="Optional. Valid formats: +2519..., +2517..., 09..., or 07..."
          error={errors.phoneNumber?.message}
          {...phoneField}
          onChange={(e) => {
            const raw = e.target.value;
            const sanitized = raw.startsWith('+')
              ? '+' + raw.slice(1).replace(/\D/g, '')
              : raw.replace(/\D/g, '');
            e.target.value = sanitized;
            void phoneField.onChange(e);
          }}
        />
        <Input
          label="CGPA"
          type="number"
          step="0.01"
          min={0}
          max={4}
          inputMode="decimal"
          placeholder="3.50"
          hint="Scale: 0.00 to 4.00"
          required
          error={errors.cgpa?.message}
          onKeyDown={(e) => {
            if (['e', 'E', '+', '-'].includes(e.key)) {
              e.preventDefault();
            }
          }}
          {...register('cgpa')}
        />
        <Select
          label="Department"
          required
          options={DEPARTMENT_OPTIONS}
          placeholder="Select department"
          error={errors.department?.message}
          {...register('department')}
        />
        <Select
          label="Program"
          required
          options={PROGRAM_OPTIONS}
          placeholder="Select program"
          error={errors.program?.message}
          {...register('program')}
        />
        <Controller
          control={control}
          name="batch"
          render={({ field }) => (
            <BatchYearPicker
              label="Batch"
              required
              value={field.value}
              onChange={field.onChange}
              error={errors.batch?.message}
            />
          )}
        />
        <Select
          label="Enrollment Status"
          required
          options={ENROLLMENT_STATUS_OPTIONS}
          placeholder="Select status"
          error={errors.enrollmentStatus?.message}
          {...register('enrollmentStatus')}
        />
      </div>

      <div className="flex flex-col gap-4 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
        <RegisterMoreToggle
          checked={registerMore}
          onChange={setRegisterMore}
          description="Keep department, program, batch, and enrollment status for the next student"
        />
        <Button type="submit" variant="primary" isLoading={isSubmitting}>
          Register Student
        </Button>
      </div>
    </form>
  );
}
