'use client';

import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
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
import { Input } from '@/components/ui/input';
import { Select, type SelectOption } from '@/components/ui/select';
import { cn, formatDate, formatEnum } from '@/lib/utils';
import { STUDENT_API_ORIGIN } from '../api/student.api';
import { useStudentAppeals } from '../hooks/useStudentAppeals';
import type {
  AppealCategoryType,
  AppealStatusType,
  StudentAppealItem,
  UploadedAppealEvidenceResult,
} from '../types/student.types';
import { ReportFileUploadField } from './ReportFileUploadField';

type AppealTab = 'LIST' | 'SUBMIT';

const APPEAL_CATEGORY_VALUES = [
  'PLACEMENT',
  'EVALUATION',
  'ATTENDANCE',
  'OTHER',
] as const;

const appealFormSchema = z.object({
  category: z.enum(APPEAL_CATEGORY_VALUES),
  subject: z
    .string()
    .trim()
    .min(1, 'Subject is required.')
    .max(200, 'Subject must not exceed 200 characters.'),
  description: z
    .string()
    .trim()
    .min(1, 'Description is required.')
    .max(4000, 'Description must not exceed 4000 characters.'),
});

type AppealFormValues = z.infer<typeof appealFormSchema>;

const CATEGORY_LABELS: Record<AppealCategoryType, string> = {
  PLACEMENT: 'Placement Decision',
  EVALUATION: 'Evaluation & Grading',
  ATTENDANCE: 'Attendance Record',
  OTHER: 'Other Internship Issue',
};

const CATEGORY_OPTIONS: SelectOption[] = APPEAL_CATEGORY_VALUES.map((value) => ({
  value,
  label: CATEGORY_LABELS[value],
}));

const CATEGORY_FILTER_OPTIONS: SelectOption[] = [
  { value: 'ALL', label: 'All Categories' },
  ...CATEGORY_OPTIONS,
];

const STATUS_FILTER_OPTIONS: SelectOption[] = [
  { value: 'ALL', label: 'All Statuses' },
  { value: 'OPEN', label: 'Open' },
  { value: 'UNDER_REVIEW', label: 'Under Review' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'DISMISSED', label: 'Dismissed' },
];

const STATUS_BADGE_VARIANTS: Record<AppealStatusType, BadgeVariant> = {
  OPEN: 'primary',
  UNDER_REVIEW: 'warning',
  RESOLVED: 'success',
  DISMISSED: 'destructive',
};

const CATEGORY_BADGE_VARIANTS: Record<AppealCategoryType, BadgeVariant> = {
  PLACEMENT: 'secondary',
  EVALUATION: 'primary',
  ATTENDANCE: 'outline',
  OTHER: 'default',
};

function resolveEvidenceHref(evidenceUrl: string): string {
  if (evidenceUrl.startsWith('http://') || evidenceUrl.startsWith('https://')) {
    return evidenceUrl;
  }
  return `${STUDENT_API_ORIGIN}${evidenceUrl}`;
}

function getInitialEvidenceFromAppeal(
  appeal: StudentAppealItem
): UploadedAppealEvidenceResult | null {
  if (!appeal.evidenceUrl) {
    return null;
  }
  return {
    fileId: appeal.id,
    fileUrl: appeal.evidenceUrl,
    originalName: appeal.evidenceFileName ?? 'Supporting Evidence',
    mimeType: appeal.evidenceMimeType ?? 'application/pdf',
    sizeBytes: appeal.evidenceSizeBytes ?? 0,
  };
}

