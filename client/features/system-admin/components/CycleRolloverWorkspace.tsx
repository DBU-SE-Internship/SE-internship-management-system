'use client';

import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { formatDate } from '@/lib/utils';
import {
  executeCycleRollover,
  getCycleRolloverPreview,
} from '../api/system-admin.api';
import {
  executeRolloverSchema,
  type ExecuteRolloverFormValues,
} from '../schemas/system-admin.schema';
import type {
  CycleRolloverExecuteResult,
  CycleRolloverPreviewData,
} from '../types/system-admin.types';

export function CycleRolloverWorkspace() {
  const [preview, setPreview] = useState<CycleRolloverPreviewData | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const [executeResult, setExecuteResult] =
    useState<CycleRolloverExecuteResult | null>(null);
  const [executeError, setExecuteError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    getValues,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<ExecuteRolloverFormValues>({
    resolver: zodResolver(executeRolloverSchema),
    defaultValues: {
      closingBatch: '2022',
      academicYear: '2025/2026',
      nextBatch: '2023',
      confirmText: '',
      deactivateClosingBatchStudents: false,
    },
  });

  const handlePreview = async () => {
    const valid = await trigger(['closingBatch', 'academicYear']);
    if (!valid) return;

    const { closingBatch, academicYear } = getValues();
    setIsPreviewLoading(true);
    setPreviewError(null);
    setExecuteResult(null);
    try {
      const res = await getCycleRolloverPreview({
        closingBatch: closingBatch.trim(),
        academicYear: academicYear.trim(),
      });
      setPreview(res.data);
    } catch (err) {
      setPreviewError(
        err instanceof Error
          ? err.message
          : 'Unable to load cycle rollover preview.'
      );
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const onExecuteRollover = async (values: ExecuteRolloverFormValues) => {
    setExecuteError(null);
    setExecuteResult(null);
    try {
      const res = await executeCycleRollover({
        closingBatch: values.closingBatch.trim(),
        academicYear: values.academicYear.trim(),
        nextBatch: values.nextBatch.trim(),
        confirmText: values.confirmText.trim(),
        deactivateClosingBatchStudents: values.deactivateClosingBatchStudents,
      });
      setExecuteResult(res.data);
      setPreview(null);
    } catch (err) {
      setExecuteError(
        err instanceof Error
          ? err.message
          : 'Unable to execute academic cycle rollover.'
      );
    }
  };

  return (
    <RoleGuard allowedRoles={['SYSTEM_ADMIN']}>
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Academic Cycle Rollover
          </h1>
          <p className="text-sm text-muted-foreground">
            Close a completed internship cycle, detach active mentor and
            supervisor assignments, archive batch records, and prepare SEIMS for
            the next batch without deleting any historical data.
          </p>
        </div>

        {executeResult && (
          <Alert
            variant="success"
            title={`Academic cycle rolled over (${formatDate(executeResult.rolledOverAt)})`}
          >
            <div className="space-y-1 text-xs">
              <p>
                Closed batch <strong>{executeResult.closingBatch}</strong> (
                {executeResult.academicYear}) and initialized application cycle
                for batch <strong>{executeResult.nextBatch}</strong>.
              </p>
              <p>
                Completed {executeResult.archivedCounts.placementsCompleted}{' '}
                placement(s), ended{' '}
                {executeResult.archivedCounts.mentorAssignmentsEnded} mentor and{' '}
                {executeResult.archivedCounts.supervisorAssignmentsEnded}{' '}
                supervisor assignment(s), processed{' '}
                {executeResult.archivedCounts.closingBatchStudentsAffected}{' '}
                closing-batch student(s) (enrollment status kept active), and
                closed {executeResult.archivedCounts.capacitiesClosed} company
                capacity slot(s).
              </p>
            </div>
          </Alert>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Cycle Configuration</CardTitle>
            <CardDescription>
              Specify the closing batch and academic year, preview the exact
              records affected, then confirm execution.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit(onExecuteRollover)}
              noValidate
              className="space-y-5"
            >
              {previewError && (
                <Alert variant="error" title="Preview failed">
                  {previewError}
                </Alert>
              )}
              {executeError && (
                <Alert variant="error" title="Rollover failed">
                  {executeError}
                </Alert>
              )}

              <div className="grid gap-4 sm:grid-cols-3">
                <Input
                  label="Closing Batch"
                  required
                  placeholder="2022"
                  error={errors.closingBatch?.message}
                  {...register('closingBatch')}
                />
                <Input
                  label="Closing Academic Year"
                  required
                  placeholder="2025/2026"
                  error={errors.academicYear?.message}
                  {...register('academicYear')}
                />
                <Input
                  label="Next Eligible Batch"
                  required
                  placeholder="2023"
                  error={errors.nextBatch?.message}
                  {...register('nextBatch')}
                />
              </div>

              <label className="flex items-start gap-2.5 text-sm text-foreground">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4 rounded border-border"
                  {...register('deactivateClosingBatchStudents')}
                />
                <span>
                  Also deactivate closing-batch student login accounts (leave
                  unchecked so students retain access to their internship grades
                  and recommendation letters during their final academic year).
                </span>
              </label>

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  isLoading={isPreviewLoading}
                  onClick={() => void handlePreview()}
                >
                  Preview Rollover Impact
                </Button>
              </div>

              {preview && (
                <div className="space-y-4 rounded-lg border border-border bg-muted/30 p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-foreground">
                      Pre-Flight Impact Summary (Batch {preview.closingBatch} ·{' '}
                      {preview.academicYear})
                    </h3>
                    <Badge variant="primary">Dry Run</Badge>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-md border border-border bg-card p-3">
                      <p className="text-xs text-muted-foreground">
                        Placements to Complete
                      </p>
                      <p className="text-lg font-bold text-foreground">
                        {preview.counts.activePlacements}
                      </p>
                    </div>
                    <div className="rounded-md border border-border bg-card p-3">
                      <p className="text-xs text-muted-foreground">
                        Mentor Assignments to End
                      </p>
                      <p className="text-lg font-bold text-foreground">
                        {preview.counts.activeMentorAssignments}
                      </p>
                    </div>
                    <div className="rounded-md border border-border bg-card p-3">
                      <p className="text-xs text-muted-foreground">
                        Supervisor Assignments to End
                      </p>
                      <p className="text-lg font-bold text-foreground">
                        {preview.counts.activeSupervisorAssignments}
                      </p>
                    </div>
                    <div className="rounded-md border border-border bg-card p-3">
                      <p className="text-xs text-muted-foreground">
                        Closing Batch Students
                      </p>
                      <p className="text-lg font-bold text-foreground">
                        {preview.counts.activeBatchStudents}
                      </p>
                    </div>
                    <div className="rounded-md border border-border bg-card p-3">
                      <p className="text-xs text-muted-foreground">
                        Company Capacities to Close
                      </p>
                      <p className="text-lg font-bold text-foreground">
                        {preview.counts.openCapacities}
                      </p>
                    </div>
                    <div className="rounded-md border border-border bg-card p-3">
                      <p className="text-xs text-muted-foreground">
                        Defense Accounts to Deactivate
                      </p>
                      <p className="text-lg font-bold text-foreground">
                        {preview.counts.activeDefenseCommitteeAccounts}
                      </p>
                    </div>
                  </div>

                  {(preview.warnings.unpublishedGradesCount > 0 ||
                    preview.warnings.openAppealsCount > 0) && (
                    <Alert variant="warning" title="Readiness Warnings">
                      {preview.warnings.unpublishedGradesCount} active
                      placement(s) still have unpublished grades, and{' '}
                      {preview.warnings.openAppealsCount} open appeal(s) remain
                      for affected students.
                    </Alert>
                  )}

                  <div className="max-w-sm space-y-3 pt-2">
                    <Input
                      label={`Type "${preview.closingBatch}" or "${preview.academicYear}" to confirm`}
                      required
                      placeholder={preview.closingBatch}
                      error={errors.confirmText?.message}
                      {...register('confirmText')}
                    />
                    <Button
                      type="submit"
                      variant="destructive"
                      isLoading={isSubmitting}
                    >
                      Execute Academic Cycle Rollover
                    </Button>
                  </div>
                </div>
              )}
            </form>
          </CardContent>
        </Card>
      </div>
    </RoleGuard>
  );
}
