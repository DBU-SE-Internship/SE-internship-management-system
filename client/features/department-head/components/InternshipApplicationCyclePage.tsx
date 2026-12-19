'use client';

import { useEffect, useState } from 'react';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import {
  fetchInternshipApplicationCycleSettings,
  saveInternshipApplicationCycleSettings,
} from '../api/application-cycle.api';
import type { InternshipApplicationCycleSettings } from '../types/application-cycle.types';
import { DepartmentHeadBackLink } from './DepartmentHeadBackLink';

export function InternshipApplicationCyclePage() {
  const [settings, setSettings] =
    useState<InternshipApplicationCycleSettings | null>(null);
  const [draftEligibleBatch, setDraftEligibleBatch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [reloadVersion, setReloadVersion] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    fetchInternshipApplicationCycleSettings()
      .then((result) => {
        if (!isCurrent) return;
        setSettings(result);
        setDraftEligibleBatch(result.eligibleBatches[0] ?? '');
        setErrorMessage(null);
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : 'Unable to load application cycle settings.'
          );
        }
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [reloadVersion]);

  const hasChanges = Boolean(
    settings &&
      settings.eligibleBatches[0] !== draftEligibleBatch
  );

  async function saveSettings() {
    if (!settings || !hasChanges || isSaving) return;

    const pendingCounts = new Map(
      settings.pendingApplicationsByBatch.map(({ batch, count }) => [
        batch,
        count,
      ])
    );
    const previousBatch = settings.eligibleBatches[0] ?? '';
    const changedEligibilityBatches =
      previousBatch === draftEligibleBatch
        ? []
        : [previousBatch, draftEligibleBatch].filter(Boolean);
    const affectedBatches = changedEligibilityBatches.filter(
      (batch) => (pendingCounts.get(batch) ?? 0) > 0
    );

    if (affectedBatches.length > 0) {
      const affectedApplications = affectedBatches.reduce(
        (total, batch) => total + (pendingCounts.get(batch) ?? 0),
        0
      );
      const confirmed = window.confirm(
        `Changing eligibility for batch${affectedBatches.length === 1 ? '' : 'es'} ${affectedBatches.join(', ')} affects ${affectedApplications} pending application${affectedApplications === 1 ? '' : 's'}. Existing applications and placement history will remain unchanged. Continue?`
      );
      if (!confirmed) return;
    }

    setIsSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const updated = await saveInternshipApplicationCycleSettings({
        isOpen: settings.isOpen,
        eligibleBatches: draftEligibleBatch ? [draftEligibleBatch] : [],
      });
      setSettings(updated);
      setDraftEligibleBatch(updated.eligibleBatches[0] ?? '');
      setSuccessMessage('Eligible batches saved.');
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to save application cycle settings.'
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function toggleApplicationCycle() {
    if (!settings || isSaving) return;

    const nextIsOpen = !settings.isOpen;
    if (nextIsOpen && settings.eligibleBatches.length === 0) {
      setErrorMessage('Select and save at least one eligible batch before opening applications.');
      return;
    }
    if (nextIsOpen && hasChanges) {
      setErrorMessage('Save your batch eligibility changes before opening applications.');
      return;
    }

    if (!nextIsOpen) {
      const affectedApplications = settings.pendingApplicationsByBatch.reduce(
        (total, { count }) => total + count,
        0
      );
      if (affectedApplications > 0) {
        const confirmed = window.confirm(
          `Closing applications affects ${affectedApplications} active application${affectedApplications === 1 ? '' : 's'}. Existing applications and placement history will remain unchanged. Continue?`
        );
        if (!confirmed) return;
      }
    }

    setIsSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const updated = await saveInternshipApplicationCycleSettings({
        isOpen: nextIsOpen,
        eligibleBatches: settings.eligibleBatches,
      });
      setSettings(updated);
      setSuccessMessage(
        nextIsOpen ? 'Applications opened.' : 'Applications closed.'
      );
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to update the application cycle.'
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <RoleGuard allowedRoles={['DEPARTMENT_HEAD']}>
      <div className="space-y-6">
        <div>
          <DepartmentHeadBackLink href="/department-head" label="dashboard" />
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Internship Application Cycle Management
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manually control student access to published internship opportunities
            and choose which recorded student batches can apply.
          </p>
        </div>

        {errorMessage && (
          <Alert variant="error" title="Application cycle settings">
            {errorMessage}
          </Alert>
        )}
        {successMessage && (
          <Alert variant="success" title="Saved">
            {successMessage}
          </Alert>
        )}

        {isLoading ? (
          <PageLoader message="Loading application cycle settings..." />
        ) : !settings ? (
          <EmptyState
            title="Application cycle settings unavailable"
            description={errorMessage ?? 'The settings could not be loaded.'}
            action={
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsLoading(true);
                  setReloadVersion((version) => version + 1);
                }}
              >
                Retry
              </Button>
            }
          />
        ) : (
          <>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-3">
                <CardTitle>Application status</CardTitle>
                <Badge variant={settings.isOpen ? 'success' : 'outline'}>
                  {settings.isOpen ? 'OPEN' : 'CLOSED'}
                </Badge>
              </CardHeader>
              <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium text-foreground">
                    {settings.isOpen
                      ? `Applications are open for ${settings.eligibleBatches.join(', ')}.`
                      : 'Applications are currently closed.'}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {settings.isOpen
                      ? 'Eligible students can apply to published internship opportunities.'
                      : 'Open applications manually when eligible batches are ready.'}
                  </p>
                  {!settings.isOpen &&
                    settings.eligibleBatches.length === 0 && (
                      <p className="mt-1 text-sm text-muted-foreground">
                        Select and save at least one eligible batch to open applications.
                      </p>
                    )}
                  {!settings.isOpen && hasChanges && (
                    <p className="mt-1 text-sm text-muted-foreground">
                      Save your batch eligibility changes before opening applications.
                    </p>
                  )}
                </div>
                <Button
                  type="button"
                  variant={settings.isOpen ? 'outline' : 'primary'}
                  disabled={
                    isSaving ||
                    (!settings.isOpen &&
                      (settings.eligibleBatches.length === 0 || hasChanges))
                  }
                  onClick={() => void toggleApplicationCycle()}
                >
                  {isSaving
                    ? 'Saving…'
                    : settings.isOpen
                      ? 'Close applications'
                      : 'Open applications'}
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Eligible student batches</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Batch options are loaded from existing student profile records.
                  Students can browse opportunities only while the cycle is on
                  and their batch is selected.
                </p>
              </CardHeader>
              <CardContent>
                {settings.availableBatches.length === 0 ? (
                  <EmptyState
                    title="No student batches found"
                    description="Create student profile records before selecting eligible batches."
                  />
                ) : (
                  <Select
                    label="Eligible student batch"
                    options={settings.availableBatches.map((batch) => ({
                      value: batch,
                      label: `${batch} — ${
                        pendingCountsByBatch(settings).get(batch) ?? 0
                      } active application${
                        (pendingCountsByBatch(settings).get(batch) ?? 0) === 1
                          ? ''
                          : 's'
                      }`,
                    }))}
                    value={draftEligibleBatch}
                    placeholder="Select one batch"
                    disabled={isSaving}
                    onChange={(event) => {
                      setSuccessMessage(null);
                      setErrorMessage(null);
                      setDraftEligibleBatch(event.target.value);
                    }}
                  />
                )}
              </CardContent>
            </Card>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                {hasChanges ? 'Unsaved batch changes' : 'Batch settings are up to date'}
              </p>
              <Button
                type="button"
                disabled={
                  !hasChanges ||
                  isSaving
                }
                onClick={() => void saveSettings()}
              >
                {isSaving ? 'Saving…' : 'Save eligible batches'}
              </Button>
            </div>
          </>
        )}
      </div>
    </RoleGuard>
  );
}

function pendingCountsByBatch(
  settings: InternshipApplicationCycleSettings
): Map<string, number> {
  return new Map(
    settings.pendingApplicationsByBatch.map(({ batch, count }) => [batch, count])
  );
}