export function StudentAppealsView() {
  const {
    appeals,
    statusFilter,
    categoryFilter,
    isLoading,
    isSubmitting,
    isUploadingEvidence,
    mutatingId,
    errorMessage,
    uploadEvidence,
    submitAppeal,
    updateAppeal,
    deleteAppeal,
    updateFilters,
    refresh,
  } = useStudentAppeals();

  const [activeTab, setActiveTab] = useState<AppealTab>('LIST');
  const [editingAppeal, setEditingAppeal] = useState<StudentAppealItem | null>(
    null
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [uploadedEvidence, setUploadedEvidence] =
    useState<UploadedAppealEvidenceResult | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    variant: 'success' | 'error';
    message: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<AppealFormValues>({
    resolver: zodResolver(appealFormSchema),
    defaultValues: {
      category: 'PLACEMENT',
      subject: '',
      description: '',
    },
  });

  const descriptionValue =
    useWatch({
      control,
      name: 'description',
      defaultValue: '',
    }) ?? '';

  const startCreateAppeal = () => {
    setEditingAppeal(null);
    setUploadedEvidence(null);
    setUploadError(null);
    setFeedbackBanner(null);
    reset({
      category: 'PLACEMENT',
      subject: '',
      description: '',
    });
    setActiveTab('SUBMIT');
  };

  const startEditAppeal = (appeal: StudentAppealItem) => {
    setEditingAppeal(appeal);
    setUploadedEvidence(getInitialEvidenceFromAppeal(appeal));
    setUploadError(null);
    setFeedbackBanner(null);
    reset({
      category: appeal.category,
      subject: appeal.subject,
      description: appeal.description,
    });
    setActiveTab('SUBMIT');
  };

  const cancelEdit = () => {
    setEditingAppeal(null);
    setUploadedEvidence(null);
    setUploadError(null);
    reset({
      category: 'PLACEMENT',
      subject: '',
      description: '',
    });
    setActiveTab('LIST');
  };

  const onSubmitForm = async (values: AppealFormValues) => {
    setFeedbackBanner(null);
    if (uploadError) {
      return;
    }

    try {
      if (editingAppeal) {
        await updateAppeal(editingAppeal.id, {
          category: values.category,
          subject: values.subject,
          description: values.description,
          evidenceUrl: uploadedEvidence ? uploadedEvidence.fileUrl : null,
        });
        setFeedbackBanner({
          variant: 'success',
          message: 'Your open appeal has been updated.',
        });
      } else {
        await submitAppeal({
          category: values.category,
          subject: values.subject,
          description: values.description,
          evidenceUrl: uploadedEvidence?.fileUrl,
        });
        setFeedbackBanner({
          variant: 'success',
          message:
            'Your appeal has been submitted and assigned status OPEN for review.',
        });
      }

      setEditingAppeal(null);
      setUploadedEvidence(null);
      setUploadError(null);
      reset({
        category: 'PLACEMENT',
        subject: '',
        description: '',
      });
      setActiveTab('LIST');
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to save your appeal. Please try again.';
      setFeedbackBanner({
        variant: 'error',
        message,
      });
    }
  };

  const handleConfirmDelete = async (appealId: string) => {
    setFeedbackBanner(null);
    try {
      await deleteAppeal(appealId);
      setConfirmDeleteId(null);
      setFeedbackBanner({
        variant: 'success',
        message: 'Open appeal deleted successfully.',
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to delete this appeal.';
      setFeedbackBanner({
        variant: 'error',
        message,
      });
    }
  };

  const openCount = appeals.filter((item) => item.status === 'OPEN').length;
  const underReviewCount = appeals.filter(
    (item) => item.status === 'UNDER_REVIEW'
  ).length;
  const finalizedCount = appeals.filter(
    (item) => item.status === 'RESOLVED' || item.status === 'DISMISSED'
  ).length;

  return (
    <RoleGuard allowedRoles={['STUDENT']}>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Appeals &amp; Grievance Tracking
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Submit formal internship appeals with supporting evidence and track
              review status and official resolution notes.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={refresh}
              disabled={isLoading}
            >
              Refresh
            </Button>
            <Button type="button" size="sm" onClick={startCreateAppeal}>
              Submit New Appeal
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-border pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('LIST')}
            className={cn(
              'rounded-md px-3.5 py-2 text-sm font-medium transition-colors',
              activeTab === 'LIST'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
          >
            My Appeals ({appeals.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('SUBMIT')}
            className={cn(
              'rounded-md px-3.5 py-2 text-sm font-medium transition-colors',
              activeTab === 'SUBMIT'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
          >
            {editingAppeal ? 'Edit Open Appeal' : 'Submit Appeal'}
          </button>
        </div>

        {feedbackBanner && (
          <Alert variant={feedbackBanner.variant}>{feedbackBanner.message}</Alert>
        )}

        {errorMessage && (
          <Alert variant="error" title="Could not load appeals">
            <p>{errorMessage}</p>
          </Alert>
        )}

        {activeTab === 'SUBMIT' ? (
          <Card>
            <CardHeader>
              <CardTitle>
                {editingAppeal ? 'Edit Open Appeal' : 'Submit a Formal Appeal'}
              </CardTitle>
              <CardDescription>
                {editingAppeal
                  ? 'You can update this appeal while its status remains OPEN.'
                  : 'Provide a clear category, concise subject, full explanation, and optional PDF, PNG, or JPG/JPEG supporting evidence (max 10 MB).'}
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleSubmit(onSubmitForm)} noValidate>
              <CardContent className="space-y-5">
                <div className="grid gap-4 md:grid-cols-2">
                  <Select
                    id="appeal-category"
                    label="Appeal Category"
                    required
                    options={CATEGORY_OPTIONS}
                    error={errors.category?.message}
                    disabled={isSubmitting || isUploadingEvidence}
                    {...register('category')}
                  />

                  <Input
                    id="appeal-subject"
                    label="Subject"
                    required
                    placeholder="Brief title summarizing your appeal"
                    error={errors.subject?.message}
                    disabled={isSubmitting || isUploadingEvidence}
                    {...register('subject')}
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="appeal-description"
                      className="text-sm font-medium text-foreground"
                    >
                      Description <span className="text-destructive">*</span>
                    </label>
                    <span className="text-xs text-muted-foreground">
                      {descriptionValue.length} / 4000
                    </span>
                  </div>
                  <textarea
                    id="appeal-description"
                    rows={6}
                    disabled={isSubmitting || isUploadingEvidence}
                    aria-invalid={Boolean(errors.description)}
                    placeholder="Explain the issue, relevant dates, and the outcome or review you are requesting..."
                    className={cn(
                      'w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground',
                      'focus:border-transparent focus:outline-none focus:ring-2 focus:ring-ring',
                      'disabled:cursor-not-allowed disabled:opacity-50',
                      errors.description &&
                        'border-destructive focus:ring-destructive'
                    )}
                    {...register('description')}
                  />
                  {errors.description?.message && (
                    <p className="text-xs text-destructive">
                      {errors.description.message}
                    </p>
                  )}
                </div>

                <ReportFileUploadField
                  id="appeal-evidence-upload"
                  label="Supporting Evidence"
                  required={false}
                  maxSizeMb={10}
                  preset="appealEvidence"
                  uploadedFile={uploadedEvidence}
                  disabled={isSubmitting}
                  onUploaded={setUploadedEvidence}
                  onUploadFile={uploadEvidence}
                  onValidationError={setUploadError}
                />
              </CardContent>

              <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <p className="text-xs text-muted-foreground">
                  Appeals can only be modified or deleted while status is{' '}
                  <span className="font-semibold text-foreground">OPEN</span>.
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={cancelEdit}
                    disabled={isSubmitting || isUploadingEvidence}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    isLoading={isSubmitting}
                    disabled={isUploadingEvidence}
                  >
                    {editingAppeal ? 'Save Changes' : 'Submit Appeal'}
                  </Button>
                </div>
              </CardFooter>
            </form>
          </Card>
        ) : isLoading ? (
          <PageLoader message="Loading your submitted appeals..." />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Total Shown</CardDescription>
                  <CardTitle className="text-2xl">{appeals.length}</CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground">
                  Matching current filters
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Open (Editable)</CardDescription>
                  <CardTitle className="text-2xl text-primary">
                    {openCount}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground">
                  Can still be edited or withdrawn
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Under Review</CardDescription>
                  <CardTitle className="text-2xl">{underReviewCount}</CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground">
                  Locked during investigation
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Resolved / Dismissed</CardDescription>
                  <CardTitle className="text-2xl">{finalizedCount}</CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground">
                  Final decision recorded
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Filter Appeal History</CardTitle>
                <CardDescription>
                  Narrow your appeal history by status or category.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-2">
                <Select
                  id="filter-appeal-status"
                  label="Status"
                  value={statusFilter}
                  options={STATUS_FILTER_OPTIONS}
                  onChange={(event) =>
                    updateFilters({
                      status: event.target.value as AppealStatusType | 'ALL',
                    })
                  }
                />
                <Select
                  id="filter-appeal-category"
                  label="Category"
                  value={categoryFilter}
                  options={CATEGORY_FILTER_OPTIONS}
                  onChange={(event) =>
                    updateFilters({
                      category: event.target.value as AppealCategoryType | 'ALL',
                    })
                  }
                />
              </CardContent>
            </Card>

            {appeals.length === 0 ? (
              <EmptyState
                title="No Appeals Found"
                description={
                  statusFilter !== 'ALL' || categoryFilter !== 'ALL'
                    ? 'No appeals match the selected status or category filter.'
                    : 'You have not submitted any appeals yet. If you need to contest a placement, evaluation, or attendance decision, submit an appeal.'
                }
                action={
                  statusFilter !== 'ALL' || categoryFilter !== 'ALL' ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        updateFilters({ status: 'ALL', category: 'ALL' })
                      }
                    >
                      Clear Filters
                    </Button>
                  ) : (
                    <Button type="button" onClick={startCreateAppeal}>
                      Submit First Appeal
                    </Button>
                  )
                }
              />
            ) : (
              <div className="space-y-4">
                {appeals.map((appeal) => {
                  const isMutating = mutatingId === appeal.id;
                  const isConfirmingDelete = confirmDeleteId === appeal.id;

                  return (
                    <Card key={appeal.id}>
                      <CardHeader className="border-b border-border pb-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge
                                variant={CATEGORY_BADGE_VARIANTS[appeal.category]}
                              >
                                {CATEGORY_LABELS[appeal.category]}
                              </Badge>
                              <Badge variant={STATUS_BADGE_VARIANTS[appeal.status]}>
                                {formatEnum(appeal.status)}
                              </Badge>
                              <span className="font-mono text-xs text-muted-foreground">
                                #{appeal.id.slice(0, 8)}
                              </span>
                            </div>
                            <CardTitle className="text-lg">
                              {appeal.subject}
                            </CardTitle>
                            <CardDescription>
                              Submitted {formatDate(appeal.createdAt)} · Last
                              updated {formatDate(appeal.updatedAt)}
                            </CardDescription>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {appeal.canModify ? (
                              <>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  disabled={isMutating}
                                  onClick={() => startEditAppeal(appeal)}
                                >
                                  Edit
                                </Button>
                                {isConfirmingDelete ? (
                                  <div className="flex items-center gap-1.5">
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="destructive"
                                      isLoading={isMutating}
                                      onClick={() =>
                                        void handleConfirmDelete(appeal.id)
                                      }
                                    >
                                      Confirm Delete
                                    </Button>
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="ghost"
                                      disabled={isMutating}
                                      onClick={() => setConfirmDeleteId(null)}
                                    >
                                      Cancel
                                    </Button>
                                  </div>
                                ) : (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="destructive"
                                    disabled={isMutating}
                                    onClick={() => setConfirmDeleteId(appeal.id)}
                                  >
                                    Delete
                                  </Button>
                                )}
                              </>
                            ) : (
                              <Badge variant="outline">Locked for Review</Badge>
                            )}
                          </div>
                        </div>
                      </CardHeader>

                      <CardContent className="space-y-4 pt-4 text-sm">
                        <div className="rounded-md border border-border bg-muted/30 p-3.5">
                          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                            Appeal Details
                          </p>
                          <p className="mt-1.5 whitespace-pre-wrap leading-relaxed text-foreground">
                            {appeal.description}
                          </p>
                        </div>

                        {appeal.evidenceUrl && (
                          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-background px-3.5 py-2.5 text-xs">
                            <div className="min-w-0">
                              <p className="font-medium text-foreground">
                                Supporting Evidence:{' '}
                                {appeal.evidenceFileName ?? 'Attached Document'}
                              </p>
                              {appeal.evidenceSizeBytes !== null && (
                                <p className="text-muted-foreground">
                                  {(appeal.evidenceSizeBytes / 1024).toFixed(1)}{' '}
                                  KB
                                </p>
                              )}
                            </div>
                            <a
                              href={resolveEvidenceHref(appeal.evidenceUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex h-8 items-center rounded-md border border-border bg-primary-light px-3 text-xs font-medium text-primary hover:bg-primary hover:text-primary-foreground"
                            >
                              Download / View Evidence
                            </a>
                          </div>
                        )}

                        {appeal.resolutionNote ? (
                          <div
                            className={cn(
                              'rounded-md border p-3.5 text-sm',
                              appeal.status === 'RESOLVED'
                                ? 'border-green-200 bg-green-50/70'
                                : appeal.status === 'DISMISSED'
                                  ? 'border-red-200 bg-red-50/70'
                                  : 'border-primary/30 bg-primary-light/40'
                            )}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="font-semibold uppercase tracking-wide text-foreground">
                                Official Resolution Note
                              </span>
                              <span className="text-muted-foreground">
                                {appeal.reviewerName
                                  ? `Reviewed by ${appeal.reviewerName}`
                                  : 'Department / Reviewer'}
                                {appeal.resolvedAt
                                  ? ` · ${formatDate(appeal.resolvedAt)}`
                                  : ''}
                              </span>
                            </div>
                            <p className="mt-1.5 whitespace-pre-wrap leading-relaxed text-foreground">
                              {appeal.resolutionNote}
                            </p>
                          </div>
                        ) : (
                          <p className="text-xs text-muted-foreground">
                            {appeal.canModify
                              ? 'Awaiting review. You may still edit or delete this appeal before investigation starts.'
                              : `This appeal is ${formatEnum(appeal.status).toLowerCase()} and can no longer be modified or deleted.`}
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </RoleGuard>
  );
}
