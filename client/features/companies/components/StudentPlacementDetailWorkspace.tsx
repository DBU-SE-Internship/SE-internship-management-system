'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { BackLink } from '@/components/ui/back-link';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate, formatEnum } from '@/lib/utils';
import { fetchCompanyPlacementLetterBlob } from '../api/placements.api';
import { useCompanyPlacementDetail } from '../hooks/useCompanyPlacements';
import {
  downloadPlacementLetterPdf,
  placementStatusVariant,
} from './placement-ui.utils';

function ProfileField({
  label,
  value,
}: {
  label: string;
  value: string | number | null | undefined;
}) {
  return (
    <div className="space-y-1">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="break-words text-sm font-medium text-foreground">
        {value ?? 'Not recorded'}
      </dd>
    </div>
  );
}

interface StudentPlacementDetailWorkspaceProps {
  placementId: string;
}

export function StudentPlacementDetailWorkspace({
  placementId,
}: StudentPlacementDetailWorkspaceProps) {
  const { placement, isLoading, errorMessage, refresh } =
    useCompanyPlacementDetail(placementId);
  const [letterError, setLetterError] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  async function handleDownload() {
    setLetterError(null);
    setIsDownloading(true);
    try {
      await downloadPlacementLetterPdf(placementId);
    } catch (error: unknown) {
      setLetterError(
        error instanceof Error
          ? error.message
          : 'Unable to download official placement letter.'
      );
    } finally {
      setIsDownloading(false);
    }
  }

  async function handleTogglePreview() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      return;
    }

    setLetterError(null);
    setIsLoadingPreview(true);
    try {
      const { blob } = await fetchCompanyPlacementLetterBlob(
        placementId,
        'inline'
      );
      setPreviewUrl(URL.createObjectURL(blob));
    } catch (error: unknown) {
      setLetterError(
        error instanceof Error
          ? error.message
          : 'Unable to preview official placement letter.'
      );
    } finally {
      setIsLoadingPreview(false);
    }
  }

  return (
    <RoleGuard
      allowedRoles={['COMPANY_REP']}
      fallback={
        <div className="rounded-xl border border-border bg-card p-6 text-sm text-destructive">
          Access restricted. Company Representative privileges are required.
        </div>
      }
    >
      <div className="space-y-6">
        <div>
          <BackLink href="/company-rep/students" label="students" />
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Student Placement Profile
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Student coordination, placement status, and industry supervisor
            assignment information.
          </p>
        </div>

        {isLoading ? (
          <PageLoader message="Loading student placement..." />
        ) : errorMessage ? (
          <Alert variant="error" title="Could not load student placement">
            <p>{errorMessage}</p>
            <Button
              className="mt-3"
              size="sm"
              variant="outline"
              onClick={refresh}
            >
              Retry
            </Button>
          </Alert>
        ) : !placement ? (
          <EmptyState
            title="Student placement not found"
            description="The placement record may have been removed or belongs to another company."
          />
        ) : (
          <>
            <Alert variant="info" title="Official read-only assignment">
              Placement finalized by {placement.assignedBy.name}. Placement
              assignments and status decisions are controlled by the Department
              Head.
            </Alert>

            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <CardTitle>{placement.student.fullName}</CardTitle>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Student ID: {placement.student.studentId ?? 'Pending'}
                    </p>
                  </div>
                  <Badge variant={placementStatusVariant(placement.status)}>
                    {formatEnum(placement.status)}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                  <ProfileField label="Email" value={placement.student.email} />
                  <ProfileField
                    label="Phone number"
                    value={placement.student.phoneNumber}
                  />
                  <ProfileField
                    label="Department"
                    value={
                      placement.student.department
                        ? formatEnum(placement.student.department)
                        : null
                    }
                  />
                  <ProfileField
                    label="Program"
                    value={
                      placement.student.program
                        ? formatEnum(placement.student.program)
                        : null
                    }
                  />
                  <ProfileField
                    label="Academic year / batch"
                    value={`${placement.academicYear}${placement.student.batch ? ` (Batch ${placement.student.batch})` : ''}`}
                  />
                  <ProfileField
                    label="Assigned technical area"
                    value={placement.assignedTechnicalArea}
                  />
                  <ProfileField
                    label="Placement period"
                    value={`${formatDate(placement.startDate)} – ${formatDate(placement.endDate)}`}
                  />
                  <ProfileField
                    label="Work modality"
                    value={
                      placement.workModality
                        ? formatEnum(placement.workModality)
                        : null
                    }
                  />
                  <div className="space-y-1">
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Supervisor assignment
                    </dt>
                    <dd>
                      <Badge
                        variant={placement.supervisor ? 'success' : 'outline'}
                      >
                        {placement.supervisor ? 'Assigned' : 'Not assigned'}
                      </Badge>
                    </dd>
                  </div>
                  <ProfileField
                    label="Assigned supervisor"
                    value={placement.supervisor?.fullName ?? 'Not assigned'}
                  />
                </dl>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <CardTitle className="text-base">
                    Industry supervisor assignment
                  </CardTitle>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={placement.supervisor ? 'success' : 'outline'}>
                      {placement.supervisor ? 'Assigned' : 'Not assigned'}
                    </Badge>
                    <Link
                      href="/company-rep/assignments"
                      className={buttonVariants({
                        variant: 'outline',
                        size: 'sm',
                      })}
                    >
                      {placement.supervisor ? 'Reassign / history' : 'Assign supervisor'}
                    </Link>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {placement.supervisor ? (
                  <dl className="grid gap-5 sm:grid-cols-2">
                    <ProfileField
                      label="Supervisor name"
                      value={placement.supervisor.fullName}
                    />
                    <ProfileField
                      label="Supervisor email"
                      value={placement.supervisor.email}
                    />
                  </dl>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No industry supervisor is currently assigned to this
                    student.
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-base">
                      Official Placement Letter
                    </CardTitle>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {placement.letter.fileName} · Issued{' '}
                      {formatDate(placement.letter.issuedAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      isLoading={isLoadingPreview}
                      onClick={() => void handleTogglePreview()}
                    >
                      {previewUrl ? 'Close preview' : 'Preview letter'}
                    </Button>
                    <Button
                      size="sm"
                      variant="primary"
                      isLoading={isDownloading}
                      onClick={() => void handleDownload()}
                    >
                      Download PDF
                    </Button>
                  </div>
                </div>
              </CardHeader>
              {(letterError || previewUrl) && (
                <CardContent className="space-y-4">
                  {letterError && (
                    <Alert variant="error" title="Placement letter error">
                      {letterError}
                    </Alert>
                  )}
                  {previewUrl && (
                    <div className="overflow-hidden rounded-lg border border-border bg-muted/20">
                      <iframe
                        title={`Official placement letter for ${placement.student.fullName}`}
                        src={previewUrl}
                        className="h-[520px] w-full"
                      />
                    </div>
                  )}
                </CardContent>
              )}
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Placement history</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto rounded-xl border border-border">
                  <table className="w-full min-w-[600px] text-left text-sm">
                    <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                      <tr>
                        <th scope="col" className="px-4 py-3 font-medium">
                          Event
                        </th>
                        <th scope="col" className="px-4 py-3 font-medium">
                          Status
                        </th>
                        <th scope="col" className="px-4 py-3 font-medium">
                          Details
                        </th>
                        <th scope="col" className="px-4 py-3 font-medium">
                          Date
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {placement.histories.map((entry) => (
                        <tr key={entry.id} className="align-middle">
                          <td className="px-4 py-3 font-medium text-foreground">
                            {formatEnum(entry.eventType)}
                          </td>
                          <td className="px-4 py-3">
                            <Badge
                              variant={placementStatusVariant(entry.newStatus)}
                            >
                              {formatEnum(entry.newStatus)}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {entry.note ??
                              entry.assignedTechnicalArea ??
                              'Updated'}
                            {entry.actorName ? ` — ${entry.actorName}` : ''}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {formatDate(entry.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            <Link
              className={buttonVariants({ variant: 'outline' })}
              href="/company-rep/students"
            >
              Back to student list
            </Link>
          </>
        )}
      </div>
    </RoleGuard>
  );
}
