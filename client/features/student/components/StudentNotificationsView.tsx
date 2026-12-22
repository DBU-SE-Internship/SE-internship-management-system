'use client';

import Link from 'next/link';
import React from 'react';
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
import { useStudentNotifications } from '../hooks/useStudentNotifications';
import type { NotificationCategoryType } from '../types/student.types';

const TYPE_OPTIONS: Array<{
  value: NotificationCategoryType | 'ALL';
  label: string;
}> = [
  { value: 'ALL', label: 'All' },
  { value: 'PLACEMENT', label: 'Placement' },
  { value: 'TASK', label: 'Tasks' },
  { value: 'REPORT', label: 'Reports' },
  { value: 'DEFENSE', label: 'Defense' },
  { value: 'APPEAL', label: 'Appeals' },
  { value: 'SYSTEM', label: 'System & Grades' },
];

const TYPE_BADGE_VARIANTS: Record<NotificationCategoryType, BadgeVariant> = {
  PLACEMENT: 'primary',
  TASK: 'secondary',
  REPORT: 'success',
  DEFENSE: 'warning',
  APPEAL: 'destructive',
  SYSTEM: 'outline',
};

const TYPE_LABELS: Record<NotificationCategoryType, string> = {
  PLACEMENT: 'Placement',
  TASK: 'Task',
  REPORT: 'Report',
  DEFENSE: 'Defense',
  APPEAL: 'Appeal',
  SYSTEM: 'System',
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

export function StudentNotificationsView() {
  const {
    items,
    unreadCount,
    totalCount,
    typeFilter,
    unreadOnly,
    isLoading,
    mutatingId,
    isMarkingAll,
    isClearingAll,
    errorMessage,
    updateTypeFilter,
    toggleUnreadOnly,
    markAsRead,
    markAllAsRead,
    clearNotification,
    clearAllNotifications,
    refresh,
  } = useStudentNotifications();

  return (
    <RoleGuard allowedRoles={['STUDENT']}>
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
              disabled={unreadCount === 0 || isMarkingAll || isClearingAll}
              isLoading={isMarkingAll}
              onClick={() => void markAllAsRead()}
            >
              Mark All as Read
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={totalCount === 0 || isClearingAll || isMarkingAll}
              isLoading={isClearingAll}
              onClick={() => void clearAllNotifications()}
            >
              Clear All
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
            {TYPE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => updateTypeFilter(option.value)}
                className={cn(
                  'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                  typeFilter === option.value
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
            onClick={() => toggleUnreadOnly(!unreadOnly)}
          >
            {unreadOnly ? 'Showing Unread Only' : 'Filter: Unread Only'}
          </Button>
        </div>

        {errorMessage && (
          <Alert variant="error" title="Could not load notifications">
            <p>{errorMessage}</p>
          </Alert>
        )}

        {isLoading ? (
          <PageLoader message="Loading notifications..." />
        ) : items.length === 0 ? (
          <EmptyState
            title="No Notifications Found"
            action={
              typeFilter !== 'ALL' || unreadOnly ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    updateTypeFilter('ALL');
                    toggleUnreadOnly(false);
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
                        <Badge variant={TYPE_BADGE_VARIANTS[item.type]}>
                          {TYPE_LABELS[item.type]}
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

                      {item.isRead && item.readAt && (
                        <p className="text-xs text-muted-foreground">
                          Read {formatDateTime(item.readAt)}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                      <Link href={item.actionHref}>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            if (!item.isRead) {
                              void markAsRead(item.id);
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
                          disabled={isMutating || isClearingAll}
                          isLoading={isMutating}
                          onClick={() => void markAsRead(item.id)}
                        >
                          Mark as Read
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={isMutating || isClearingAll}
                        isLoading={isMutating}
                        onClick={() => void clearNotification(item.id)}
                      >
                        Clear
                      </Button>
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
