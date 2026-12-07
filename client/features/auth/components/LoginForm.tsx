'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Alert } from '@/components/feedback/alert';
import { Badge } from '@/components/ui/badge';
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
import { PasswordInput } from '@/components/ui/password-input';
import { ROLE_DASHBOARD_HOME } from '@/components/layout/nav-config';
import { useSession } from '@/lib/auth-client';
import type { Role, UserStatus } from '@/types/auth.types';
import { login } from '../api/auth.api';
import { loginSchema, type LoginFormValues } from '../schemas/auth.schema';

export function LoginForm() {
  const router = useRouter();
  const { data: session, isPending: isSessionLoading } = useSession();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  // Redirect already authenticated users to their role dashboard
  useEffect(() => {
    if (isSessionLoading || !session?.user) return;

    const user = session.user as { role?: Role; status?: UserStatus };
    if (user.status === 'PENDING_PASSWORD_CHANGE') {
      router.replace('/change-password');
      return;
    }
    if (user.role && ROLE_DASHBOARD_HOME[user.role]) {
      router.replace(ROLE_DASHBOARD_HOME[user.role]);
    }
  }, [isSessionLoading, session, router]);

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const response = await login({
        email: values.email.toLowerCase(),
        password: values.password,
      });

      // Full navigation ensures Better Auth session state & Edge proxy cookie sync immediately
      window.location.assign(response.data.redirectTo);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to sign in. Please try again.';
      setServerError(message);
    }
  };

  return (
    <Card className="w-full max-w-md rounded-2xl border border-border border-t-4 border-t-primary bg-card shadow-lg">
      <CardHeader className="space-y-2 pb-4">
        <div className="flex items-center justify-between">
          <Badge variant="primary">SEIMS Unified Portal</Badge>
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary-light text-primary">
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
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </span>
        </div>
        <CardTitle className="text-xl">Sign In to SEIMS</CardTitle>
        <CardDescription>
          Enter your institutional or partner credentials to access your
          dashboard.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardContent className="space-y-4">
          {serverError && (
            <Alert variant="error" title="Sign in failed">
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

          <PasswordInput
            label="Password"
            placeholder="Enter your password"
            autoComplete="current-password"
            error={errors.password?.message}
            required
            {...register('password')}
          />

          <div className="flex items-center justify-end">
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-primary hover:underline"
            >
              Forgot password?
            </Link>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-3 border-t border-border/70 pt-5">
          <Button
            type="submit"
            variant="primary"
            className="h-10 w-full"
            isLoading={isSubmitting}
          >
            Sign In
          </Button>

          <p className="text-center text-xs leading-relaxed text-muted-foreground">
            Accounts are provisioned by the Department Head or Company
            Representative.
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
