'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert } from '@/components/feedback/alert';
import { PageLoader } from '@/components/feedback/loading-spinner';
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
import { signOut, useSession } from '@/lib/auth-client';
import type { PortalType, Role, UserStatus } from '@/types/auth.types';
import { changePassword } from '../api/auth.api';

interface FormErrors {
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
}

function validatePasswords(
  currentPassword: string,
  newPassword: string,
  confirmPassword: string
): FormErrors {
  const errors: FormErrors = {};

  if (!currentPassword) {
    errors.currentPassword = 'Current password is required.';
  }

  if (newPassword.length < 8) {
    errors.newPassword = 'New password must be at least 8 characters.';
  } else if (!/[A-Z]/.test(newPassword)) {
    errors.newPassword = 'Must contain at least one uppercase letter.';
  } else if (!/[a-z]/.test(newPassword)) {
    errors.newPassword = 'Must contain at least one lowercase letter.';
  } else if (!/[0-9]/.test(newPassword)) {
    errors.newPassword = 'Must contain at least one number.';
  } else if (newPassword === currentPassword) {
    errors.newPassword = 'New password must be different from your current password.';
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Please confirm your new password.';
  } else if (newPassword !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

export function ChangePasswordForm() {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const sessionUser = session?.user as unknown as
    | { name?: string; role?: Role; status?: UserStatus; portalType?: PortalType }
    | undefined;

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.replace('/login');
    }
  }, [isPending, session, router]);

  if (isPending) {
    return <PageLoader message="Checking your session..." />;
  }

  if (!session?.user) {
    return null;
  }

  const isFirstLogin = sessionUser?.status === 'PENDING_PASSWORD_CHANGE';

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);

    const validationErrors = validatePasswords(
      currentPassword,
      newPassword,
      confirmPassword
    );
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });

      const fallbackRedirect = sessionUser?.role
        ? ROLE_DASHBOARD_HOME[sessionUser.role]
        : '/';
      router.push(response.data.redirectTo || fallbackRedirect);
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to update password. Please try again.';
      setServerError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSignOut() {
    await signOut();
    const target =
      sessionUser?.portalType === 'OUTSIDER' ? '/partner/login' : '/insider/login';
    router.push(target);
  }

  return (
    <Card className="w-full max-w-md border-t-4 border-t-primary">
      <CardHeader>
        <div className="mb-1">
          <Badge variant={isFirstLogin ? 'warning' : 'primary'}>
            {isFirstLogin ? 'First-Time Setup Required' : 'Account Security'}
          </Badge>
        </div>
        <CardTitle>Set New Password</CardTitle>
        <CardDescription>
          {isFirstLogin
            ? 'For your security, please replace your default temporary password before accessing your dashboard.'
            : 'Update your account password. Other active sessions will be signed out.'}
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit} noValidate>
        <CardContent className="space-y-4">
          {serverError && (
            <Alert variant="error" title="Password update failed">
              {serverError}
            </Alert>
          )}

          <Input
            name="currentPassword"
            type="password"
            label={isFirstLogin ? 'Default / Temporary Password' : 'Current Password'}
            placeholder="Enter current password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => {
              setCurrentPassword(e.target.value);
              if (errors.currentPassword) setErrors((p) => ({ ...p, currentPassword: undefined }));
            }}
            error={errors.currentPassword}
            required
          />

          <Input
            name="newPassword"
            type="password"
            label="New Password"
            placeholder="Minimum 8 characters"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => {
              setNewPassword(e.target.value);
              if (errors.newPassword) setErrors((p) => ({ ...p, newPassword: undefined }));
            }}
            hint="At least 8 characters with uppercase, lowercase, and a number."
            error={errors.newPassword}
            required
          />

          <Input
            name="confirmPassword"
            type="password"
            label="Confirm New Password"
            placeholder="Re-enter new password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (errors.confirmPassword) setErrors((p) => ({ ...p, confirmPassword: undefined }));
            }}
            error={errors.confirmPassword}
            required
          />
        </CardContent>

        <CardFooter className="flex flex-col gap-3">
          <Button type="submit" variant="primary" className="w-full" isLoading={isSubmitting}>
            Save New Password
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-full"
            onClick={handleSignOut}
          >
            Sign Out
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
