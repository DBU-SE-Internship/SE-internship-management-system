'use client';

import React, { useState } from 'react';
import { RoleGuard } from '@/components/auth/role-guard';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { formatDate, formatEnum } from '@/lib/utils';
import type {
  ApplicationStatus,
  StudentApplicationItem,
} from '../types/student.types';

interface MyApplicationsPanelProps {
  applications: StudentApplicationItem[];
  statusFilter: ApplicationStatus | undefined;
  isLoading: boolean;
  withdrawingId: string | null;
  errorMessage: string | null;
  onStatusFilterChange: (status?: ApplicationStatus) => void;
  onWithdraw: (applicationId: string) => Promise<void>;
  onRetry: () => void;
  onBrowseCompanies: () => void;
}

const STATUS_TABS: { label: string; value: ApplicationStatus | undefined }[] = [
  { label: 'All', value: undefined },
  { label: 'Pending', value: 'PENDING' },
  { label: 'Approved', value: 'APPROVED' },
  { label: 'Rejected', value: 'REJECTED' },
  { label: 'Withdrawn', value: 'WITHDRAWN' },
];

const STATUS_BADGE_VARIANTS: Record<ApplicationStatus, BadgeVariant> = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'destructive',
  WITHDRAWN: 'default',
};

const API_ORIGIN = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'
).replace(/\/api$/, '');

function formatPriorityLabel(priority: number): string {
  if (priority === 1) return '1st Choice';
  if (priority === 2) return '2nd Choice';
  if (priority === 3) return '3rd Choice';
  return `${priority}th Choice`;
}

