'use client';

import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import type {
  RegistrationSuccessPayload,
  StudentGender,
} from '../types/department-head.types';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/feedback/alert';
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

interface StudentRegistrationFormProps {
  onSuccess: (payload: RegistrationSuccessPayload) => void;
}

export function StudentRegistrationForm({ onSuccess }: StudentRegistrationFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<StudentFormValues>({
    resolver: zodResolver(registerStudentSchema),
    defaultValues: {
      studentId: '',
      firstName: '',
      middleName: '',
      lastName: '',
      gender: '',
      email: '',
      phoneNumber: '',
      department: 'SE',
      program: 'REGULAR',
      batch: '',
      enrollmentStatus: 'ACTIVE',
    },
  });

  async function onSubmit(values: StudentFormValues) {
    setServerError(null);
    try {
      const result = await provisionStudent({
        studentId: values.studentId.toUpperCase(),
        firstName: values.firstName,
        middleName: values.middleName || undefined,
        lastName: values.lastName,
        gender: values.gender ? (values.gender as StudentGender) : undefined,
        email: values.email.toLowerCase(),
        phoneNumber: values.phoneNumber || undefined,
        department: values.department,
        program: values.program,
        batch: values.batch,
        enrollmentStatus: values.enrollmentStatus,
      });
      onSuccess({ stakeholderType: 'STUDENT', result });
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

      {serverError && (
        <Alert variant="error" title="Registration failed">
          {serverError}
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Student ID"
          placeholder="e.g. DBU1601321"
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
          placeholder="e.g. Abebe"
          required
          error={errors.firstName?.message}
          {...register('firstName')}
        />
        <Input
          label="Middle Name"
          placeholder="e.g. Bikila (optional)"
          error={errors.middleName?.message}
          {...register('middleName')}
        />
        <Input
          label="Last Name"
          placeholder="e.g. Kebede"
          required
          error={errors.lastName?.message}
          {...register('lastName')}
        />
        <Select
          label="Gender"
          options={GENDER_OPTIONS}
          placeholder="Select gender (optional)"
          error={errors.gender?.message}
          {...register('gender')}
        />
        <Input
          label="Phone Number"
          type="tel"
          placeholder="+251 9XX XXX XXX (optional)"
          error={errors.phoneNumber?.message}
          {...register('phoneNumber')}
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
        <Input
          label="Batch"
          placeholder="e.g. 2015"
          required
          hint="4-digit entry year (e.g. 2015)"
          error={errors.batch?.message}
          {...register('batch')}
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

      <div className="flex justify-end pt-2">
        <Button type="submit" variant="primary" isLoading={isSubmitting}>
          Register Student
        </Button>
      </div>
    </form>
  );
}
