'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { PageLoader } from '@/components/feedback/loading-spinner';
import {
  RecommendationLetterCanvas,
  resolveBackendAssetUrl,
} from './RecommendationLetterCanvas';
import { BackLink } from '@/components/ui/back-link';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { cn, formatDate } from '@/lib/utils';
import type {
  RecommendationFieldKey,
  RecommendationFieldLayout,
} from '../types/recommendations.types';
import {
  downloadCompanyRecommendationPdf,
  getCompanyRecommendationWorkspace,
  issueCompanyRecommendationLetter,
} from '../api/recommendations.api';
import {
  issueRecommendationLetterSchema,
  type IssueRecommendationLetterFormValues,
} from '../schemas/recommendations.schema';
import type {
  CompanyRecommendationTemplateDTO,
  RecommendationWorkspaceDTO,
} from '../types/recommendations.types';
import { RecommendationAssetsUploadPanel } from './RecommendationAssetsUploadPanel';
import {
  DEFAULT_RECOMMENDATION_FIELD_LAYOUT,
  RecommendationFieldLayoutControls,
} from './RecommendationFieldLayoutControls';
import { RecommendationPlaceholderChips } from './RecommendationPlaceholderChips';
import { resolveRecommendationPlaceholders } from '../utils/recommendation-placeholders';

interface StudentRecommendationWorkspaceProps {
  placementId: string;
}

