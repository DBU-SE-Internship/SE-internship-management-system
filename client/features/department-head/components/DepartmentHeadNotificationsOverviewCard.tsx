'use client';

import Link from 'next/link';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useDepartmentHeadNotifications } from '../hooks/useDepartmentHeadNotifications';

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : date.toLocaleDateString();
}

export function DepartmentHeadNotificationsOverviewCard() {
  const { items, unreadCount, isLoading, error } =
    useDepartmentHeadNotifications();
  const latestItems = items.slice(0, 3);

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-3">
        <div>
          <CardTitle>Recent notifications</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            {unreadCount} unread notification{unreadCount === 1 ? '' : 's'}
          </p>
        </div>
        <Link
          href="/department-head/notifications"
          className={buttonVariants({ variant: 'outline', size: 'sm' })}
        >
          View all
        </Link>
      </CardHeader>
      <CardContent>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : isLoading ? (
          <PageLoader message="Loading recent notifications..." />
        ) : latestItems.length === 0 ? (
          <EmptyState
            title="No recent notifications"
            description="New appeals, submissions, applications, and placement updates will appear here."
          />
        ) : (
          <div className="divide-y divide-border">
            {latestItems.map((item) => (
              <Link
                key={item.id}
                href={item.actionUrl}
                className={cn(
                  'block space-y-1 py-3 first:pt-0 last:pb-0 hover:bg-muted/30',
                  !item.isRead && 'font-medium'
                )}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={item.isRead ? 'outline' : 'primary'}>
                    {item.category.toLowerCase()}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {formatDate(item.createdAt)}
                  </span>
                </div>
                <p className="text-sm text-foreground">{item.title}</p>
                <p className="line-clamp-2 text-xs text-muted-foreground">
                  {item.message}
                </p>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
