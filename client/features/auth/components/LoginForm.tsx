'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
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
      <CardHeader className="space-y-2 pb-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/70 bg-white p-1 shadow-xs">
            <Image
              src="/images/dbu-logo.png"
              alt="Debre Birhan University logo"
              width={38}
              height={38}
              className="h-full w-full object-contain"
              priority
            />
          </span>
          <div>
            <CardTitle className="text-2xl font-bold tracking-tight">
              Welcome back
            </CardTitle>
            <CardDescription className="text-sm">
              Sign in to your SEIMS account
            </CardDescription>
          </div>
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
            label="Email"
            placeholder="user@example.com"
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

        <CardFooter className="flex flex-col gap-3 pt-2">
          <Button
            type="submit"
            variant="primary"
            className="h-11 w-full rounded-[10px] font-semibold shadow-xs"
            isLoading={isSubmitting}
          >
            Sign In
          </Button>

          <p className="text-center text-xs text-muted-foreground">
            Need access? Contact your administrator.
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