export function StudentRecommendationWorkspace({
  placementId,
}: StudentRecommendationWorkspaceProps) {
  const [workspace, setWorkspace] = useState<RecommendationWorkspaceDTO | null>(
    null
  );
  const [template, setTemplate] =
    useState<CompanyRecommendationTemplateDTO | null>(null);
  const [fieldLayout, setFieldLayout] = useState<RecommendationFieldLayout>(
    DEFAULT_RECOMMENDATION_FIELD_LAYOUT
  );
  const [selectedField, setSelectedField] =
    useState<RecommendationFieldKey>('recommendationStatement');
  const [showLayoutEditor, setShowLayoutEditor] = useState(false);
  const [useCurrentTemplateAssets, setUseCurrentTemplateAssets] =
    useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isIssuing, setIsIssuing] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<IssueRecommendationLetterFormValues>({
    resolver: zodResolver(issueRecommendationLetterSchema),
    defaultValues: {
      issueDateText: '',
      signerName: '',
      signerTitle: '',
      internshipDetails: '',
      performanceSummary: '',
      recommendationStatement: '',
    },
  });

  const watched = watch();

  const loadWorkspace = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await getCompanyRecommendationWorkspace(placementId);
      setWorkspace(data);
      setTemplate(data.template);
      setUseCurrentTemplateAssets(false);
      const activeLayout =
        data.issuedLetter?.fieldLayout ?? data.template.fieldLayout;
      setFieldLayout(activeLayout);

      const source = data.issuedLetter ?? data.autoPopulated;
      reset({
        issueDateText: source.issueDateText,
        signerName: source.signerName ?? '',
        signerTitle: source.signerTitle ?? '',
        internshipDetails: source.internshipDetails,
        performanceSummary: source.performanceSummary,
        recommendationStatement: source.recommendationStatement,
      });
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to load recommendation workspace for this student.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [placementId, reset]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  async function onIssueLetter(values: IssueRecommendationLetterFormValues) {
    if (!workspace?.placement.isEligible) {
      return;
    }

    setIsIssuing(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const issued = await issueCompanyRecommendationLetter(placementId, {
        issueDateText: values.issueDateText.trim(),
        signerName: values.signerName.trim() || null,
        signerTitle: values.signerTitle.trim() || null,
        internshipDetails: values.internshipDetails.trim(),
        performanceSummary: values.performanceSummary.trim(),
        recommendationStatement: values.recommendationStatement.trim(),
        fieldLayout,
      });
      setWorkspace((prev) => (prev ? { ...prev, issuedLetter: issued } : prev));
      setUseCurrentTemplateAssets(false);
      setSuccessMessage(
        'Recommendation letter issued and published to the student dashboard.'
      );
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to issue recommendation letter.'
      );
    } finally {
      setIsIssuing(false);
    }
  }

  async function handleDownloadPdf() {
    setIsDownloading(true);
    setErrorMessage(null);
    try {
      await downloadCompanyRecommendationPdf(placementId);
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to download recommendation letter PDF.'
      );
    } finally {
      setIsDownloading(false);
    }
  }

  function handleMoveField(
    key: RecommendationFieldKey,
    nextX: number,
    nextY: number
  ) {
    setFieldLayout((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        x: nextX,
        y: nextY,
      },
    }));
  }

  const placeholderContext = workspace
    ? {
        studentName: workspace.autoPopulated.studentName,
        studentIdentifier: workspace.autoPopulated.studentIdentifier,
        department: workspace.autoPopulated.department,
        companyName: workspace.autoPopulated.companyName,
        startDate: workspace.placement.startDate,
        endDate: workspace.placement.endDate,
        academicYear: workspace.placement.academicYear,
        assignedTechnicalArea: workspace.placement.assignedTechnicalArea,
        supervisorName: workspace.autoPopulated.supervisorName,
        evaluationPercentage: workspace.autoPopulated.evaluationPercentage,
        issueDateText: watched.issueDateText,
        signerName: watched.signerName.trim() || null,
        signerTitle: watched.signerTitle.trim() || null,
      }
    : null;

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
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <BackLink href="/company-rep/students" label="students" />
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {workspace
                ? `Recommendation Letter — ${workspace.autoPopulated.studentName}`
                : 'Recommendation Letter'}
            </h1>
            {workspace ? (
              <p className="mt-1 text-sm text-muted-foreground">
                {workspace.autoPopulated.studentIdentifier ?? 'ID pending'} •{' '}
                {workspace.placement.assignedTechnicalArea} •{' '}
                {formatDate(workspace.placement.startDate)} –{' '}
                {formatDate(workspace.placement.endDate)}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/company-rep/students/recommendation-template"
              className={buttonVariants({ size: 'sm', variant: 'outline' })}
            >
              Manage Template
            </Link>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => window.print()}
              disabled={!workspace}
            >
              Print Preview
            </Button>
            {workspace?.issuedLetter ? (
              <Button
                type="button"
                size="sm"
                variant="primary"
                isLoading={isDownloading}
                onClick={() => void handleDownloadPdf()}
              >
                Download PDF
              </Button>
            ) : null}
          </div>
        </div>

        {errorMessage ? (
          <Alert variant="error" title="Error">
            {errorMessage}
          </Alert>
        ) : null}

        {successMessage ? (
          <Alert variant="success" title="Letter Issued">
            {successMessage}
          </Alert>
        ) : null}

        {isLoading || !workspace || !template ? (
          <PageLoader message="Loading student recommendation studio..." />
        ) : (
          <>
            {!workspace.placement.isEligible ? (
              <Alert
                variant="warning"
                title="Placement not yet completed"
              >
                Recommendation letters can only be issued once this student’s placement status is Completed (currently{' '}
                {workspace.placement.status}). You can still prepare your company template in advance.
              </Alert>
            ) : null}

            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
              <div className="space-y-6">
                <Card>
                  <CardHeader className="border-b border-border pb-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <CardTitle className="text-base">
                        Letter Content (Auto-Populated)
                      </CardTitle>
                      {workspace.issuedLetter ? (
                        <Badge variant="success">
                          Issued on {formatDate(workspace.issuedLetter.issuedAt)}
                        </Badge>
                      ) : (
                        <Badge variant="secondary">Draft Preview</Badge>
                      )}
                    </div>
                  </CardHeader>

                  <CardContent className="pt-5">
                    <form
                      onSubmit={handleSubmit(onIssueLetter)}
                      className="space-y-4"
                      noValidate
                    >
                      <div className="grid gap-4 sm:grid-cols-3">
                        <Input
                          label="Issue Date"
                          error={errors.issueDateText?.message}
                          {...register('issueDateText')}
                        />
                        <Input
                          label="Signer Name"
                          placeholder="e.g. Samuel Abera"
                          error={errors.signerName?.message}
                          {...register('signerName')}
                        />
                        <Input
                          label="Signer Title"
                          placeholder="e.g. CTO"
                          error={errors.signerTitle?.message}
                          {...register('signerTitle')}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="rec-internship-details"
                          className="block text-sm font-medium text-foreground"
                        >
                          Internship Details
                        </label>
                        <textarea
                          id="rec-internship-details"
                          rows={3}
                          className={cn(
                            'w-full rounded-md border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30',
                            errors.internshipDetails
                              ? 'border-destructive'
                              : 'border-border'
                          )}
                          {...register('internshipDetails')}
                        />
                        {errors.internshipDetails ? (
                          <p className="text-xs text-destructive">
                            {errors.internshipDetails.message}
                          </p>
                        ) : null}
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="rec-performance-summary"
                          className="block text-sm font-medium text-foreground"
                        >
                          Performance Summary
                        </label>
                        <textarea
                          id="rec-performance-summary"
                          rows={3}
                          className={cn(
                            'w-full rounded-md border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30',
                            errors.performanceSummary
                              ? 'border-destructive'
                              : 'border-border'
                          )}
                          {...register('performanceSummary')}
                        />
                        {errors.performanceSummary ? (
                          <p className="text-xs text-destructive">
                            {errors.performanceSummary.message}
                          </p>
                        ) : null}
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="rec-statement"
                          className="block text-sm font-medium text-foreground"
                        >
                          Recommendation Statement
                        </label>
                        <textarea
                          id="rec-statement"
                          rows={5}
                          className={cn(
                            'w-full rounded-md border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30',
                            errors.recommendationStatement
                              ? 'border-destructive'
                              : 'border-border'
                          )}
                          {...register('recommendationStatement')}
                        />
                        {errors.recommendationStatement ? (
                          <p className="text-xs text-destructive">
                            {errors.recommendationStatement.message}
                          </p>
                        ) : null}
                        <RecommendationPlaceholderChips
                          onInsert={(token) => {
                            const current = getValues('recommendationStatement');
                            const next = current
                              ? `${current}${current.endsWith(' ') || current.endsWith('\n') ? '' : ' '}${token}`
                              : token;
                            setValue('recommendationStatement', next, {
                              shouldDirty: true,
                              shouldValidate: true,
                            });
                          }}
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setShowLayoutEditor((prev) => !prev)}
                        >
                          {showLayoutEditor
                            ? 'Hide Assets & Layout'
                            : 'Customize Assets & Layout'}
                        </Button>

                        <Button
                          type="submit"
                          variant="primary"
                          isLoading={isIssuing}
                          disabled={!workspace.placement.isEligible}
                        >
                          {workspace.issuedLetter
                            ? 'Update & Re-issue Letter'
                            : 'Issue Recommendation Letter'}
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>

                {showLayoutEditor ? (
                  <>
                    <RecommendationAssetsUploadPanel
                      template={template}
                      onTemplateUpdated={(updated) => {
                        setTemplate(updated);
                        setUseCurrentTemplateAssets(true);
                      }}
                    />
                    <RecommendationFieldLayoutControls
                      fieldLayout={fieldLayout}
                      selectedField={selectedField}
                      onSelectField={setSelectedField}
                      onChangeLayout={setFieldLayout}
                    />
                  </>
                ) : null}
              </div>

              <div>
                <Card>
                  <CardHeader className="border-b border-border pb-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <CardTitle className="text-base">
                          Live Letter Preview
                        </CardTitle>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {showLayoutEditor
                            ? 'Drag fields on the preview to adjust placement before issuing.'
                            : 'Exact A4 preview of the recommendation letter that will be issued.'}
                        </p>
                      </div>
                      {workspace.autoPopulated.evaluationPercentage !== null ? (
                        <Badge variant="outline">
                          Supervisor Score:{' '}
                          {Math.round(
                            workspace.autoPopulated.evaluationPercentage
                          )}
                          %
                        </Badge>
                      ) : null}
                    </div>
                  </CardHeader>

                  <CardContent className="bg-muted/30 p-4">
                    <RecommendationLetterCanvas
                      interactive={showLayoutEditor}
                      selectedField={showLayoutEditor ? selectedField : null}
                      onSelectField={setSelectedField}
                      onMoveField={handleMoveField}
                      fieldLayout={fieldLayout}
                      templateAssetUrl={resolveBackendAssetUrl(
                        useCurrentTemplateAssets
                          ? template.templateAssetUrl
                          : (workspace.issuedLetter?.templateAssetUrl ??
                            template.templateAssetUrl)
                      )}
                      templateMimeType={
                        useCurrentTemplateAssets
                          ? template.templateMimeType
                          : (workspace.issuedLetter?.templateMimeType ??
                            template.templateMimeType)
                      }
                      logoAssetUrl={resolveBackendAssetUrl(
                        useCurrentTemplateAssets
                          ? template.logoAssetUrl
                          : (workspace.issuedLetter?.logoAssetUrl ??
                            template.logoAssetUrl)
                      )}
                      signatureAssetUrl={resolveBackendAssetUrl(
                        useCurrentTemplateAssets
                          ? template.signatureAssetUrl
                          : (workspace.issuedLetter?.signatureAssetUrl ??
                            template.signatureAssetUrl)
                      )}
                      values={{
                        companyName: workspace.autoPopulated.companyName,
                        studentName: workspace.autoPopulated.studentName,
                        studentIdentifier:
                          workspace.autoPopulated.studentIdentifier,
                        internshipDetails: placeholderContext
                          ? resolveRecommendationPlaceholders(
                              watched.internshipDetails,
                              placeholderContext
                            )
                          : watched.internshipDetails,
                        performanceSummary: placeholderContext
                          ? resolveRecommendationPlaceholders(
                              watched.performanceSummary,
                              placeholderContext
                            )
                          : watched.performanceSummary,
                        recommendationStatement: placeholderContext
                          ? resolveRecommendationPlaceholders(
                              watched.recommendationStatement,
                              placeholderContext
                            )
                          : watched.recommendationStatement,
                        issueDateText: watched.issueDateText,
                        signerName: watched.signerName.trim() || null,
                        signerTitle: watched.signerTitle.trim() || null,
                      }}
                    />
                  </CardContent>
                </Card>
              </div>
            </div>
          </>
        )}
      </div>
    </RoleGuard>
  );
}
