'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
import { cn } from '@/lib/utils';
import type { PortalType, Role, UserStatus } from '@/types/auth.types';
import { loginWithPortal } from '../api/auth.api';

interface PortalLoginFormProps {
  portalType: PortalType;
}

export function PortalLoginForm({ portalType }: PortalLoginFormProps) {
  const router = useRouter();
  const { data: session, isPending: isSessionLoading } = useSession();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isInsider = portalType === 'INSIDER';

  // #42: Redirect already authenticated users to their role dashboard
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

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage('Please enter both your email address and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await loginWithPortal(portalType, {
        email: trimmedEmail,
        password,
      });

      // Full navigation ensures Better Auth session state & Edge proxy cookie sync cleanly
      router.push(response.data.redirectTo);
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to sign in. Please try again.';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card
      className={cn(
        'w-full max-w-md border-t-4',
        isInsider ? 'border-t-primary' : 'border-t-secondary'
      )}
    >
      <CardHeader>
        <div className="mb-1">
          <Badge variant={isInsider ? 'primary' : 'secondary'}>
            {isInsider ? 'University Insiders' : 'Industry Partners'}
          </Badge>
        </div>
        <CardTitle>
          {isInsider ? 'University Portal Sign In' : 'Industry Partner Sign In'}
        </CardTitle>
        <CardDescription>
          {isInsider
            ? 'For Students, Academic Mentors, Department Head, and Defense Committee members.'
            : 'For Company Representatives and Industry Workplace Supervisors.'}
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit} noValidate>
        <CardContent className="space-y-4">
          {errorMessage && (
            <div
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {errorMessage}
            </div>
          )}

          <Input
            name="email"
            type="email"
            label={isInsider ? 'University Email' : 'Corporate Email'}
            placeholder={isInsider ? 'name@dbu.edu.et' : 'name@company.com'}
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <Input
            name="password"
            type="password"
            label="Password"
            placeholder="Enter your password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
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
            variant={isInsider ? 'primary' : 'secondary'}
            className="w-full"
            isLoading={isSubmitting}
          >
            {isInsider ? 'Sign In to University Portal' : 'Sign In to Partner Portal'}
          </Button>

          <p className="text-center text-xs text-muted-foreground">
            {isInsider ? 'Are you an industry partner?' : 'Are you a DBU member?'}{' '}
            <Link
              href={isInsider ? '/partner/login' : '/insider/login'}
              className="font-medium text-primary hover:underline"
            >
              {isInsider ? 'Go to Partner Portal' : 'Go to University Portal'}
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
