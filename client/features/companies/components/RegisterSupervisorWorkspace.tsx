'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { BackLink } from '@/components/ui/back-link';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { registerCompanySupervisor } from '../api/supervisors.api';
import {
  supervisorFormSchema,
  type SupervisorFormValues,
} from '../schemas/supervisor.schema';
import type { ProvisionedSupervisorResult } from '../types/supervisors.types';

export function RegisterSupervisorWorkspace() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [createdResult, setCreatedResult] =
    useState<ProvisionedSupervisorResult | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SupervisorFormValues>({
    resolver: zodResolver(supervisorFormSchema),
    mode: 'onTouched',
    defaultValues: {
      fullName: '',
      corporateEmail: '',
      technicalPosition: '',
      department: '',
      phoneNumber: '',
    },
  });

  async function onSubmit(values: SupervisorFormValues) {
    setServerError(null);
    try {
      const result = await registerCompanySupervisor({
        fullName: values.fullName.trim(),
        corporateEmail: values.corporateEmail.trim().toLowerCase(),
        technicalPosition: values.technicalPosition.trim(),
        department: values.department.trim(),
        ...(values.phoneNumber.trim()
          ? { phoneNumber: values.phoneNumber.trim() }
          : {}),
      });
      setCreatedResult(result);
      reset();
    } catch (err: unknown) {
      setServerError(
        err instanceof Error
          ? err.message
          : 'Supervisor registration failed. Please try again.'
      );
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
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <BackLink href="/company-rep/supervisors" label="supervisors" />
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Register Industry Supervisor
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Register a supervisor under your company and provision their
              SEIMS supervisor account.
            </p>
          </div>
          <Link
            href="/company-rep/supervisors"
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            View supervisors
          </Link>
        </div>

        {createdResult ? (
          <section className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  Supervisor Registered &amp; Account Provisioned
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Share the login email and temporary password below with the
                  supervisor so they can activate their account on first sign-in.
                </p>
              </div>
              <Badge variant="success">Active Service</Badge>
            </div>

            <dl className="grid gap-4 rounded-lg border border-border bg-muted/40 p-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Full name
                </dt>
                <dd className="mt-1 text-sm font-medium text-foreground">
                  {createdResult.supervisor.fullName}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Corporate email (Login ID)
                </dt>
                <dd className="mt-1 text-sm font-medium text-foreground">
                  {createdResult.supervisor.corporateEmail}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Technical position &amp; team
                </dt>
                <dd className="mt-1 text-sm font-medium text-foreground">
                  {createdResult.supervisor.technicalPosition} ·{' '}
                  {createdResult.supervisor.department}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Temporary password
                </dt>
                <dd className="mt-1 font-mono text-sm font-semibold text-foreground">
                  {createdResult.provisioning.temporaryPassword}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap gap-3">
              <Button
                variant="primary"
                onClick={() => setCreatedResult(null)}
              >
                Register another supervisor
              </Button>
              <Link
                href={`/company-rep/supervisors/${encodeURIComponent(createdResult.supervisor.id)}`}
                className={buttonVariants({ variant: 'outline' })}
              >
                Open supervisor profile
              </Link>
              <Link
                href="/company-rep/supervisors"
                className={buttonVariants({ variant: 'ghost' })}
              >
                Back to supervisor list
              </Link>
            </div>
          </section>
        ) : (
          <section className="rounded-xl border border-border bg-card shadow-sm">
            <div className="rounded-t-xl border-b-4 border-primary px-6 py-5">
              <h2 className="text-lg font-semibold text-foreground">
                Industry Supervisor Registration
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Enter the supervisor&apos;s corporate profile details. An
                authorized Industry Supervisor account will be provisioned
                through the Authentication module.
              </p>
            </div>

            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="space-y-6 px-6 py-6"
            >
              {serverError && (
                <Alert variant="error" title="Could not register supervisor">
                  {serverError}
                </Alert>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Full Name"
                  placeholder="e.g. Samuel Tesfaye"
                  required
                  error={errors.fullName?.message}
                  {...register('fullName')}
                />
                <Input
                  label="Corporate Email Address"
                  type="email"
                  placeholder="e.g. samuel.tesfaye@company.com"
                  required
                  error={errors.corporateEmail?.message}
                  {...register('corporateEmail')}
                />
                <Input
                  label="Technical Position"
                  placeholder="e.g. Senior Backend Engineer"
                  required
                  error={errors.technicalPosition?.message}
                  {...register('technicalPosition')}
                />
                <Input
                  label="Department / Team"
                  placeholder="e.g. Platform Engineering"
                  required
                  error={errors.department?.message}
                  {...register('department')}
                />
                <Input
                  label="Phone Number"
                  type="tel"
                  placeholder="0911223344, 0711223344, or +251911223344 (optional)"
                  hint="Ethiopian format: 09XXXXXXXX, 07XXXXXXXX, +2519XXXXXXXX, or +2517XXXXXXXX."
                  error={errors.phoneNumber?.message}
                  {...register('phoneNumber')}
                />
              </div>

              <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-4">
                <Link
                  href="/company-rep/supervisors"
                  className={buttonVariants({ variant: 'outline' })}
                >
                  Cancel
                </Link>
                <Button
                  type="submit"
                  variant="primary"
                  isLoading={isSubmitting}
                >
                  Register supervisor
                </Button>
              </div>
            </form>
          </section>
        )}
      </div>
    </RoleGuard>
  );
}
