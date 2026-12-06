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
    <Card className="w-full max-w-md border-t-4 border-t-primary">
      <CardHeader>
        <div className="mb-1">
          <Badge variant="primary">SEIMS Sign In</Badge>
        </div>
        <CardTitle>Sign In to SEIMS</CardTitle>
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

          <Input
            type="password"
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

        <CardFooter className="flex flex-col gap-3">
          <Button
            type="submit"
            variant="primary"
            className="w-full"
            isLoading={isSubmitting}
          >
            Sign In
          </Button>

          <p className="text-center text-xs text-muted-foreground">
            Accounts are provisioned by the Department Head or Company
            Representative.
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
