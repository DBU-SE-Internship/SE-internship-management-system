'use client';

import Link from 'next/link';
import React from 'react';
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
import { STUDENT_API_ORIGIN } from '../api/student.api';
import { useStudentPlacement } from '../hooks/useStudentPlacement';
import type { PlacementStatus } from '../types/student.types';

const PLACEMENT_STATUS_VARIANTS: Record<PlacementStatus, BadgeVariant> = {
  ASSIGNED: 'primary',
  ACTIVE: 'success',
  COMPLETED: 'secondary',
  TERMINATED: 'destructive',
};

interface DetailFieldProps {
  label: string;
  value: React.ReactNode;
}

function DetailField({ label, value }: DetailFieldProps) {
  return (
    <div className="space-y-0.5">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="text-sm font-medium text-foreground">{value}</p>
    </div>
  );
}

interface PersonnelCardProps {
  title: string;
  description: string;
  emptyMessage: string;
  fields: Array<{ label: string; value: string | null }>;
  isAssigned: boolean;
}

function PersonnelCard({
  title,
  description,
  emptyMessage,
  fields,
  isAssigned,
}: PersonnelCardProps) {
  return (
    <Card className="flex flex-col justify-between">
      <div>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <CardTitle className="text-base">{title}</CardTitle>
              <CardDescription className="text-xs">{description}</CardDescription>
            </div>
            <Badge variant={isAssigned ? 'success' : 'warning'}>
              {isAssigned ? 'Assigned' : 'Pending'}
            </Badge>
          </div>
        </CardHeader>

        <CardContent>
          {isAssigned ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {fields.map((field) => (
                <DetailField
                  key={field.label}
                  label={field.label}
                  value={field.value || 'Not provided'}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-md border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
              {emptyMessage}
            </div>
          )}
        </CardContent>
      </div>
    </Card>
  );
}

export function StudentPlacementView() {
  const { placement, isLoading, errorMessage, refresh } = useStudentPlacement();

  return (
    <RoleGuard
      allowedRoles={['STUDENT']}
      fallback={
        <Card>
          <CardContent className="p-6 text-sm text-destructive">
            Only authenticated students can access placement assignment details.
          </CardContent>
        </Card>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              My Internship Placement
            </h1>
            <p className="text-sm text-muted-foreground">
              View your finalized hosting company, assigned industry supervisor,
              academic mentor, and official assignment letter.
            </p>
          </div>

          <Button type="button" variant="outline" size="sm" onClick={refresh}>
            Refresh Status
          </Button>
        </div>

        {isLoading && <PageLoader message="Loading your internship placement..." />}

        {!isLoading && errorMessage && (
          <Card>
            <CardContent className="flex flex-col items-start justify-between gap-3 p-6 sm:flex-row sm:items-center">
              <p className="text-sm text-destructive">{errorMessage}</p>
              <Button variant="outline" size="sm" onClick={refresh}>
                Retry
              </Button>
            </CardContent>
          </Card>
        )}

        {!isLoading && !errorMessage && !placement && (
          <Card>
            <CardContent className="p-6">
              <EmptyState
                title="Internship Placement Pending"
                description="You do not have a finalized internship placement yet. Once the Department Head approves an application and finalizes your placement, your company details, personnel assignments, and official letter will appear here."
                action={
                  <Link href="/student/companies">
                    <Button size="sm">Browse Companies &amp; Applications</Button>
                  </Link>
                }
              />
            </CardContent>
          </Card>
        )}

        {!isLoading && !errorMessage && placement && (
          <div className="space-y-6">
            <Card>
              <CardHeader className="border-b border-border pb-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="primary">
                        {placement.company.industrySector}
                      </Badge>
                      <Badge variant="outline">
                        Academic Year {placement.academicYear}
                      </Badge>
                      <Badge variant={PLACEMENT_STATUS_VARIANTS[placement.status]}>
                        {formatEnum(placement.status)}
                      </Badge>
                    </div>
                    <CardTitle className="pt-1 text-xl">
                      {placement.company.name}
                    </CardTitle>
                    <CardDescription>{placement.company.address}</CardDescription>
                  </div>

                  <a
                    href={`${STUDENT_API_ORIGIN}${placement.assignmentLetterUrl}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                  >
                    Download Official Assignment Letter
                  </a>
                </div>
              </CardHeader>

              <CardContent className="grid gap-4 pt-5 sm:grid-cols-2 lg:grid-cols-3">
                <DetailField
                  label="Office Address"
                  value={placement.company.address}
                />
                <DetailField
                  label="Company Contact Email"
                  value={placement.company.contactEmail || 'Not provided'}
                />
                <DetailField
                  label="Company Contact Phone"
                  value={placement.company.contactPhone || 'Not provided'}
                />
                <DetailField
                  label="Placement Start Date"
                  value={formatDate(placement.startDate)}
                />
                <DetailField
                  label="Placement End Date"
                  value={formatDate(placement.endDate)}
                />
                <DetailField
                  label="Placement Status"
                  value={formatEnum(placement.status)}
                />
              </CardContent>

              <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/30 py-3 text-xs text-muted-foreground">
                <span>Placement Reference: {placement.id}</span>
                <span>Last Updated: {formatDate(placement.updatedAt)}</span>
              </CardFooter>
            </Card>

            <div className="grid gap-5 md:grid-cols-2">
              <PersonnelCard
                title="Industry Supervisor"
                description="Workplace mentor assigned by your hosting company."
                emptyMessage="Pending Supervisor Assignment"
                isAssigned={Boolean(placement.supervisor)}
                fields={
                  placement.supervisor
                    ? [
                        {
                          label: 'Full Name',
                          value: placement.supervisor.fullName,
                        },
                        {
                          label: 'Email Address',
                          value: placement.supervisor.email,
                        },
                        {
                          label: 'Phone Number',
                          value: placement.supervisor.phoneNumber,
                        },
                      ]
                    : []
                }
              />

              <PersonnelCard
                title="Academic Mentor"
                description="University faculty mentor assigned by the Department Head."
                emptyMessage="Pending Mentor Assignment"
                isAssigned={Boolean(placement.mentor)}
                fields={
                  placement.mentor
                    ? [
                        {
                          label: 'Full Name',
                          value: placement.mentor.fullName,
                        },
                        {
                          label: 'Staff ID',
                          value: placement.mentor.staffId,
                        },
                        {
                          label: 'Email Address',
                          value: placement.mentor.email,
                        },
                        {
                          label: 'Phone Number',
                          value: placement.mentor.phoneNumber,
                        },
                      ]
                    : []
                }
              />
            </div>
          </div>
        )}
      </div>
    </RoleGuard>
  );
}
