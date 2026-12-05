'use client';

import React from 'react';
import { Alert } from '@/components/feedback/alert';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { formatDate, formatEnum } from '@/lib/utils';
import type { CompanyVerificationStatusDetail } from '../types/companies.types';

interface PartnershipStatusCardProps {
  status: CompanyVerificationStatusDetail;
}

function getPartnershipVariant(
  value: string
): 'success' | 'warning' | 'destructive' | 'outline' {
  if (value === 'ACTIVE') return 'success';
  if (value === 'PENDING') return 'warning';
  if (value === 'SUSPENDED' || value === 'EXPIRED') return 'destructive';
  return 'outline';
}

function getVerificationVariant(
  value: string
): 'success' | 'warning' | 'destructive' | 'outline' {
  if (value === 'VERIFIED') return 'success';
  if (value === 'PENDING_VERIFICATION') return 'warning';
  if (value === 'REJECTED') return 'destructive';
  return 'outline';
}

export function PartnershipStatusCard({ status }: PartnershipStatusCardProps) {
  return (
    <Card className="border-t-4 border-t-secondary">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Verification & Partnership Status</CardTitle>
            <CardDescription>
              University partnership validity, profile verification progress, and
              recent audit activity.
            </CardDescription>
          </div>
          <Badge
            variant={status.canAccessInternshipFeatures ? 'success' : 'warning'}
          >
            {status.canAccessInternshipFeatures
              ? 'Internship Access Unlocked'
              : 'Internship Access Restricted'}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Status Summary Grid */}
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-border bg-muted/40 p-3">
            <p className="text-xs font-medium text-muted-foreground">
              Profile Completion
            </p>
            <div className="mt-1.5">
              <Badge variant={status.isProfileCompleted ? 'success' : 'warning'}>
                {status.isProfileCompleted ? 'Completed' : 'Incomplete'}
              </Badge>
            </div>
            {status.profileCompletedAt && (
              <p className="mt-1.5 text-xs text-muted-foreground">
                Completed {formatDate(status.profileCompletedAt)}
              </p>
            )}
          </div>

          <div className="rounded-lg border border-border bg-muted/40 p-3">
            <p className="text-xs font-medium text-muted-foreground">
              Profile Verification
            </p>
            <div className="mt-1.5">
              <Badge variant={getVerificationVariant(status.verificationStatus)}>
                {formatEnum(status.verificationStatus)}
              </Badge>
            </div>
            {status.verifiedAt ? (
              <p className="mt-1.5 text-xs text-muted-foreground">
                Verified {formatDate(status.verifiedAt)}
              </p>
            ) : (
              <p className="mt-1.5 text-xs text-muted-foreground">
                Reviewed by Department Head
              </p>
            )}
          </div>

          <div className="rounded-lg border border-border bg-muted/40 p-3">
            <p className="text-xs font-medium text-muted-foreground">
              University Partnership
            </p>
            <div className="mt-1.5">
              <Badge variant={getPartnershipVariant(status.partnershipStatus)}>
                {formatEnum(status.partnershipStatus)}
              </Badge>
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
              {status.mouReferenceNumber
                ? `MoU: ${status.mouReferenceNumber}`
                : 'MoU reference not recorded'}
            </p>
          </div>
        </div>

        {/* MoU Validity Window */}
        {(status.mouStartDate || status.mouEndDate) && (
          <div className="flex flex-wrap gap-6 rounded-lg border border-border px-4 py-3 text-xs text-muted-foreground">
            {status.mouStartDate && (
              <div>
                <span className="font-medium text-foreground">MoU Start Date:</span>{' '}
                {formatDate(status.mouStartDate)}
              </div>
            )}
            {status.mouEndDate && (
              <div>
                <span className="font-medium text-foreground">MoU Expiry Date:</span>{' '}
                {formatDate(status.mouEndDate)}
              </div>
            )}
          </div>
        )}

        {/* Verification Note from Department Head */}
        {status.verificationNote && (
          <Alert
            variant={status.verificationStatus === 'REJECTED' ? 'error' : 'info'}
            title="Department Head Review Note"
          >
            {status.verificationNote}
          </Alert>
        )}

        {/* Access Restriction Reasons */}
        {!status.canAccessInternshipFeatures && status.blockingReasons.length > 0 && (
          <Alert variant="warning" title="Pending Requirements for Internship Access">
            <ul className="list-disc space-y-1 pl-4 text-xs">
              {status.blockingReasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </Alert>
        )}

        {/* Recent Audit Logs */}
        {status.recentAuditLogs.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Recent Profile & Verification History
            </h4>
            <div className="divide-y divide-border rounded-lg border border-border">
              {status.recentAuditLogs.slice(0, 5).map((log) => (
                <div
                  key={log.id}
                  className="flex flex-col gap-1 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-xs font-medium text-foreground">
                      {formatEnum(log.action)}
                    </p>
                    {log.note && (
                      <p className="text-xs text-muted-foreground">{log.note}</p>
                    )}
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatDate(log.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
