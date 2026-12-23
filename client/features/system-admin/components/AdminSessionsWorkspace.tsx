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
import { formatDate, formatEnum } from '@/lib/utils';
import type { PaginationMeta } from '@/types/api.types';
import {
  listAdminSessions,
  revokeAdminSession,
} from '../api/system-admin.api';
import type { AdminSessionListItem } from '../types/system-admin.types';

export function AdminSessionsWorkspace() {
  const [sessions, setSessions] = useState<AdminSessionListItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const refreshSessions = useCallback(
    async (targetPage: number) => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await listAdminSessions({
          page: targetPage,
          limit: 20,
          search: search.trim() || undefined,
        });
        setSessions(res.data);
        setPagination(res.pagination);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load active sessions.'
        );
      } finally {
        setIsLoading(false);
      }
    },
    [search]
  );

  useEffect(() => {
    let active = true;
    listAdminSessions({
      page,
      limit: 20,
      search: search.trim() || undefined,
    })
      .then((res) => {
        if (active) {
          setSessions(res.data);
          setPagination(res.pagination);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load active sessions.'
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, search]);

  const handleRevoke = async (sessionItem: AdminSessionListItem) => {
    setRevokingId(sessionItem.id);
    setError(null);
    setMessage(null);
    try {
      await revokeAdminSession(sessionItem.id);
      setMessage(`Revoked session for ${sessionItem.userEmail}.`);
      await refreshSessions(page);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to revoke session.'
      );
    } finally {
      setRevokingId(null);
    }
  };

  return (
    <RoleGuard allowedRoles={['SYSTEM_ADMIN']}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Active Sessions
            </h1>
            <p className="text-sm text-muted-foreground">
              Inspect live sessions across SEIMS and force-revoke compromised
              devices.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refreshSessions(page)}
          >
            Refresh
          </Button>
        </div>

        <Card>
          <CardContent className="pt-6">
            <div className="max-w-md">
              <Input
                label="Search User"
                placeholder="Name, email, or identifier..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </CardContent>
        </Card>

        {message && (
          <Alert variant="success" title="Session revoked">
            {message}
          </Alert>
        )}
        {error && (
          <Alert variant="error" title="Error">
            {error}
          </Alert>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Live Sessions</CardTitle>
            <CardDescription>
              {pagination
                ? `Showing ${sessions.length} of ${pagination.totalItems} active session(s).`
                : 'Non-expired sessions.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <PageLoader message="Loading active sessions..." />
            ) : sessions.length === 0 ? (
              <EmptyState
                title="No active sessions found"
                description="There are no matching active sessions."
              />
            ) : (
              <div className="space-y-4">
                <div className="overflow-x-auto rounded-lg border border-border">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 font-medium">User</th>
                        <th className="px-4 py-3 font-medium">Role</th>
                        <th className="px-4 py-3 font-medium">IP / Agent</th>
                        <th className="px-4 py-3 font-medium">Expires</th>
                        <th className="px-4 py-3 font-medium text-right">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {sessions.map((item) => (
                        <tr key={item.id} className="hover:bg-muted/30">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-foreground">
                                {item.userName}
                              </span>
                              {item.isCurrent && (
                                <Badge variant="success">Current</Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {item.userEmail}
                            </p>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <Badge variant="primary">
                              {formatEnum(item.userRole)}
                            </Badge>
                          </td>
                          <td className="max-w-xs px-4 py-3 text-xs text-muted-foreground">
                            <p>{item.ipAddress ?? 'IP unavailable'}</p>
                            <p className="truncate">
                              {item.userAgent ?? 'Unknown agent'}
                            </p>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                            {formatDate(item.expiresAt)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right">
                            <Button
                              type="button"
                              size="sm"
                              variant="destructive"
                              disabled={item.isCurrent || revokingId === item.id}
                              isLoading={revokingId === item.id}
                              onClick={() => void handleRevoke(item)}
                            >
                              {item.isCurrent ? 'Current Session' : 'Revoke'}
                            </Button>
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
