'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { formatDate, formatEnum } from '@/lib/utils';
import { getPlatformAnalytics, getSystemHealth } from '../api/system-admin.api';
import type {
  PlatformAnalyticsData,
  SystemHealthData,
} from '../types/system-admin.types';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatUptime(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m ${seconds % 60}s`;
}

export function AdminOverviewWorkspace() {
  const [health, setHealth] = useState<SystemHealthData | null>(null);
  const [analytics, setAnalytics] = useState<PlatformAnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [healthRes, analyticsRes] = await Promise.all([
        getSystemHealth(),
        getPlatformAnalytics(),
      ]);
      setHealth(healthRes.data);
      setAnalytics(analyticsRes.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load system health and analytics.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([getSystemHealth(), getPlatformAnalytics()])
      .then(([healthRes, analyticsRes]) => {
        if (active) {
          setHealth(healthRes.data);
          setAnalytics(analyticsRes.data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load system health and analytics.'
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    const interval = setInterval(() => {
      Promise.all([getSystemHealth(), getPlatformAnalytics()])
        .then(([healthRes, analyticsRes]) => {
          if (active) {
            setHealth(healthRes.data);
            setAnalytics(analyticsRes.data);
          }
        })
        .catch(() => undefined);
    }, 30000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <RoleGuard allowedRoles={['SYSTEM_ADMIN']}>
      {isLoading ? (
        <PageLoader message="Loading system health and platform metrics..." />
      ) : error || !health || !analytics ? (
        <div className="space-y-4">
          <Alert variant="error" title="Failed to load system overview">
            {error ?? 'System metrics are unavailable.'}
          </Alert>
          <Button type="button" variant="outline" onClick={refresh}>
            Retry
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Header Row */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                System Overview &amp; Health
              </h1>
              <p className="text-sm text-muted-foreground">
                Live infrastructure telemetry, security alerts, and platform
                activity as of {formatDate(health.checkedAt)}.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={refresh}>
                Refresh Metrics
              </Button>
              <Link
                href="/admin/audit-logs"
                className={buttonVariants({ variant: 'primary', size: 'sm' })}
              >
                Review Audit Logs
              </Link>
            </div>
          </div>

          {/* High-Severity Threat Banner */}
          {analytics.securityAlerts.some((a) => a.severity === 'HIGH') && (
            <Alert
              variant="error"
              title="Suspicious activity detected — immediate review recommended"
            >
              One or more high-severity security signals (such as DoS rate-limit
              spikes, brute-force logins, or unauthorized endpoint probes) are
              active.{' '}
              <Link
                href="/admin/audit-logs"
                className="font-semibold underline"
              >
                Inspect Audit Logs
              </Link>
              .
            </Alert>
          )}

          {/* Infrastructure KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>System Status</CardDescription>
                <CardTitle className="flex items-center justify-between text-xl">
                  <span>{health.status}</span>
                  <Badge
                    variant={
                      health.status === 'HEALTHY' ? 'success' : 'destructive'
                    }
                  >
                    DB {health.database.status}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                {health.database.latencyMs !== null
                  ? `PostgreSQL latency: ${health.database.latencyMs} ms`
                  : 'Database unreachable'}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Server Runtime</CardDescription>
                <CardTitle className="text-xl">
                  {formatUptime(health.runtime.uptimeSeconds)}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                Heap {health.runtime.memoryMb.heapUsed} /{' '}
                {health.runtime.memoryMb.heapTotal} MB ·{' '}
                {health.runtime.nodeVersion}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Total Accounts &amp; Sessions</CardDescription>
                <CardTitle className="text-xl">
                  {analytics.totalUsers} Users
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                {analytics.activeSessions} active session(s) across portals
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Upload Storage</CardDescription>
                <CardTitle className="text-xl">
                  {formatBytes(health.storage.totalBytes)}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                {health.storage.fileCount} stored file(s) in{' '}
                {health.storage.uploadsDir}
              </CardContent>
            </Card>
          </div>

          {/* Security Alerts */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Security Alerts</CardTitle>
              <CardDescription>
                Automated signals from authentication logs and account lifecycle
                checks.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {analytics.securityAlerts.length === 0 ? (
                <Alert variant="success" title="No active security anomalies">
                  No elevated failed login spikes or expired access probes
                  detected in the last 24 hours.
                </Alert>
              ) : (
                <div className="space-y-3">
                  {analytics.securityAlerts.map((alert) => (
                    <Alert
                      key={alert.id}
                      variant={
                        alert.severity === 'HIGH'
                          ? 'error'
                          : alert.severity === 'MEDIUM'
                            ? 'warning'
                            : 'info'
                      }
                      title={alert.title}
                    >
                      {alert.description}
                    </Alert>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Role & Status Distribution + Module Counts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">
                  Users by Role &amp; Status
                </CardTitle>
                <CardDescription>
                  Account distribution across all SEIMS portals.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {analytics.usersByStatus.map((item) => (
                    <Badge
                      key={item.status}
                      variant={
                        item.status === 'ACTIVE'
                          ? 'success'
                          : item.status === 'PENDING_PASSWORD_CHANGE'
                            ? 'warning'
                            : 'destructive'
                      }
                    >
                      {formatEnum(item.status)}: {item.count}
                    </Badge>
                  ))}
                </div>

                <div className="divide-y divide-border rounded-lg border border-border">
                  {analytics.usersByRole.map((item) => (
                    <div
                      key={item.role}
                      className="flex items-center justify-between px-4 py-2.5 text-sm"
                    >
                      <span className="font-medium text-foreground">
                        {formatEnum(item.role)}
                      </span>
                      <span className="font-semibold text-primary">
                        {item.count}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">
                  7-Day Auth Activity &amp; Platform Volume
                </CardTitle>
                <CardDescription>
                  Last 7 days: {analytics.authSummaryLast7Days.loginSuccess}{' '}
                  successful logins,{' '}
                  {analytics.authSummaryLast7Days.loginFailed} failed,{' '}
                  {analytics.authSummaryLast7Days.passwordResets} password
                  resets.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="overflow-x-auto rounded-lg border border-border">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/50 text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 font-medium">Date</th>
                        <th className="px-3 py-2 font-medium">Logins</th>
                        <th className="px-3 py-2 font-medium">Failed</th>
                        <th className="px-3 py-2 font-medium">Resets</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {analytics.authSummaryLast7Days.daily.map((day) => (
                        <tr key={day.date}>
                          <td className="px-3 py-2 font-medium text-foreground">
                            {day.date}
                          </td>
                          <td className="px-3 py-2 text-foreground">
                            {day.loginSuccess}
                          </td>
                          <td className="px-3 py-2 text-destructive">
                            {day.loginFailed}
                          </td>
                          <td className="px-3 py-2 text-muted-foreground">
                            {day.passwordResets}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                  <div className="rounded-md border border-border p-2.5">
                    <p className="text-muted-foreground">Companies</p>
                    <p className="text-base font-semibold text-foreground">
                      {analytics.entityCounts.companies}
                    </p>
                  </div>
                  <div className="rounded-md border border-border p-2.5">
                    <p className="text-muted-foreground">Placements</p>
                    <p className="text-base font-semibold text-foreground">
                      {analytics.entityCounts.placements}
                    </p>
                  </div>
                  <div className="rounded-md border border-border p-2.5">
                    <p className="text-muted-foreground">Reports</p>
                    <p className="text-base font-semibold text-foreground">
                      {analytics.entityCounts.reports}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </RoleGuard>
  );
}
