'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Alert } from '@/components/feedback/alert';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { requestPasswordReset } from '../api/auth.api';
import {
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from '../schemas/auth.schema';

export function ForgotPasswordForm() {
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: '',
    },
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setServerError(null);
    const normalizedEmail = values.email.toLowerCase();
    try {
      await requestPasswordReset(normalizedEmail);
      setSubmittedEmail(normalizedEmail);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to send reset instructions. Please try again.';
      setServerError(message);
    }
  };

  if (submittedEmail) {
    return (
      <Card className="w-full max-w-md rounded-2xl border border-border border-t-4 border-t-primary bg-card shadow-lg">
        <CardHeader className="space-y-2 pb-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-light text-primary">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
              >
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
            </span>
            <CardTitle className="text-xl">Check Your Email</CardTitle>
          </div>
          <CardDescription>
            Password recovery instructions for your SEIMS account.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <Alert variant="success" title="Request recorded">
            If an account exists for <span className="font-medium">{submittedEmail}</span>,
            reset instructions will be provided. If you still cannot access your
            account, contact your Department Head or Company Representative.
          </Alert>
        </CardContent>

        <CardFooter className="flex flex-col gap-3 border-t border-border/70 pt-5">
          <Button
            type="button"
            variant="outline"
            className="h-10 w-full"
            onClick={() => {
              setSubmittedEmail(null);
              reset({ email: '' });
            }}
          >
            Try Another Email
          </Button>
          <Link
            href="/login"
            className="text-center text-xs font-medium text-primary hover:underline"
          >
            ← Back to Sign In
          </Link>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md rounded-2xl border border-border border-t-4 border-t-primary bg-card shadow-lg">
      <CardHeader className="space-y-2 pb-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-light text-primary">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.75}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
            >
              <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" />
            </svg>
          </span>
          <CardTitle className="text-xl">Forgot Password</CardTitle>
        </div>
        <CardDescription>
          Enter your institutional or partner email address to request a
          password reset.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardContent className="space-y-4">
          {serverError && (
            <Alert variant="error" title="Request failed">
              {serverError}
            </Alert>
          )}
          <Input
            type="email"
            label="Email Address"
            placeholder="name@dbu.edu.et or name@company.com"
            autoComplete="email"
            error={errors.email?.message}
            required
            {...register('email')}
          />
        </CardContent>

        <CardFooter className="flex flex-col gap-3 border-t border-border/70 pt-5">
          <Button
            type="submit"
            variant="primary"
            className="h-10 w-full"
            isLoading={isSubmitting}
          >
            Send Reset Instructions
          </Button>

          <Link
            href="/login"
            className="text-center text-xs font-medium text-primary hover:underline"
          >
            ← Back to Sign In
          </Link>
        </CardFooter>
      </form>
    </Card>
  );
}
