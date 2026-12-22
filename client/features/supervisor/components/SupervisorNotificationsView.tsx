'use client';

import { useState } from 'react';
import Link from 'next/link';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { cn, formatDate } from '@/lib/utils';
import { getSupervisorErrorMessage } from '../api/supervisor.api';
import { useSupervisorNotifications } from '../hooks/useSupervisorNotifications';
import type { SupervisorNotificationCategory } from '../types/supervisor.types';

const CATEGORY_OPTIONS: Array<{
  value: SupervisorNotificationCategory | '';
  label: string;
}> = [
  { value: '', label: 'All' },
  { value: 'ASSIGNMENT', label: 'Assignments' },
  { value: 'STUDENT', label: 'Students' },
  { value: 'TASK', label: 'Tasks' },
  { value: 'VISIT', label: 'Visits' },
  { value: 'MESSAGE', label: 'Messages' },
  { value: 'ATTENDANCE', label: 'Attendance' },
  { value: 'EVALUATION', label: 'Evaluations' },
  { value: 'FINAL_REPORT', label: 'Final Reports' },
];

const CATEGORY_BADGE_VARIANTS: Record<
  SupervisorNotificationCategory,
  BadgeVariant
> = {
  ASSIGNMENT: 'primary',
  STUDENT: 'primary',
  TASK: 'secondary',
  VISIT: 'warning',
  MESSAGE: 'outline',
  ATTENDANCE: 'destructive',
  EVALUATION: 'success',
  FINAL_REPORT: 'success',
};

const CATEGORY_LABELS: Record<SupervisorNotificationCategory, string> = {
  ASSIGNMENT: 'Assignment',
  STUDENT: 'Student',
  TASK: 'Task',
  VISIT: 'Visit',
  MESSAGE: 'Message',
  ATTENDANCE: 'Attendance',
  EVALUATION: 'Evaluation',
  FINAL_REPORT: 'Final Report',
};

function formatDateTime(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return formatDate(iso);
  }
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsed);
}

export function SupervisorNotificationsView() {
  const {
    items,
    unreadCount,
    totalCount,
    categoryFilter,
    unreadOnly,
    isLoading,
    mutatingId,
    isMarkingAll,
    error,
    setCategoryFilter,
    setUnreadOnly,
    refresh,
    markAsRead,
    markAllAsRead,
  } = useSupervisorNotifications();

  const [actionError, setActionError] = useState<string | null>(null);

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
    try {
      await markAllAsRead();
    } catch (err: unknown) {
      setActionError(
        getSupervisorErrorMessage(
          err,
          'Could not mark all notifications as read.'
        )
      );
    }
  };

  const displayedError = actionError ?? error;

  return (
    <RoleGuard allowedRoles={['SUPERVISOR']}>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Notifications
            </h1>
            <Badge variant={unreadCount > 0 ? 'primary' : 'outline'}>
              {unreadCount} Unread
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={refresh}
              disabled={isLoading}
            >
              Refresh
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={unreadCount === 0 || isMarkingAll}
              isLoading={isMarkingAll}
              onClick={() => void handleMarkAll()}
            >
              Mark All as Read
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Notifications</CardDescription>
              <CardTitle className="text-2xl">{totalCount}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Unread Alerts</CardDescription>
              <CardTitle className="text-2xl text-primary">
                {unreadCount}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Read Alerts</CardDescription>
              <CardTitle className="text-2xl">
                {Math.max(0, totalCount - unreadCount)}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div className="flex flex-wrap gap-2">
            {CATEGORY_OPTIONS.map((option) => (
              <button
                key={option.value || 'ALL'}
                type="button"
                onClick={() => setCategoryFilter(option.value)}
                className={cn(
                  'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                  categoryFilter === option.value
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                {option.label}
              </button>
            ))}
          </div>

          <Button
            type="button"
            size="sm"
            variant={unreadOnly ? 'primary' : 'outline'}
            onClick={() => setUnreadOnly(!unreadOnly)}
          >
            {unreadOnly ? 'Showing Unread Only' : 'Filter: Unread Only'}
          </Button>
        </div>

        {displayedError && (
          <Alert variant="error" title="Could not load notifications">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p>{displayedError}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={refresh}
              >
                Retry
              </Button>
            </div>
          </Alert>
        )}

        {isLoading ? (
          <PageLoader message="Loading notifications..." />
        ) : items.length === 0 ? (
          <EmptyState
            title="No Notifications Found"
            action={
              categoryFilter !== '' || unreadOnly ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setCategoryFilter('');
                    setUnreadOnly(false);
                  }}
                >
                  Clear Filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="space-y-3">
            {items.map((item) => {
              const isMutating = mutatingId === item.id;
              return (
                <Card
                  key={item.id}
                  className={cn(
                    'transition-colors',
                    !item.isRead && 'border-primary/40 bg-primary-light/20'
                  )}
                >
                  <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {!item.isRead && (
                          <span
                            className="h-2.5 w-2.5 rounded-full bg-primary"
                            aria-label="Unread notification"
                          />
                        )}
                        <Badge variant={CATEGORY_BADGE_VARIANTS[item.category]}>
                          {CATEGORY_LABELS[item.category]}
                        </Badge>
                        <Badge variant={item.isRead ? 'outline' : 'primary'}>
                          {item.isRead ? 'Read' : 'Unread'}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {formatDateTime(item.createdAt)}
                        </span>
                      </div>

                      <h2 className="text-base font-semibold text-foreground">
                        {item.title}
                      </h2>
                      <p className="text-sm text-muted-foreground">
                        {item.message}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                      <Link href={item.actionUrl}>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            if (!item.isRead) {
                              void handleMarkOne(item.id);
                            }
                          }}
                        >
                          Open
                        </Button>
                      </Link>
                      {!item.isRead && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={isMutating || isMarkingAll}
                          isLoading={isMutating}
                          onClick={() => void handleMarkOne(item.id)}
                        >
                          Mark as Read
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </RoleGuard>
  );
}
