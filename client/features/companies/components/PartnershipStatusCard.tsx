'use client';

import React, { useState } from 'react';
import { Alert } from '@/components/feedback/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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

export function PartnershipStatusCard({ status }: PartnershipStatusCardProps) {
  const [showAllHistory, setShowAllHistory] = useState(false);
  const visibleAuditLogs = showAllHistory
    ? status.recentAuditLogs
    : status.recentAuditLogs.slice(0, 5);

  return (
    <section
      aria-labelledby="partnership-status-heading"
      className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="partnership-status-heading"
            className="text-lg font-semibold text-foreground"
          >
            Partnership &amp; MoU status
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            University partnership validity, profile readiness, and recent audit activity.
          </p>
        </div>
        <Badge variant={status.canAccessInternshipFeatures ? 'success' : 'warning'}>
          {status.canAccessInternshipFeatures
            ? 'Internship access unlocked'
            : 'Internship access restricted'}
        </Badge>
      </div>

      {/* Status Summary Grid */}
      <dl className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-border bg-muted/40 p-4">
          <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Profile completion
          </dt>
          <dd className="mt-2">
            <Badge variant={status.isProfileCompleted ? 'success' : 'warning'}>
              {status.isProfileCompleted ? 'Completed' : 'Incomplete'}
            </Badge>
            <p className="mt-2 text-xs text-muted-foreground">
              {status.profileCompletedAt
                ? `Completed ${formatDate(status.profileCompletedAt)}`
                : 'Complete your profile to manage capacities'}
            </p>
          </dd>
        </div>

        <div className="rounded-lg border border-border bg-muted/40 p-4">
          <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            University partnership
          </dt>
          <dd className="mt-2">
            <Badge variant={getPartnershipVariant(status.partnershipStatus)}>
              {formatEnum(status.partnershipStatus)}
            </Badge>
            <p className="mt-2 text-xs text-muted-foreground">
              {status.mouReferenceNumber
                ? `MoU: ${status.mouReferenceNumber}`
                : 'MoU reference not recorded'}
            </p>
          </dd>
        </div>
      </dl>

      {/* MoU Validity Window */}
      {(status.mouStartDate || status.mouEndDate) && (
        <dl className="grid gap-4 rounded-lg border border-border px-4 py-3 sm:grid-cols-2">
          {status.mouStartDate && (
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                MoU start date
              </dt>
              <dd className="mt-1 text-sm text-foreground">
                {formatDate(status.mouStartDate)}
              </dd>
            </div>
          )}
          {status.mouEndDate && (
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                MoU expiry date
              </dt>
              <dd className="mt-1 text-sm text-foreground">
                {formatDate(status.mouEndDate)}
              </dd>
            </div>
          )}
        </dl>
      )}

      {/* Partnership Note from Department Head */}
      {status.verificationNote && (
        <Alert variant="info" title="Department Head note">
          {status.verificationNote}
        </Alert>
      )}

      {/* Access Restriction Reasons */}
      {!status.canAccessInternshipFeatures && status.blockingReasons.length > 0 && (
        <Alert variant="warning" title="Pending requirements for internship access">
          <ul className="list-disc space-y-1 pl-4 text-sm">
            {status.blockingReasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </Alert>
      )}

      {/* Recent Audit Logs — matching Department Head table styling */}
      {status.recentAuditLogs.length > 0 && (
        <div className="space-y-3 border-t border-border pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-foreground">
              Recent profile &amp; partnership history
            </h3>
            {status.recentAuditLogs.length > 5 && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                aria-expanded={showAllHistory}
                onClick={() => setShowAllHistory((current) => !current)}
              >
                {showAllHistory ? 'Show recent history' : 'View full history'}
              </Button>
            )}
          </div>
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full min-w-[540px] text-left text-sm">
              <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Action
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Note
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Date
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visibleAuditLogs.map((log) => (
                  <tr key={log.id} className="align-middle">
                    <td className="px-4 py-3 font-medium text-foreground">
                      {log.action === 'PROFILE_UPDATED' &&
                      log.changedFields.includes('industrySupervisors')
                        ? 'Supervisor Registered'
                        : formatEnum(log.action)}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {log.note || 'Not provided'}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {formatDate(log.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
