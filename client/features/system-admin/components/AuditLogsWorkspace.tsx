'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { formatDate, formatEnum } from '@/lib/utils';
import type { PaginationMeta } from '@/types/api.types';
import { listAuditLogs } from '../api/system-admin.api';
import type { AuditLogItem } from '../types/system-admin.types';

const ACTION_OPTIONS = [
  { value: '', label: 'All Actions' },
  { value: 'LOGIN_SUCCESS', label: 'Login Success' },
  { value: 'LOGIN_FAILED', label: 'Login Failed' },
  { value: 'LOGOUT', label: 'Logout' },
  { value: 'PASSWORD_CHANGED', label: 'Password Changed' },
  { value: 'PASSWORD_RESET_REQUESTED', label: 'Password Reset Requested' },
  { value: 'PASSWORD_RESET_COMPLETED', label: 'Password Reset Completed' },
  { value: 'SESSION_REVOKED_BY_USER', label: 'Session Revoked by User' },
  { value: 'SESSION_REVOKED_BY_ADMIN', label: 'Session Revoked by Admin' },
  { value: 'DEPT_HEAD_CREATED', label: 'Department Head Created' },
  { value: 'USER_ACTIVATED', label: 'User Activated' },
  { value: 'USER_DEACTIVATED', label: 'User Deactivated' },
  { value: 'RATE_LIMIT_TRIGGERED', label: 'Rate Limit / DoS Block' },
  { value: 'PERMISSION_DENIED_PROBE', label: 'Unauthorized Probe (403)' },
  { value: 'ACADEMIC_CYCLE_ROLLED_OVER', label: 'Academic Cycle Rolled Over' },
];

const OUTCOME_OPTIONS = [
  { value: '', label: 'All Outcomes' },
  { value: 'SUCCESS', label: 'Success' },
  { value: 'FAILURE', label: 'Failure' },
];

export function AuditLogsWorkspace() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState('');
  const [outcomeFilter, setOutcomeFilter] = useState<'' | 'SUCCESS' | 'FAILURE'>('');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLogs = useCallback(
    async (nextPage: number) => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await listAuditLogs({
          page: nextPage,
          limit: 20,
          action: actionFilter || undefined,
          outcome: outcomeFilter || undefined,
          search: search.trim() || undefined,
        });
        setLogs(res.data);
        setPagination(res.pagination);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to load audit logs.'
        );
      } finally {
        setIsLoading(false);
      }
    },
    [actionFilter, outcomeFilter, search]
  );

  useEffect(() => {
    let active = true;
    listAuditLogs({
      page,
      limit: 20,
      action: actionFilter || undefined,
      outcome: outcomeFilter || undefined,
      search: search.trim() || undefined,
    })
      .then((res) => {
        if (active) {
          setLogs(res.data);
          setPagination(res.pagination);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Unable to load audit logs.'
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, actionFilter, outcomeFilter, search]);

  return (
    <RoleGuard allowedRoles={['SYSTEM_ADMIN']}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Audit &amp; Security Logs
            </h1>
            <p className="text-sm text-muted-foreground">
              Immutable trail of authentication, session, and administrative
              events across SEIMS.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void fetchLogs(page)}
          >
            Refresh
          </Button>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="grid gap-4 pt-6 sm:grid-cols-3">
            <Input
              label="Search"
              placeholder="Action, IP address, or user ID..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            <Select
              label="Action"
              value={actionFilter}
              options={ACTION_OPTIONS}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setPage(1);
              }}
            />
            <Select
              label="Outcome"
              value={outcomeFilter}
              options={OUTCOME_OPTIONS}
              onChange={(e) => {
                setOutcomeFilter(
                  e.target.value as '' | 'SUCCESS' | 'FAILURE'
                );
                setPage(1);
              }}
            />
          </CardContent>
        </Card>

        {error && (
          <Alert variant="error" title="Could not load audit logs">
            {error}
          </Alert>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Log Entries</CardTitle>
            <CardDescription>
              {pagination
                ? `Showing ${logs.length} of ${pagination.totalItems} total record(s).`
                : 'Recent system activity.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <PageLoader message="Loading audit logs..." />
            ) : logs.length === 0 ? (
              <EmptyState
                title="No audit logs found"
                description="Try adjusting your filters or wait for system activity."
              />
            ) : (
              <div className="space-y-4">
                <div className="overflow-x-auto rounded-lg border border-border">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 font-medium">Timestamp</th>
                        <th className="px-4 py-3 font-medium">Action</th>
                        <th className="px-4 py-3 font-medium">Outcome</th>
                        <th className="px-4 py-3 font-medium">Actor</th>
                        <th className="px-4 py-3 font-medium">IP Address</th>
                        <th className="px-4 py-3 font-medium">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {logs.map((log) => (
                        <tr key={log.id} className="hover:bg-muted/30">
                          <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                            {formatDate(log.createdAt)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 font-medium text-foreground">
                            {formatEnum(log.action)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <Badge
                              variant={
                                log.outcome === 'SUCCESS'
                                  ? 'success'
                                  : 'destructive'
                              }
                            >
                              {log.outcome}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {log.actorName ? (
                              <div>
                                <p className="font-medium text-foreground">
                                  {log.actorName}
                                </p>
                                <p className="text-muted-foreground">
                                  {log.actorEmail}
                                </p>
                              </div>
                            ) : (
                              <span className="text-muted-foreground">
                                {log.actorId ?? 'System / Anonymous'}
                              </span>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                            {log.ipAddress ?? '—'}
                          </td>
                          <td className="max-w-xs truncate px-4 py-3 font-mono text-xs text-muted-foreground">
                            {log.metadata
                              ? JSON.stringify(log.metadata)
                              : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {pagination && pagination.totalPages > 1 && (
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-xs text-muted-foreground">
                      Page {pagination.page} of {pagination.totalPages}
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={!pagination.hasPrevPage}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                      >
                        Previous
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={!pagination.hasNextPage}
                        onClick={() => setPage((p) => p + 1)}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </RoleGuard>
  );
}
