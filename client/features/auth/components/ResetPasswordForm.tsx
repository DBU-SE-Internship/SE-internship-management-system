'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Alert } from '@/components/feedback/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { PasswordInput } from '@/components/ui/password-input';
import { resetPassword } from '../api/auth.api';
import {
  resetPasswordSchema,
  type ResetPasswordFormValues,
} from '../schemas/auth.schema';

export function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [serverError, setServerError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      newPassword: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (values: ResetPasswordFormValues) => {
    setServerError(null);
    try {
      await resetPassword({
        token,
        newPassword: values.newPassword,
        confirmPassword: values.confirmPassword,
      });
      setIsSuccess(true);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to reset password. Please request a new reset link.';
      setServerError(message);
    }
  };

  if (!token) {
    return (
      <Card className="w-full max-w-md rounded-2xl border border-border border-t-4 border-t-primary bg-card shadow-lg">
        <CardHeader>
          <CardTitle className="text-xl">Invalid Reset Link</CardTitle>
          <CardDescription>
            This password reset link is missing a verification token.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alert variant="error" title="Missing token">
            Please request a new password reset link from the Forgot Password
            page.
          </Alert>
        </CardContent>
        <CardFooter className="border-t border-border/70 pt-5">
          <Link
            href="/forgot-password"
            className={`${buttonVariants({ variant: 'primary' })} h-10 w-full`}
          >
            Request New Reset Link
          </Link>
        </CardFooter>
      </Card>
    );
  }

  if (isSuccess) {
    return (
      <Card className="w-full max-w-md rounded-2xl border border-border border-t-4 border-t-primary bg-card shadow-lg">
        <CardHeader>
          <CardTitle className="text-xl">Password Reset Complete</CardTitle>
          <CardDescription>
            Your SEIMS password has been updated.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alert variant="success" title="Success">
            Your password has been reset. You can now sign in with your new
            password.
          </Alert>
        </CardContent>
        <CardFooter className="border-t border-border/70 pt-5">
          <Link
            href="/login"
            className={`${buttonVariants({ variant: 'primary' })} h-10 w-full`}
          >
            Sign In
          </Link>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md rounded-2xl border border-border border-t-4 border-t-primary bg-card shadow-lg">
      <CardHeader className="space-y-2 pb-4">
        <CardTitle className="text-xl">Set New Password</CardTitle>
        <CardDescription>
          Choose a strong password (at least 8 characters with uppercase,
          lowercase, and a number).
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardContent className="space-y-4">
          {serverError && (
            <Alert variant="error" title="Reset failed">
              {serverError}
            </Alert>
          )}

          <PasswordInput
            label="New Password"
            placeholder="Enter new password"
            autoComplete="new-password"
            error={errors.newPassword?.message}
            required
            {...register('newPassword')}
          />

          <PasswordInput
            label="Confirm New Password"
            placeholder="Re-enter new password"
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            required
            {...register('confirmPassword')}
          />
        </CardContent>

        <CardFooter className="flex flex-col gap-3 border-t border-border/70 pt-5">
          <Button
            type="submit"
            variant="primary"
            className="h-10 w-full"
            isLoading={isSubmitting}
          >
            Reset Password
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
