'use client';

import React from 'react';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type {
  ApplicationStatus,
  StudentApplicationItem,
} from '../types/student.types';

const APPLICATION_STATUS_DISPLAY: Record<
  ApplicationStatus,
  { label: string; variant: BadgeVariant }
> = {
  PENDING: { label: 'PENDING', variant: 'warning' },
  APPROVED: { label: 'ALLOCATED', variant: 'success' },
  REJECTED: { label: 'NOT ALLOCATED', variant: 'destructive' },
  WITHDRAWN: { label: 'WITHDRAWN', variant: 'default' },
};

interface SubmittedApplicationsTableProps {
  id?: string;
  applications: StudentApplicationItem[];
  headerAction?: React.ReactNode;
}

export function SubmittedApplicationsTable({
  id,
  applications,
  headerAction,
}: SubmittedApplicationsTableProps) {
  return (
    <Card id={id}>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-base">
            Submitted Placement Applications ({applications.length})
          </CardTitle>
          {headerAction}
        </div>
      </CardHeader>

      <CardContent>
        {applications.length === 0 ? (
          <p className="rounded-md border border-border bg-muted/30 p-4 text-xs text-muted-foreground">
            No submitted applications.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-card shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/50 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Opportunity</th>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {applications.map((app) => {
                  const statusDisplay = APPLICATION_STATUS_DISPLAY[app.status];
                  return (
                    <tr
                      key={app.id}
                      className="transition-colors hover:bg-muted/30"
                    >
                      <td className="px-4 py-3.5 font-semibold text-foreground">
                        {app.opportunityTitle || app.companyName}
                      </td>
                      <td className="px-4 py-3.5 text-foreground">
                        {app.companyName}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Badge variant={statusDisplay.variant}>
                          {statusDisplay.label}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
