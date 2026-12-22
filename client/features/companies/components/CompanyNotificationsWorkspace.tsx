'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { BackLink } from '@/components/ui/back-link';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { formatDate } from '@/lib/utils';
import { useCompanyNotifications } from '../hooks/useCompanyPlacements';

const PAGE_SIZE = 10;

export function CompanyNotificationsWorkspace() {
  const [page, setPage] = useState(1);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isMarkingAll, setIsMarkingAll] = useState(false);

  const {
    notifications,
    unreadCount,
    pagination,
    isLoading,
    errorMessage,
    refresh,
    markRead,
    markAllRead,
  } = useCompanyNotifications(page, PAGE_SIZE, unreadOnly);

  async function handleMarkRead(notificationId: string) {
    setActionError(null);
    setBusyId(notificationId);
    try {
      await markRead(notificationId);
    } catch (error: unknown) {
      setActionError(
        error instanceof Error
          ? error.message
          : 'Unable to update notification status.'
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleMarkAllRead() {
    setActionError(null);
    setIsMarkingAll(true);
    try {
      await markAllRead();
    } catch (error: unknown) {
      setActionError(
        error instanceof Error
          ? error.message
          : 'Unable to mark notifications as read.'
      );
    } finally {
      setIsMarkingAll(false);
    }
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
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Placement Notifications
              </h1>
              {unreadCount > 0 && (
                <Badge variant="warning">{unreadCount} unread</Badge>
              )}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Alerts triggered when the Department Head officially finalizes new
              student placements for your company.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant={unreadOnly ? 'primary' : 'outline'}
              onClick={() => {
                setUnreadOnly((v) => !v);
                setPage(1);
              }}
            >
              {unreadOnly ? 'Showing unread' : 'Unread only'}
            </Button>
            {unreadCount > 0 && (
              <Button
                size="sm"
                variant="outline"
                isLoading={isMarkingAll}
                onClick={() => void handleMarkAllRead()}
              >
                Mark all read
              </Button>
            )}
          </div>
        </div>

        {actionError && (
          <Alert variant="error" title="Notification update failed">
            {actionError}
          </Alert>
        )}

        {isLoading ? (
          <PageLoader message="Loading placement notifications..." />
        ) : errorMessage ? (
          <Alert variant="error" title="Could not load notifications">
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
        ) : notifications.length === 0 ? (
          <EmptyState
            title={
              unreadOnly
                ? 'No unread notifications'
                : 'No assignment notifications yet'
            }
            description={
              unreadOnly
                ? 'You have read all student placement notifications.'
                : 'You will be notified here whenever the Department Head finalizes new student placements for your company.'
            }
            action={
              unreadOnly ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setUnreadOnly(false);
                    setPage(1);
                  }}
                >
                  Show all notifications
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="space-y-3">
            {notifications.map((item) => (
              <article
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-5"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-foreground">
                      {item.title}
                    </h2>
                    <Badge variant={item.isRead ? 'outline' : 'warning'}>
                      {item.isRead ? 'Read' : 'New'}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{item.message}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.academicYear}
                    {item.assignedTechnicalArea
                      ? ` · ${item.assignedTechnicalArea}`
                      : ''}{' '}
                    · {formatDate(item.createdAt)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!item.isRead && (
                    <Button
                      size="sm"
                      variant="outline"
                      isLoading={busyId === item.id}
                      onClick={() => void handleMarkRead(item.id)}
                    >
                      Mark read
                    </Button>
                  )}
                  <Link
                    href={`/company-rep/students/${encodeURIComponent(item.placementId)}`}
                    className={buttonVariants({ variant: 'primary', size: 'sm' })}
                    onClick={() => {
                      if (!item.isRead) {
                        void markRead(item.id).catch(() => undefined);
                      }
                    }}
                  >
                    View placement
                  </Link>
                </div>
              </article>
            ))}

            {pagination && pagination.totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <p className="text-sm text-muted-foreground">
                  Page {pagination.page} of {pagination.totalPages} (
                  {pagination.totalItems} total)
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!pagination.hasPrevPage}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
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
      </div>
    </RoleGuard>
  );
}
