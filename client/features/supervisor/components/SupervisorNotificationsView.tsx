'use client';

import { useState } from 'react';
import Link from 'next/link';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { cn, formatEnum } from '@/lib/utils';
import { getSupervisorErrorMessage } from '../api/supervisor.api';
import { useSupervisorNotifications } from '../hooks/useSupervisorNotifications';
import type { SupervisorNotificationCategory } from '../types/supervisor.types';

const CATEGORY_BADGE: Record<SupervisorNotificationCategory, BadgeVariant> = {
  ASSIGNMENT: 'primary',
  STUDENT: 'primary',
  TASK: 'primary',
  VISIT: 'warning',
  MESSAGE: 'secondary',
  ATTENDANCE: 'destructive',
  EVALUATION: 'success',
  FINAL_REPORT: 'outline',
};

const CATEGORY_OPTIONS: Array<{
  value: SupervisorNotificationCategory | '';
  label: string;
}> = [
  { value: '', label: 'All Categories' },
  { value: 'ASSIGNMENT', label: 'Assignments' },
  { value: 'STUDENT', label: 'Student Assignments' },
  { value: 'TASK', label: 'Tasks & Submissions' },
  { value: 'VISIT', label: 'Supervision Visits' },
  { value: 'MESSAGE', label: 'Advisor Messages' },
  { value: 'ATTENDANCE', label: 'Attendance Alerts' },
  { value: 'EVALUATION', label: 'Evaluations' },
  { value: 'FINAL_REPORT', label: 'Final Reports' },
];

function formatNotificationTime(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function SupervisorNotificationsView() {
  const {
    items,
    unreadCount,
    totalCount,
    categoryFilter,
    unreadOnly,
    isLoading,
    error,
    setCategoryFilter,
    setUnreadOnly,
    refresh,
    markAsRead,
    markAllAsRead,
  } = useSupervisorNotifications();

  const [actionError, setActionError] = useState<string | null>(null);
  const [isMarkingAll, setIsMarkingAll] = useState(false);

  const handleMarkOne = async (notificationId: string) => {
    setActionError(null);
    try {
      await markAsRead(notificationId);
    } catch (err: unknown) {
      setActionError(
        getSupervisorErrorMessage(err, 'Could not mark notification as read.')
      );
    }
  };

  const handleMarkAll = async () => {
    setActionError(null);
    setIsMarkingAll(true);
    try {
      await markAllAsRead();
    } catch (err: unknown) {
      setActionError(
        getSupervisorErrorMessage(
          err,
          'Could not mark all notifications as read.'
        )
      );
    } finally {
      setIsMarkingAll(false);
    }
  };

  return (
    <RoleGuard allowedRoles={['SUPERVISOR']}>
      <div className="mx-auto max-w-5xl space-y-5 p-4 md:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              href="/supervisor"
              className="text-xs font-medium text-primary hover:underline"
            >
              &larr; Back to Supervisor Dashboard
            </Link>
            <div className="mt-1 flex items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Notifications
              </h1>
              <Badge variant={unreadCount > 0 ? 'warning' : 'outline'}>
                {unreadCount} unread
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              Real-time updates for assigned students, task submissions,
              supervision visit requests, advisor messages, absence alerts, and
              final submissions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              isLoading={isMarkingAll}
              disabled={unreadCount === 0}
              onClick={() => void handleMarkAll()}
            >
              Mark All Read
            </Button>
            <Link
              href="/supervisor"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Dashboard
            </Link>
          </div>
        </div>

        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="w-56">
                <Select
                  value={categoryFilter}
                  onChange={(e) =>
                    setCategoryFilter(
                      e.target.value as SupervisorNotificationCategory | ''
                    )
                  }
                  options={CATEGORY_OPTIONS}
                />
              </div>

              <div className="inline-flex rounded-lg border border-border bg-muted/40 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setUnreadOnly(false)}
                  className={cn(
                    'rounded-md px-3 py-1.5 font-medium transition',
                    !unreadOnly
                      ? 'bg-card text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  All ({totalCount})
                </button>
                <button
                  type="button"
                  onClick={() => setUnreadOnly(true)}
                  className={cn(
                    'rounded-md px-3 py-1.5 font-medium transition',
                    unreadOnly
                      ? 'bg-card text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  Unread ({unreadCount})
                </button>
              </div>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void refresh()}
            >
              Refresh
            </Button>
          </CardContent>
        </Card>

        {(error || actionError) && (
          <Alert variant="error">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{actionError ?? error}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void refresh()}
              >
                Retry
              </Button>
            </div>
          </Alert>
        )}

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6">
                <PageLoader message="Loading supervisor notifications..." />
              </div>
            ) : items.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title={
                    unreadOnly
                      ? 'No unread notifications'
                      : 'No notifications yet'
                  }
                  description={
                    unreadOnly
                      ? 'You are completely caught up on tasks, visits, messages, and attendance alerts.'
                      : 'Activity from students, academic advisors, and attendance alerts will appear here.'
                  }
                />
              </div>
            ) : (
              <div className="divide-y divide-border">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className={cn(
                      'flex flex-col gap-3 border-l-4 p-4 transition-colors sm:flex-row sm:items-center sm:justify-between sm:px-5',
                      item.isRead
                        ? 'border-l-transparent bg-card hover:bg-muted/20'
                        : 'border-l-primary bg-primary/5 hover:bg-primary/10'
                    )}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {!item.isRead && (
                          <span
                            aria-label="Unread"
                            className="h-2 w-2 shrink-0 rounded-full bg-primary"
                          />
                        )}
                        <span className="text-sm font-semibold text-foreground">
                          {item.title}
                        </span>
                        <Badge variant={CATEGORY_BADGE[item.category]}>
                          {formatEnum(item.category)}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {formatNotificationTime(item.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm text-foreground/85">
                        {item.message}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {!item.isRead && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleMarkOne(item.id)}
                        >
                          Mark read
                        </Button>
                      )}
                      <Link
                        href={item.actionUrl}
                        onClick={() => {
                          if (!item.isRead) {
                            void handleMarkOne(item.id);
                          }
                        }}
                        className={buttonVariants({
                          variant: item.isRead ? 'outline' : 'primary',
                          size: 'sm',
                        })}
                      >
                        Open
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </RoleGuard>
  );
}