export function MyApplicationsPanel({
  applications,
  statusFilter,
  isLoading,
  withdrawingId,
  errorMessage,
  onStatusFilterChange,
  onWithdraw,
  onRetry,
  onBrowseCompanies,
}: MyApplicationsPanelProps) {
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleConfirmWithdraw = async (applicationId: string) => {
    setActionError(null);
    try {
      await onWithdraw(applicationId);
      setConfirmingId(null);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to withdraw application.';
      setActionError(message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-3">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_TABS.map((tab) => {
            const isActive = statusFilter === tab.value;
            return (
              <Button
                key={tab.label}
                size="sm"
                variant={isActive ? 'primary' : 'outline'}
                onClick={() => onStatusFilterChange(tab.value)}
              >
                {tab.label}
              </Button>
            );
          })}
        </div>
        <span className="text-xs text-muted-foreground">
          {applications.length} application{applications.length === 1 ? '' : 's'}
        </span>
      </div>

      {actionError && (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive"
        >
          {actionError}
        </div>
      )}

      {isLoading ? (
        <PageLoader message="Loading your submitted applications..." />
      ) : errorMessage ? (
        <EmptyState
          title="Could not load applications"
          description={errorMessage}
          action={
            <Button variant="outline" onClick={onRetry}>
              Retry
            </Button>
          }
        />
      ) : applications.length === 0 ? (
        <EmptyState
          title={
            statusFilter
              ? `No ${formatEnum(statusFilter).toLowerCase()} applications`
              : 'No internship applications submitted yet'
          }
          description={
            statusFilter
              ? 'Try selecting a different application status filter.'
              : 'Browse approved partner companies and submit your placement request.'
          }
          action={
            statusFilter ? (
              <Button
                variant="outline"
                onClick={() => onStatusFilterChange(undefined)}
              >
                Show All Applications
              </Button>
            ) : (
              <Button onClick={onBrowseCompanies}>Browse Companies</Button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {applications.map((application) => {
            const isPending = application.status === 'PENDING';
            const isConfirming = confirmingId === application.id;
            const isWithdrawingThis = withdrawingId === application.id;

            return (
              <Card key={application.id} className="flex flex-col justify-between">
                <div>
                  <CardHeader className="space-y-2 pb-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="primary">
                          {application.industrySector}
                        </Badge>
                        <Badge variant="secondary">
                          {formatPriorityLabel(application.priority)}
                        </Badge>
                      </div>
                      <Badge variant={STATUS_BADGE_VARIANTS[application.status]}>
                        {formatEnum(application.status)}
                      </Badge>
                    </div>
                    <CardTitle className="text-base">
                      {application.companyName}
                    </CardTitle>
                    <CardDescription>
                      {application.address} · Academic Year {application.academicYear}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-3 text-xs">
                    <div className="grid grid-cols-2 gap-2 rounded-md bg-muted/60 px-3 py-2">
                      <div>
                        <p className="text-muted-foreground">Preferred Position</p>
                        <p className="font-medium text-foreground">
                          {application.preferredPosition ?? 'Any open role'}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Preferred Location</p>
                        <p className="font-medium text-foreground">
                          {application.preferredLocation}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Submitted on</p>
                        <p className="font-medium text-foreground">
                          {formatDate(application.createdAt)}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Profile CGPA</p>
                        <p className="font-medium text-foreground">
                          {application.cgpaSnapshot !== null
                            ? application.cgpaSnapshot.toFixed(2)
                            : 'N/A'}
                        </p>
                      </div>
                    </div>

                    {application.skills.length > 0 && (
                      <div className="space-y-1">
                        <p className="font-medium uppercase tracking-wide text-muted-foreground">
                          Submitted Skills
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {application.skills.map((skill) => (
                            <span
                              key={skill}
                              className="rounded-full bg-primary-light px-2.5 py-0.5 text-[11px] font-medium text-primary"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {application.resumeUrl && (
                      <div className="flex items-center justify-between rounded-md border border-border bg-background px-3 py-2">
                        <span className="truncate font-medium text-foreground">
                          Resume: {application.resumeFileName ?? 'Attachment'}
                        </span>
                        <a
                          href={`${API_ORIGIN}${application.resumeUrl}`}
                          target="_blank"
                          rel="noreferrer"
                          className="shrink-0 font-medium text-primary hover:underline"
                        >
                          View / Download
                        </a>
                      </div>
                    )}

                    {application.previousExperience && (
                      <div className="space-y-1">
                        <p className="font-medium uppercase tracking-wide text-muted-foreground">
                          Previous Experience
                        </p>
                        <p className="rounded-md bg-background p-2 text-foreground">
                          {application.previousExperience}
                        </p>
                      </div>
                    )}

                    {application.certificateUrl && (
                      <div className="flex items-center justify-between rounded-md border border-border bg-background px-3 py-2">
                        <span className="truncate font-medium text-foreground">
                          Certificate: {application.certificateFileName ?? 'Attachment'}
                        </span>
                        <a
                          href={`${API_ORIGIN}${application.certificateUrl}`}
                          target="_blank"
                          rel="noreferrer"
                          className="shrink-0 font-medium text-primary hover:underline"
                        >
                          View / Download
                        </a>
                      </div>
                    )}

                    {application.coverNote && (
                      <div className="space-y-1">
                        <p className="font-medium uppercase tracking-wide text-muted-foreground">
                          Your Cover Note
                        </p>
                        <p className="rounded-md border border-border bg-background p-2.5 text-foreground">
                          {application.coverNote}
                        </p>
                      </div>
                    )}

                    {application.reviewNote && (
                      <div className="space-y-1 rounded-md border border-border bg-muted/40 p-2.5">
                        <p className="font-medium text-foreground">
                          Department Head Decision Note
                        </p>
                        <p className="text-muted-foreground">
                          {application.reviewNote}
                        </p>
                        {application.reviewedAt && (
                          <p className="text-[11px] text-muted-foreground">
                            Reviewed on {formatDate(application.reviewedAt)}
                          </p>
                        )}
                      </div>
                    )}
                  </CardContent>
                </div>

                <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                  <span className="text-xs text-muted-foreground">
                    Updated {formatDate(application.updatedAt)}
                  </span>

                  <RoleGuard allowedRoles={['STUDENT']}>
                    {isPending && !isConfirming && (
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={Boolean(withdrawingId)}
                        onClick={() => {
                          setActionError(null);
                          setConfirmingId(application.id);
                        }}
                      >
                        Withdraw Application
                      </Button>
                    )}

                    {isPending && isConfirming && (
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isWithdrawingThis}
                          onClick={() => setConfirmingId(null)}
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          isLoading={isWithdrawingThis}
                          onClick={() => void handleConfirmWithdraw(application.id)}
                        >
                          Confirm Withdraw
                        </Button>
                      </div>
                    )}
                  </RoleGuard>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
