'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { BackLink } from '@/components/ui/back-link';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { formatDate, formatEnum } from '@/lib/utils';
import {
  deactivateCompanySupervisor,
  reactivateCompanySupervisor,
  updateCompanySupervisor,
} from '../api/supervisors.api';
import { useCompanySupervisorDetail } from '../hooks/useCompanySupervisors';
import {
  supervisorFormSchema,
  type SupervisorFormValues,
} from '../schemas/supervisor.schema';
import {
  accountStatusLabel,
  accountStatusVariant,
  serviceStatusVariant,
} from './supervisor-ui.utils';

function DetailField({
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

interface SupervisorDetailWorkspaceProps {
  supervisorId: string;
}

export function SupervisorDetailWorkspace({
  supervisorId,
}: SupervisorDetailWorkspaceProps) {
  const { supervisor, isLoading, errorMessage, refresh } =
    useCompanySupervisorDetail(supervisorId);
  const [isEditing, setIsEditing] = useState(false);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [mutationSuccess, setMutationSuccess] = useState<string | null>(null);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);

  const editForm = useForm<SupervisorFormValues>({
    resolver: zodResolver(supervisorFormSchema),
    defaultValues: {
      fullName: '',
      corporateEmail: '',
      technicalPosition: '',
      department: '',
      phoneNumber: '',
    },
  });

  function startEditing() {
    if (!supervisor) return;
    editForm.reset({
      fullName: supervisor.fullName,
      corporateEmail: supervisor.corporateEmail,
      technicalPosition: supervisor.technicalPosition,
      department: supervisor.department,
      phoneNumber: supervisor.phoneNumber ?? '',
    });
    setMutationError(null);
    setMutationSuccess(null);
    setIsEditing(true);
  }

  async function handleSaveEdit(values: SupervisorFormValues) {
    if (!supervisor) return;
    setMutationError(null);
    setMutationSuccess(null);

    try {
      await updateCompanySupervisor(supervisor.id, {
        fullName: values.fullName.trim(),
        corporateEmail: values.corporateEmail.trim().toLowerCase(),
        technicalPosition: values.technicalPosition.trim(),
        department: values.department.trim(),
        phoneNumber: values.phoneNumber.trim() || null,
      });
      setIsEditing(false);
      setMutationSuccess(
        'Supervisor information updated successfully. Historical assignment records remain intact.'
      );
      refresh();
    } catch (err: unknown) {
      setMutationError(
        err instanceof Error
          ? err.message
          : 'Unable to update supervisor details.'
      );
    }
  }

  async function handleServiceStatusToggle() {
    if (!supervisor) return;
    const isActive = supervisor.serviceStatus === 'ACTIVE';
    const message = isActive
      ? `Deactivate ${supervisor.fullName}? They will immediately lose supervisor portal access and cannot receive new student assignments, while all existing historical records remain preserved.`
      : `Reactivate ${supervisor.fullName}? They will regain supervisor portal access and eligibility for new assignments.`;
    if (!window.confirm(message)) return;

    setMutationError(null);
    setMutationSuccess(null);
    setIsTogglingStatus(true);
    try {
      if (isActive) {
        await deactivateCompanySupervisor(supervisor.id);
        setMutationSuccess(
          'Supervisor deactivated. Historical assignments and supervision records were preserved.'
        );
      } else {
        await reactivateCompanySupervisor(supervisor.id);
        setMutationSuccess(
          'Supervisor reactivated and authorized account status restored.'
        );
      }
      refresh();
    } catch (err: unknown) {
      setMutationError(
        err instanceof Error
          ? err.message
          : 'Unable to change supervisor service status.'
      );
    } finally {
      setIsTogglingStatus(false);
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
          <BackLink href="/company-rep/supervisors" label="supervisors" />
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Supervisor Profile
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Industry supervisor details, account activation status, and
            supervision service lifecycle.
          </p>
        </div>

        {isLoading ? (
          <PageLoader message="Loading supervisor profile..." />
        ) : errorMessage ? (
          <Alert variant="error" title="Could not load supervisor profile">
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
        ) : !supervisor ? (
          <EmptyState
            title="Supervisor not found"
            description="The supervisor profile may belong to another company or does not exist."
          />
        ) : (
          <>
            {mutationError && (
              <Alert variant="error" title="Update failed">
                {mutationError}
              </Alert>
            )}
            {mutationSuccess && (
              <Alert variant="success" title="Supervisor updated">
                {mutationSuccess}
              </Alert>
            )}

            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <CardTitle>{supervisor.fullName}</CardTitle>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {supervisor.technicalPosition} · {supervisor.department}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={accountStatusVariant(supervisor.accountStatus)}
                    >
                      Account: {accountStatusLabel(supervisor.accountStatus)}
                    </Badge>
                    <Badge
                      variant={serviceStatusVariant(supervisor.serviceStatus)}
                    >
                      Service: {formatEnum(supervisor.serviceStatus)}
                    </Badge>
                    {!isEditing && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={startEditing}
                      >
                        Edit details
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>

              <CardContent>
                {!isEditing ? (
                  <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                    <DetailField
                      label="Corporate email"
                      value={supervisor.corporateEmail}
                    />
                    <DetailField
                      label="Phone number"
                      value={supervisor.phoneNumber}
                    />
                    <DetailField
                      label="Technical position"
                      value={supervisor.technicalPosition}
                    />
                    <DetailField
                      label="Department / team"
                      value={supervisor.department}
                    />
                    <DetailField
                      label="Account activation status"
                      value={accountStatusLabel(supervisor.accountStatus)}
                    />
                    <DetailField
                      label="Service status"
                      value={formatEnum(supervisor.serviceStatus)}
                    />
                    <DetailField
                      label="Active interns"
                      value={supervisor.activePlacementsCount}
                    />
                    <DetailField
                      label="Total historical placements"
                      value={supervisor.historicalPlacementsCount}
                    />
                    <DetailField
                      label="Registered on"
                      value={formatDate(supervisor.createdAt)}
                    />
                  </dl>
                ) : (
                  <form
                    onSubmit={editForm.handleSubmit(handleSaveEdit)}
                    noValidate
                    className="space-y-4"
                  >
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Input
                        label="Full Name"
                        required
                        error={editForm.formState.errors.fullName?.message}
                        {...editForm.register('fullName')}
                      />
                      <Input
                        label="Corporate Email Address"
                        type="email"
                        required
                        error={
                          editForm.formState.errors.corporateEmail?.message
                        }
                        {...editForm.register('corporateEmail')}
                      />
                      <Input
                        label="Technical Position"
                        required
                        error={
                          editForm.formState.errors.technicalPosition?.message
                        }
                        {...editForm.register('technicalPosition')}
                      />
                      <Input
                        label="Department / Team"
                        required
                        error={editForm.formState.errors.department?.message}
                        {...editForm.register('department')}
                      />
                      <Input
                        label="Phone Number"
                        type="tel"
                        error={editForm.formState.errors.phoneNumber?.message}
                        {...editForm.register('phoneNumber')}
                      />
                    </div>
                    <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-4">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={editForm.formState.isSubmitting}
                        onClick={() => setIsEditing(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        variant="primary"
                        isLoading={editForm.formState.isSubmitting}
                      >
                        Save changes
                      </Button>
                    </div>
                  </form>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-base">
                      Service Status &amp; Account Lifecycle
                    </CardTitle>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Deactivating prevents new student assignments and suspends
                      login access without deleting historical placements,
                      tasks, attendance, or evaluations.
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant={
                      supervisor.serviceStatus === 'ACTIVE'
                        ? 'destructive'
                        : 'primary'
                    }
                    isLoading={isTogglingStatus}
                    onClick={() => void handleServiceStatusToggle()}
                  >
                    {supervisor.serviceStatus === 'ACTIVE'
                      ? 'Deactivate supervisor'
                      : 'Reactivate supervisor'}
                  </Button>
                </div>
              </CardHeader>
              {(supervisor.deactivatedAt || supervisor.reactivatedAt) && (
                <CardContent>
                  <dl className="grid gap-4 sm:grid-cols-2">
                    {supervisor.deactivatedAt && (
                      <DetailField
                        label="Last deactivated"
                        value={formatDate(supervisor.deactivatedAt)}
                      />
                    )}
                    {supervisor.reactivatedAt && (
                      <DetailField
                        label="Last reactivated"
                        value={formatDate(supervisor.reactivatedAt)}
                      />
                    )}
                  </dl>
                </CardContent>
              )}
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Assigned &amp; Historical Student Placements
                </CardTitle>
              </CardHeader>
              <CardContent>
                {supervisor.assignedPlacements.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No student placements are currently associated with this
                    supervisor.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-border">
                    <table className="w-full min-w-[600px] text-left text-sm">
                      <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                        <tr>
                          <th scope="col" className="px-4 py-3 font-medium">
                            Student
                          </th>
                          <th scope="col" className="px-4 py-3 font-medium">
                            Academic year
                          </th>
                          <th scope="col" className="px-4 py-3 font-medium">
                            Status
                          </th>
                          <th scope="col" className="px-4 py-3 font-medium">
                            Period
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {supervisor.assignedPlacements.map((p) => (
                          <tr key={p.placementId} className="align-middle">
                            <td className="px-4 py-3">
                              <p className="font-medium text-foreground">
                                {p.studentName}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {p.studentId ?? 'ID pending'}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {p.academicYear}
                            </td>
                            <td className="px-4 py-3">
                              <Badge variant="outline">
                                {formatEnum(p.status)}
                              </Badge>
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {formatDate(p.startDate)} –{' '}
                              {formatDate(p.endDate)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            <Link
              href="/company-rep/supervisors"
              className={buttonVariants({ variant: 'outline' })}
            >
              Back to supervisor list
            </Link>
          </>
        )}
      </div>
    </RoleGuard>
  );
}
