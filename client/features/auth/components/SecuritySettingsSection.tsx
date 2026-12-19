'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Alert } from '@/components/feedback/alert';
import { LoadingSpinner } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { PasswordInput } from '@/components/ui/password-input';
import { formatDate } from '@/lib/utils';
import {
  changePassword,
  getActiveSessions,
  revokeOtherSessions,
} from '../api/auth.api';
import {
  changePasswordSchema,
  type ChangePasswordFormValues,
} from '../schemas/auth.schema';
import type { ActiveSessionSummary } from '../types/auth.types';

function summarizeUserAgent(userAgent: string | null): string {
  if (!userAgent) return 'Unknown browser or device';
  if (userAgent.includes('Firefox')) return 'Firefox Browser';
  if (userAgent.includes('Edg/')) return 'Microsoft Edge';
  if (userAgent.includes('Chrome')) return 'Chrome Browser';
  if (userAgent.includes('Safari')) return 'Safari Browser';
  return userAgent.slice(0, 48);
}

export function SecuritySettingsSection() {
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);
  const [pwError, setPwError] = useState<string | null>(null);

  const [sessions, setSessions] = useState<ActiveSessionSummary[]>([]);
  const [isLoadingSessions, setIsLoadingSessions] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [sessionMessage, setSessionMessage] = useState<string | null>(null);
  const [isRevoking, setIsRevoking] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const loadSessions = useCallback(async () => {
    setIsLoadingSessions(true);
    setSessionError(null);
    try {
      const response = await getActiveSessions();
      setSessions(response.data);
    } catch (error) {
      setSessionError(
        error instanceof Error
          ? error.message
          : 'Unable to load active sessions.'
      );
    } finally {
      setIsLoadingSessions(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getActiveSessions()
      .then((response) => {
        if (active) {
          setSessions(response.data);
          setSessionError(null);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setSessionError(
            error instanceof Error
              ? error.message
              : 'Unable to load active sessions.'
          );
        }
      })
      .finally(() => {
        if (active) {
          setIsLoadingSessions(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const onChangePasswordSubmit = async (values: ChangePasswordFormValues) => {
    setPwSuccess(null);
    setPwError(null);
    try {
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
        confirmPassword: values.confirmPassword,
      });
      reset();
      setPwSuccess(
        'Your password has been updated and other sessions have been signed out.'
      );
      await loadSessions();
    } catch (error) {
      setPwError(
        error instanceof Error
          ? error.message
          : 'Unable to update password. Please verify your current password.'
      );
    }
  };

  const handleRevokeOthers = async () => {
    setIsRevoking(true);
    setSessionError(null);
    setSessionMessage(null);
    try {
      await revokeOtherSessions();
      setSessionMessage('Signed out of all other active devices.');
      await loadSessions();
    } catch (error) {
      setSessionError(
        error instanceof Error
          ? error.message
          : 'Unable to revoke other sessions.'
      );
    } finally {
      setIsRevoking(false);
    }
  };

  const hasOtherSessions = sessions.some((s) => !s.isCurrent);

  return (
    <div className="space-y-6">
      {/* Change Password */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Change Password</CardTitle>
          <CardDescription>
            Update your SEIMS password. Updating your password signs out any
            other active devices.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleSubmit(onChangePasswordSubmit)}
            noValidate
            className="max-w-md space-y-4"
          >
            {pwSuccess && (
              <Alert variant="success" title="Password updated">
                {pwSuccess}
              </Alert>
            )}
            {pwError && (
              <Alert variant="error" title="Password update failed">
                {pwError}
              </Alert>
            )}

            <PasswordInput
              label="Current Password"
              required
              autoComplete="current-password"
              error={errors.currentPassword?.message}
              {...register('currentPassword')}
            />

            <PasswordInput
              label="New Password"
              required
              autoComplete="new-password"
              hint="Minimum 8 characters with uppercase, lowercase, and a number."
              error={errors.newPassword?.message}
              {...register('newPassword')}
            />

            <PasswordInput
              label="Confirm New Password"
              required
              autoComplete="new-password"
              error={errors.confirmPassword?.message}
              {...register('confirmPassword')}
            />

            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              Update Password
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Active Sessions */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">
          <div>
            <CardTitle className="text-lg">Active Sessions</CardTitle>
            <CardDescription>
              Devices currently signed in to your SEIMS account.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            isLoading={isRevoking}
            disabled={!hasOtherSessions || isRevoking || isLoadingSessions}
            onClick={handleRevokeOthers}
          >
            Sign out other devices
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {sessionMessage && (
            <Alert variant="success" title="Sessions updated">
              {sessionMessage}
            </Alert>
          )}
          {sessionError && (
            <Alert variant="error" title="Session error">
              {sessionError}
            </Alert>
          )}

          {isLoadingSessions ? (
            <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
              <LoadingSpinner size="sm" />
              <span>Loading active sessions...</span>
            </div>
          ) : sessions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No active session records found.
            </p>
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {sessions.map((session) => (
                <li
                  key={session.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-foreground">
                        {summarizeUserAgent(session.userAgent)}
                      </span>
                      {session.isCurrent && (
                        <Badge variant="success">Current Session</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      IP: {session.ipAddress ?? 'Unavailable'} · Signed in{' '}
                      {formatDate(session.createdAt)}
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    Expires {formatDate(session.expiresAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
