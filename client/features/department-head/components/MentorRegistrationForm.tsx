'use client';

import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import type { RegistrationSuccessPayload } from '../types/department-head.types';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/feedback/alert';
import { provisionMentor } from '../api/department-head.api';
import {
  registerMentorSchema,
  type MentorFormValues,
} from '../schemas/registration.schema';

const TITLE_OPTIONS = [
  { value: 'Dr', label: 'Dr.' },
  { value: 'Prof', label: 'Prof.' },
  { value: 'Mr', label: 'Mr.' },
  { value: 'Ms', label: 'Ms.' },
  { value: 'Mrs', label: 'Mrs.' },
];

interface MentorRegistrationFormProps {
  onSuccess: (payload: RegistrationSuccessPayload) => void;
}

export function MentorRegistrationForm({ onSuccess }: MentorRegistrationFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<MentorFormValues>({
    resolver: zodResolver(registerMentorSchema),
    defaultValues: {
      title: 'Mr',
      firstName: '',
      middleName: '',
      lastName: '',
      email: '',
      phoneNumber: '',
    },
  });

  async function onSubmit(values: MentorFormValues) {
    setServerError(null);
    try {
      const result = await provisionMentor({
        title: values.title,
        firstName: values.firstName,
        middleName: values.middleName || undefined,
        lastName: values.lastName,
        email: values.email.toLowerCase(),
        phoneNumber: values.phoneNumber || undefined,
      });
      onSuccess({ stakeholderType: 'MENTOR', result });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Registration failed. Please try again.';
      setServerError(message);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-6">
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
          error={errors.title?.message}
          {...register('title')}
        />
        <Input
          label="First Name"
          placeholder="e.g. Girma"
          required
          error={errors.firstName?.message}
          {...register('firstName')}
        />
        <Input
          label="Middle Name"
          placeholder="e.g. Tadesse (optional)"
          error={errors.middleName?.message}
          {...register('middleName')}
        />
        <Input
          label="Last Name"
          placeholder="e.g. Alemu"
          required
          error={errors.lastName?.message}
          {...register('lastName')}
        />
        <Input
          label="Email Address"
          type="email"
          placeholder="mentor@dbu.edu.et"
          required
          error={errors.email?.message}
          {...register('email')}
        />
        <Input
          label="Phone Number"
          type="tel"
          placeholder="+251 9XX XXX XXX (optional)"
          error={errors.phoneNumber?.message}
          {...register('phoneNumber')}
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
