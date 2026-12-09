'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { BackLink } from '@/components/ui/back-link';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { changePassword } from '@/features/auth/api/auth.api';
import { formatDate, formatEnum } from '@/lib/utils';
import { updateMyCompanyRepSettings } from '../api/reports-settings.api';
import { useCompanyRepSettings } from '../hooks/useCompanyReportsSettings';
import {
  repSettingsFormSchema,
  settingsChangePasswordSchema,
  type RepSettingsFormValues,
  type SettingsChangePasswordValues,
} from '../schemas/settings.schema';
import type { CompanyRepPortalPreferences } from '../types/reports-settings.types';

const DEFAULT_PREFERENCES: CompanyRepPortalPreferences = {
  notifyNewPlacements: true,
  notifyCapacityDecisions: true,
  notifyHighAbsences: true,
  absenceAlertThreshold: 5,
  defaultAcademicYear: '',
  includeAttendanceInCsv: true,
};

function getPreferenceStorageKey(companyId: string, userId: string): string {
  return `seims:company-rep-preferences:${companyId}:${userId}`;
}

export function CompanySettingsWorkspace() {
  const { settings, setSettings, isLoading, errorMessage, refresh } =
    useCompanyRepSettings();

  const [contactSuccess, setContactSuccess] = useState<string | null>(null);
  const [contactError, setContactError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [prefSuccess, setPrefSuccess] = useState<string | null>(null);
  const [draftPreferences, setDraftPreferences] =
    useState<CompanyRepPortalPreferences | null>(null);

  const preferences = useMemo<CompanyRepPortalPreferences>(() => {
    if (draftPreferences) return draftPreferences;
    if (!settings || typeof window === 'undefined') {
      return DEFAULT_PREFERENCES;
    }
    try {
      const stored = window.localStorage.getItem(
        getPreferenceStorageKey(settings.company.id, settings.account.userId)
      );
      if (stored) {
        const parsed = JSON.parse(stored) as Partial<CompanyRepPortalPreferences>;
        return { ...DEFAULT_PREFERENCES, ...parsed };
      }
    } catch {
      // Ignore malformed client preference cache
    }
    return DEFAULT_PREFERENCES;
  }, [draftPreferences, settings]);

  function updatePreference<K extends keyof CompanyRepPortalPreferences>(
    key: K,
    value: CompanyRepPortalPreferences[K]
  ) {
    setDraftPreferences((prev) => ({
      ...(prev ?? preferences),
      [key]: value,
    }));
  }

  const contactForm = useForm<RepSettingsFormValues>({
    resolver: zodResolver(repSettingsFormSchema),
    defaultValues: {
      phoneNumber: '',
      jobTitle: '',
      department: '',
    },
  });

  const passwordForm = useForm<SettingsChangePasswordValues>({
    resolver: zodResolver(settingsChangePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  useEffect(() => {
    if (!settings) return;
    contactForm.reset({
      phoneNumber: settings.account.phoneNumber ?? '',
      jobTitle: settings.account.jobTitle ?? '',
      department: settings.account.department ?? '',
    });
  }, [settings, contactForm]);

  async function onSaveContact(values: RepSettingsFormValues) {
    setContactError(null);
    setContactSuccess(null);
    try {
      const updated = await updateMyCompanyRepSettings({
        ...(values.phoneNumber.trim()
          ? { phoneNumber: values.phoneNumber.trim() }
          : {}),
        ...(values.jobTitle.trim() ? { jobTitle: values.jobTitle.trim() } : {}),
        ...(values.department.trim()
          ? { department: values.department.trim() }
          : {}),
      });
      setSettings(updated);
      setContactSuccess('Your representative contact settings were saved.');
    } catch (error: unknown) {
      setContactError(
        error instanceof Error
          ? error.message
          : 'Unable to update representative settings.'
      );
    }
  }

  async function onChangePassword(values: SettingsChangePasswordValues) {
    setPasswordError(null);
    setPasswordSuccess(null);
    try {
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
        confirmPassword: values.confirmPassword,
      });
      passwordForm.reset();
      setPasswordSuccess('Your password has been updated securely.');
    } catch (error: unknown) {
      setPasswordError(
        error instanceof Error ? error.message : 'Unable to change password.'
      );
    }
  }

  function handleSavePreferences(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!settings) return;
    setPrefSuccess(null);
    window.localStorage.setItem(
      getPreferenceStorageKey(settings.company.id, settings.account.userId),
      JSON.stringify(preferences)
    );
    setPrefSuccess('Monitoring and notification preferences saved.');
  }

  function handleResetPreferences() {
    if (!settings) return;
    setDraftPreferences(DEFAULT_PREFERENCES);
    window.localStorage.removeItem(
      getPreferenceStorageKey(settings.company.id, settings.account.userId)
    );
    setPrefSuccess('Preferences restored to default settings.');
  }

  return (
    <RoleGuard
      allowedRoles={['COMPANY_REP']}
      fallback={
        <div className="rounded-xl border border-border bg-card p-6 text-sm text-destructive">
          Access restricted. Company Representative privileges are required.
        </div>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <BackLink href="/company-rep" label="dashboard" />
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Representative &amp; Portal Settings
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage your representative contact details, account password,
              monitoring preferences, and company team access.
            </p>
          </div>
          <Link
            href="/company-rep/profile"
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            Company legal profile
          </Link>
        </div>

        {isLoading ? (
          <PageLoader message="Loading representative settings..." />
        ) : errorMessage ? (
          <Alert variant="error" title="Could not load settings">
            <p>{errorMessage}</p>
            <Button
              className="mt-3"
              size="sm"
              variant="outline"
              onClick={refresh}
            >
              Retry
            </Button>
          </Alert>
        ) : !settings ? null : (
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Representative Account & Contact Settings */}
            <Card>
              <CardHeader>
                <CardTitle>Representative Contact Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <dl className="grid gap-3 rounded-lg border border-border bg-muted/30 p-3.5 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Account name
                    </dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {settings.account.name}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Login email
                    </dt>
                    <dd className="mt-0.5 break-words font-medium text-foreground">
                      {settings.account.email}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Account ID
                    </dt>
                    <dd className="mt-0.5 text-foreground">
                      {settings.account.identifier}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Account status
                    </dt>
                    <dd className="mt-1">
                      <Badge
                        variant={
                          settings.account.status === 'ACTIVE'
                            ? 'success'
                            : 'warning'
                        }
                      >
                        {formatEnum(settings.account.status)}
                      </Badge>
                    </dd>
                  </div>
                </dl>

                {contactError && (
                  <Alert variant="error" title="Update failed">
                    {contactError}
                  </Alert>
                )}
                {contactSuccess && (
                  <Alert variant="success" title="Saved">
                    {contactSuccess}
                  </Alert>
                )}

                <form
                  onSubmit={contactForm.handleSubmit(onSaveContact)}
                  noValidate
                  className="space-y-4"
                >
                  <Input
                    label="Phone number"
                    type="tel"
                    placeholder="+251 9XX XXX XXX"
                    error={contactForm.formState.errors.phoneNumber?.message}
                    {...contactForm.register('phoneNumber')}
                  />
                  <Input
                    label="Job title / position"
                    placeholder="e.g. HR Manager, Engineering Lead"
                    error={contactForm.formState.errors.jobTitle?.message}
                    {...contactForm.register('jobTitle')}
                  />
                  <Input
                    label="Department / division"
                    placeholder="e.g. People & Culture"
                    error={contactForm.formState.errors.department?.message}
                    {...contactForm.register('department')}
                  />
                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      isLoading={contactForm.formState.isSubmitting}
                    >
                      Save contact settings
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Account Security & Password */}
            <Card>
              <CardHeader>
                <CardTitle>Password &amp; Account Security</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 p-3.5 text-xs text-muted-foreground">
                  <span>
                    Activated:{' '}
                    <strong className="text-foreground">
                      {settings.account.activatedAt
                        ? formatDate(settings.account.activatedAt)
                        : 'Pending'}
                    </strong>
                  </span>
                  <span>
                    Access expiry:{' '}
                    <strong className="text-foreground">
                      {settings.account.accessExpiresAt
                        ? formatDate(settings.account.accessExpiresAt)
                        : 'Active partnership term'}
                    </strong>
                  </span>
                </div>

                {passwordError && (
                  <Alert variant="error" title="Password change failed">
                    {passwordError}
                  </Alert>
                )}
                {passwordSuccess && (
                  <Alert variant="success" title="Password updated">
                    {passwordSuccess}
                  </Alert>
                )}

                <form
                  onSubmit={passwordForm.handleSubmit(onChangePassword)}
                  noValidate
                  className="space-y-4"
                >
                  <Input
                    label="Current password"
                    type="password"
                    required
                    error={
                      passwordForm.formState.errors.currentPassword?.message
                    }
                    {...passwordForm.register('currentPassword')}
                  />
                  <Input
                    label="New password"
                    type="password"
                    required
                    hint="At least 8 characters with uppercase, lowercase, and a number"
                    error={passwordForm.formState.errors.newPassword?.message}
                    {...passwordForm.register('newPassword')}
                  />
                  <Input
                    label="Confirm new password"
                    type="password"
                    required
                    error={
                      passwordForm.formState.errors.confirmPassword?.message
                    }
                    {...passwordForm.register('confirmPassword')}
                  />
                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      isLoading={passwordForm.formState.isSubmitting}
                    >
                      Update password
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Notification & Monitoring Preferences */}
            <Card>
              <CardHeader>
                <CardTitle>Notification &amp; Monitoring Preferences</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {prefSuccess && (
                  <Alert variant="success" title="Preferences updated">
                    {prefSuccess}
                  </Alert>
                )}

                <form onSubmit={handleSavePreferences} className="space-y-4">
                  <label className="flex items-start gap-3 text-sm text-foreground">
                    <input
                      type="checkbox"
                      checked={preferences.notifyNewPlacements}
                      onChange={(e) =>
                        updatePreference('notifyNewPlacements', e.target.checked)
                      }
                      className="mt-1 h-4 w-4 rounded border-border accent-primary"
                    />
                    <span>
                      <strong>New student placement alerts</strong>
                      <span className="block text-xs text-muted-foreground">
                        Highlight newly finalized University student placements in
                        notifications.
                      </span>
                    </span>
                  </label>

                  <label className="flex items-start gap-3 text-sm text-foreground">
                    <input
                      type="checkbox"
                      checked={preferences.notifyCapacityDecisions}
                      onChange={(e) =>
                        updatePreference(
                          'notifyCapacityDecisions',
                          e.target.checked
                        )
                      }
                      className="mt-1 h-4 w-4 rounded border-border accent-primary"
                    />
                    <span>
                      <strong>Capacity &amp; revision status updates</strong>
                      <span className="block text-xs text-muted-foreground">
                        Show Department Head capacity approval and revision
                        notifications.
                      </span>
                    </span>
                  </label>

                  <label className="flex items-start gap-3 text-sm text-foreground">
                    <input
                      type="checkbox"
                      checked={preferences.notifyHighAbsences}
                      onChange={(e) =>
                        updatePreference('notifyHighAbsences', e.target.checked)
                      }
                      className="mt-1 h-4 w-4 rounded border-border accent-primary"
                    />
                    <span>
                      <strong>High-absence warning flags in Reports</strong>
                      <span className="block text-xs text-muted-foreground">
                        Flag placed interns reaching the University 5-day
                        absence threshold.
                      </span>
                    </span>
                  </label>

                  <Input
                    label="Default academic year filter (optional)"
                    placeholder="e.g. 2026/27"
                    value={preferences.defaultAcademicYear}
                    onChange={(e) =>
                      updatePreference('defaultAcademicYear', e.target.value)
                    }
                  />

                  <div className="flex flex-wrap justify-end gap-2 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleResetPreferences}
                    >
                      Reset defaults
                    </Button>
                    <Button type="submit">Save preferences</Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Company Representatives & Partnership Governance */}
            <Card>
              <CardHeader>
                <CardTitle>
                  Company Partnership &amp; Team Representatives
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <dl className="grid gap-3 rounded-lg border border-border bg-muted/30 p-3.5 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Company
                    </dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {settings.company.name}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Partnership &amp; verification
                    </dt>
                    <dd className="mt-1 flex flex-wrap gap-1.5">
                      <Badge
                        variant={
                          settings.company.partnershipStatus === 'ACTIVE'
                            ? 'success'
                            : 'warning'
                        }
                      >
                        {formatEnum(settings.company.partnershipStatus)}
                      </Badge>
                      <Badge
                        variant={
                          settings.company.verificationStatus === 'VERIFIED'
                            ? 'success'
                            : 'warning'
                        }
                      >
                        {formatEnum(settings.company.verificationStatus)}
                      </Badge>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      MoU reference
                    </dt>
                    <dd className="mt-0.5 text-foreground">
                      {settings.company.mouReferenceNumber ?? 'Not recorded'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      MoU term
                    </dt>
                    <dd className="mt-0.5 text-foreground">
                      {settings.company.mouStartDate &&
                      settings.company.mouEndDate
                        ? `${formatDate(settings.company.mouStartDate)} – ${formatDate(settings.company.mouEndDate)}`
                        : 'Managed by Department Head'}
                    </dd>
                  </div>
                </dl>

                <div className="space-y-2">
                  <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Authorized representatives ({settings.teamRepresentatives.length})
                  </h3>
                  <div className="divide-y divide-border rounded-lg border border-border">
                    {settings.teamRepresentatives.map((rep) => (
                      <div
                        key={rep.userId}
                        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-sm"
                      >
                        <div>
                          <p className="font-medium text-foreground">
                            {rep.name}
                            {rep.userId === settings.account.userId
                              ? ' (You)'
                              : ''}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {rep.email}
                            {rep.jobTitle ? ` • ${rep.jobTitle}` : ''}
                          </p>
                        </div>
                        <Badge
                          variant={
                            rep.status === 'ACTIVE' ? 'success' : 'warning'
                          }
                        >
                          {formatEnum(rep.status)}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </RoleGuard>
  );
}
