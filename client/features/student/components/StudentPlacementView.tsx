'use client';

import Link from 'next/link';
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
import { STUDENT_API_ORIGIN } from '../api/student.api';
import { useStudentPlacement } from '../hooks/useStudentPlacement';
import type {
  ApplicationStatus,
  PlacementStatus,
} from '../types/student.types';

type PlacementTabKey = 'application' | 'mentor' | 'supervisor';

const PLACEMENT_STATUS_VARIANTS: Record<PlacementStatus, BadgeVariant> = {
  ASSIGNED: 'primary',
  ACTIVE: 'success',
  COMPLETED: 'secondary',
  TERMINATED: 'destructive',
};

const APPLICATION_STATUS_VARIANTS: Record<ApplicationStatus, BadgeVariant> = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'destructive',
  WITHDRAWN: 'default',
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

export function StudentPlacementView() {
  const {
    placement,
    applications,
    mentorDetails,
    supervisorDetails,
    isLoading,
    errorMessage,
    refresh,
  } = useStudentPlacement();

  const [activeTab, setActiveTab] = useState<PlacementTabKey>('application');

  const assignedMentor = mentorDetails.mentor ?? placement?.mentor ?? null;
  const assignedSupervisor =
    supervisorDetails.supervisor ?? placement?.supervisor ?? null;
  const hostingCompany = supervisorDetails.company ?? placement?.company ?? null;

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
              Track your Department Head placement run &amp; hosting company, assigned academic mentor, and company supervisor.
            </p>
          </div>

          <Button type="button" variant="outline" size="sm" onClick={refresh}>
            Refresh Status
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-1.5">
          <Button
            type="button"
            size="sm"
            variant={activeTab === 'application' ? 'primary' : 'ghost'}
            onClick={() => setActiveTab('application')}
          >
            <span>Application</span>
            <Badge
              variant={
                placement
                  ? 'success'
                  : applications.length > 0
                    ? 'secondary'
                    : 'outline'
              }
            >
              {placement ? formatEnum(placement.status) : `${applications.length}`}
            </Badge>
          </Button>

          <Button
            type="button"
            size="sm"
            variant={activeTab === 'mentor' ? 'primary' : 'ghost'}
            onClick={() => setActiveTab('mentor')}
          >
            <span>Mentor</span>
            <Badge variant={assignedMentor ? 'success' : 'warning'}>
              {assignedMentor ? 'Assigned' : 'Pending'}
            </Badge>
          </Button>

          <Button
            type="button"
            size="sm"
            variant={activeTab === 'supervisor' ? 'primary' : 'ghost'}
            onClick={() => setActiveTab('supervisor')}
          >
            <span>Supervisor</span>
            <Badge variant={assignedSupervisor ? 'success' : 'warning'}>
              {assignedSupervisor ? 'Assigned' : 'Pending'}
            </Badge>
          </Button>
        </div>

        {isLoading && <PageLoader message="Loading your placement, mentor, and supervisor..." />}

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

        {!isLoading && !errorMessage && activeTab === 'application' && (
          <div className="space-y-6">
           

            {placement ? (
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
                        <Badge
                          variant={PLACEMENT_STATUS_VARIANTS[placement.status]}
                        >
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
            ) : (
              <Card>
                <CardContent className="p-6">
                  <EmptyState
                    title="Final Placement Assignment Pending"
                    description="Your hosting company placement has not been finalized by the Department Head yet. Once the Department Head runs matching and approves the placement run, your assigned company and assignment letter will appear here."
                    action={
                      <Link href="/student/companies">
                        <Button size="sm">Manage Applications</Button>
                      </Link>
                    }
                  />
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">
                      Submitted Placement Applications ({applications.length})
                    </CardTitle>
                    <CardDescription>
                      Applications submitted into the Department Head matching pool.
                    </CardDescription>
                  </div>
                  <Link href="/student/companies">
                    <Button size="sm" variant="outline">
                      Browse Opportunities
                    </Button>
                  </Link>
                </div>
              </CardHeader>

              <CardContent>
                {applications.length === 0 ? (
                  <p className="rounded-md border border-border bg-muted/30 p-4 text-xs text-muted-foreground">
                    You have not submitted any company applications yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {applications.map((app) => (
                      <div
                        key={app.id}
                        className="flex flex-col gap-3 rounded-md border border-border bg-background p-3.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="primary">Choice #{app.priority}</Badge>
                            <Badge variant={APPLICATION_STATUS_VARIANTS[app.status]}>
                              {formatEnum(app.status)}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {app.academicYear}
                            </span>
                          </div>
                          <p className="text-sm font-semibold text-foreground">
                            {app.opportunityTitle || app.companyName}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {app.companyName} · {app.preferredPosition ?? 'Open Role'} ·{' '}
                            {app.preferredLocation}
                          </p>
                          {app.reviewNote && (
                            <p className="text-xs text-muted-foreground">
                              Department Head note: {app.reviewNote}
                            </p>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground sm:text-right">
                          <p>
                            CGPA:{' '}
                            <span className="font-medium text-foreground">
                              {app.cgpaSnapshot !== null
                                ? app.cgpaSnapshot.toFixed(2)
                                : 'N/A'}
                            </span>
                          </p>
                          <p>Submitted {formatDate(app.createdAt)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {!isLoading && !errorMessage && activeTab === 'mentor' && (
          <Card>
            <CardHeader className="border-b border-border pb-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-lg">Academic Mentor</CardTitle>
                  <CardDescription>
                    Faculty mentor assigned to you directly by the Department Head.
                  </CardDescription>
                </div>
                <Badge variant={assignedMentor ? 'success' : 'warning'}>
                  {assignedMentor ? 'Assigned' : 'Pending Mentor Assignment'}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="pt-5">
              {assignedMentor ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <DetailField label="Full Name" value={assignedMentor.fullName} />
                  <DetailField label="Staff ID" value={assignedMentor.staffId} />
                  <DetailField label="Email Address" value={assignedMentor.email} />
                  <DetailField
                    label="Phone Number"
                    value={assignedMentor.phoneNumber || 'Not provided'}
                  />
                  {mentorDetails.assignedAt && (
                    <DetailField
                      label="Assigned On"
                      value={formatDate(mentorDetails.assignedAt)}
                    />
                  )}
                  <DetailField
                    label="Assignment Source"
                    value={
                      mentorDetails.source === 'MENTOR_ASSIGNMENT'
                        ? 'Department Head Mentor Assignment'
                        : 'Placement Finalization'
                    }
                  />
                </div>
              ) : (
                <EmptyState
                  title="Pending Mentor Assignment"
                  description="The Department Head has not assigned an Academic Mentor to your account yet. Once assigned in the Department Head portal, your mentor contact details will appear here."
                />
              )}
            </CardContent>
          </Card>
        )}

        {!isLoading && !errorMessage && activeTab === 'supervisor' && (
          <Card>
            <CardHeader className="border-b border-border pb-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-lg">Industry Supervisor</CardTitle>
                  <CardDescription>
                    Workplace supervisor assigned by your hosting partner company.
                  </CardDescription>
                </div>
                <Badge variant={assignedSupervisor ? 'success' : 'warning'}>
                  {assignedSupervisor
                    ? 'Assigned'
                    : 'Pending Supervisor Assignment'}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-5 pt-5">
              {hostingCompany && (
                <div className="rounded-md bg-muted/50 p-3.5 text-xs">
                  <p className="font-semibold uppercase tracking-wide text-muted-foreground">
                    Hosting Partner Company
                  </p>
                  <p className="mt-1 text-sm font-semibold text-foreground">
                    {hostingCompany.name}
                  </p>
                  <p className="text-muted-foreground">
                    {hostingCompany.industrySector} · {hostingCompany.address}
                  </p>
                </div>
              )}

              {assignedSupervisor ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <DetailField
                    label="Full Name"
                    value={assignedSupervisor.fullName}
                  />
                  <DetailField
                    label="Email Address"
                    value={assignedSupervisor.email}
                  />
                  <DetailField
                    label="Phone Number"
                    value={assignedSupervisor.phoneNumber || 'Not provided'}
                  />
                </div>
              ) : (
                <EmptyState
                  title="Pending Supervisor Assignment"
                  description={
                    hostingCompany
                      ? `${hostingCompany.name} has not assigned an Industry Supervisor to your placement yet.`
                      : 'Once your company placement is approved by the Department Head and the partner company assigns a supervisor, their details will appear here.'
                  }
                />
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </RoleGuard>
  );
}
