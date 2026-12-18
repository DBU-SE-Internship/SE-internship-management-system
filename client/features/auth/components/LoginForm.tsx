'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
    <Card className="w-full max-w-md rounded-2xl border border-border/80 bg-card p-1 shadow-xl shadow-primary/5 sm:p-2">
      <CardHeader className="space-y-3 pb-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-bold text-primary-foreground shadow-xs">
            S
          </span>
          <div>
            <p className="text-sm font-bold tracking-tight text-foreground">
              SEIMS
            </p>
            <p className="text-xs text-muted-foreground">
              Software Engineering Internship System
            </p>
          </div>
        </div>

        <div className="pt-1">
          <CardTitle className="text-2xl font-bold tracking-tight">
            Welcome back
          </CardTitle>
          <CardDescription className="mt-1 text-sm">
            Sign in to your SEIMS account to continue managing your internship
            activities.
          </CardDescription>
        </div>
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
            className="h-11 rounded-[10px] border-border/80"
            error={errors.email?.message}
            required
            {...register('email')}
          />

          <PasswordInput
            label="Password"
            placeholder="Enter your password"
            autoComplete="current-password"
            className="h-11 rounded-[10px] border-border/80"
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

        <CardFooter className="flex flex-col gap-4 pt-2">
          <Button
            type="submit"
            variant="primary"
            className="h-11 w-full rounded-[10px] font-semibold shadow-xs"
            isLoading={isSubmitting}
          >
            Sign In
          </Button>

          <div className="flex items-start gap-2.5 rounded-xl border border-border/60 bg-muted/50 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="mt-0.5 h-4 w-4 shrink-0 text-primary"
            >
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a.75.75 0 000 1.5h.253a.25.25 0 01.244.304l-.459 2.066A1.75 1.75 0 0010.747 15H11a.75.75 0 000-1.5h-.253a.25.25 0 01-.244-.304l.459-2.066A1.75 1.75 0 009.253 9H9z"
                clipRule="evenodd"
              />
            </svg>
            <p>
              Your account is provided by your department or company
              administrator. Contact them if you need access.
            </p>
          </div>
        </CardFooter>
      </form>
    </Card>
  );
}
