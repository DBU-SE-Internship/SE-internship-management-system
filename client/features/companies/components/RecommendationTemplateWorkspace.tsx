'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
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
import { getMyCompanyProfile } from '../api/companies.api';
import {
  getMyCompanyRecommendationTemplate,
  listEligibleRecommendationStudents,
  updateMyCompanyRecommendationTemplate,
} from '../api/recommendations.api';
import {
  updateRecommendationTemplateSchema,
  type UpdateRecommendationTemplateFormValues,
} from '../schemas/recommendations.schema';
import type {
  CompanyRecommendationTemplateDTO,
  EligibleRecommendationStudentDTO,
} from '../types/recommendations.types';
import { RecommendationAssetsUploadPanel } from './RecommendationAssetsUploadPanel';
import {
  DEFAULT_RECOMMENDATION_FIELD_LAYOUT,
  RecommendationFieldLayoutControls,
} from './RecommendationFieldLayoutControls';
import { RecommendationPlaceholderChips } from './RecommendationPlaceholderChips';
import { resolveRecommendationPlaceholders } from '../utils/recommendation-placeholders';

export function RecommendationTemplateWorkspace() {
  const [template, setTemplate] =
    useState<CompanyRecommendationTemplateDTO | null>(null);
  const [companyName, setCompanyName] = useState('Host Company');
  const [eligibleStudents, setEligibleStudents] = useState<
    EligibleRecommendationStudentDTO[]
  >([]);
  const [fieldLayout, setFieldLayout] = useState<RecommendationFieldLayout>(
    DEFAULT_RECOMMENDATION_FIELD_LAYOUT
  );
  const [selectedField, setSelectedField] =
    useState<RecommendationFieldKey>('studentName');
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [isSavingLayout, setIsSavingLayout] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<UpdateRecommendationTemplateFormValues>({
    resolver: zodResolver(updateRecommendationTemplateSchema),
    defaultValues: {
      signerName: '',
      signerTitle: '',
      defaultRecommendation: '',
    },
  });

  const watchedValues = watch();

  const loadWorkspace = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [tmpl, profile, students] = await Promise.all([
        getMyCompanyRecommendationTemplate(),
        getMyCompanyProfile(),
        listEligibleRecommendationStudents(),
      ]);
      setTemplate(tmpl);
      setCompanyName(profile.name);
      setEligibleStudents(students);
      setFieldLayout(tmpl.fieldLayout);
      reset({
        signerName: tmpl.signerName ?? '',
        signerTitle: tmpl.signerTitle ?? '',
        defaultRecommendation: tmpl.defaultRecommendation ?? '',
      });
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to load recommendation template workspace.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [reset]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  async function onSaveSettings(values: UpdateRecommendationTemplateFormValues) {
    setIsSavingSettings(true);
    setErrorMessage(null);
    setSaveMessage(null);
    try {
      const updated = await updateMyCompanyRecommendationTemplate({
        signerName: values.signerName.trim() || null,
        signerTitle: values.signerTitle.trim() || null,
        defaultRecommendation: values.defaultRecommendation.trim(),
        fieldLayout,
      });
      setTemplate(updated);
      setFieldLayout(updated.fieldLayout);
      setSaveMessage('Template signer settings and field positions saved.');
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to save template settings.'
      );
    } finally {
      setIsSavingSettings(false);
    }
  }

  async function handleSaveLayoutOnly() {
    setIsSavingLayout(true);
    setErrorMessage(null);
    setSaveMessage(null);
    try {
      const updated = await updateMyCompanyRecommendationTemplate({
        fieldLayout,
      });
      setTemplate(updated);
      setFieldLayout(updated.fieldLayout);
      setSaveMessage('Field positions saved successfully.');
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to save field positions.'
      );
    } finally {
      setIsSavingLayout(false);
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

  const todayFormatted = new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date());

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
              Recommendation Letter Template
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Upload your company letterhead, logo, and authorized signature, then position dynamic student details.
            </p>
          </div>
        </div>

        {errorMessage ? (
          <Alert variant="error" title="Action failed">
            {errorMessage}
          </Alert>
        ) : null}

        {saveMessage ? (
          <Alert variant="success" title="Saved">
            {saveMessage}
          </Alert>
        ) : null}

        {isLoading || !template ? (
          <PageLoader message="Loading recommendation template workspace..." />
        ) : (
          <>
            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
              <div className="space-y-6">
                <RecommendationAssetsUploadPanel
                  template={template}
                  onTemplateUpdated={(updated) => {
                    setTemplate(updated);
                    setFieldLayout(updated.fieldLayout);
                  }}
                />

                <Card>
                  <CardHeader className="border-b border-border pb-4">
                    <CardTitle className="text-base">
                      Default Signer & Statement
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-5">
                    <form
                      onSubmit={handleSubmit(onSaveSettings)}
                      className="space-y-4"
                      noValidate
                    >
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Input
                          label="Authorized Signer Name"
                          placeholder="e.g. Samuel Abera"
                          error={errors.signerName?.message}
                          {...register('signerName')}
                        />
                        <Input
                          label="Signer Title"
                          placeholder="e.g. Engineering Director"
                          error={errors.signerTitle?.message}
                          {...register('signerTitle')}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="default-recommendation-statement"
                          className="block text-sm font-medium text-foreground"
                        >
                          Default Recommendation Statement
                        </label>
                        <textarea
                          id="default-recommendation-statement"
                          rows={4}
                          placeholder="Optional default endorsement paragraph automatically pre-filled when issuing student recommendation letters..."
                          className={cn(
                            'w-full rounded-md border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30',
                            errors.defaultRecommendation
                              ? 'border-destructive'
                              : 'border-border'
                          )}
                          {...register('defaultRecommendation')}
                        />
                        {errors.defaultRecommendation ? (
                          <p className="text-xs text-destructive">
                            {errors.defaultRecommendation.message}
                          </p>
                        ) : null}
                        <RecommendationPlaceholderChips
                          onInsert={(token) => {
                            const current = getValues('defaultRecommendation');
                            const next = current
                              ? `${current}${current.endsWith(' ') || current.endsWith('\n') ? '' : ' '}${token}`
                              : token;
                            setValue('defaultRecommendation', next, {
                              shouldDirty: true,
                              shouldValidate: true,
                            });
                          }}
                        />
                      </div>

                      <div className="flex justify-end">
                        <Button
                          type="submit"
                          variant="primary"
                          isLoading={isSavingSettings}
                        >
                          Save Template Settings
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>

                <RecommendationFieldLayoutControls
                  fieldLayout={fieldLayout}
                  selectedField={selectedField}
                  onSelectField={setSelectedField}
                  onChangeLayout={setFieldLayout}
                  onSaveLayout={() => void handleSaveLayoutOnly()}
                  isSaving={isSavingLayout}
                />
              </div>

              <div className="space-y-3">
                <Card>
                  <CardHeader className="border-b border-border pb-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <CardTitle className="text-base">
                          Interactive A4 Letter Preview
                        </CardTitle>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Drag any outlined block to reposition it. Live student records replace sample data when issuing.
                        </p>
                      </div>
                      <Badge variant="primary">Interactive</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="bg-muted/30 p-4">
                    <RecommendationLetterCanvas
                      interactive
                      selectedField={selectedField}
                      onSelectField={setSelectedField}
                      onMoveField={handleMoveField}
                      fieldLayout={fieldLayout}
                      templateAssetUrl={resolveBackendAssetUrl(
                        template.templateAssetUrl
                      )}
                      templateMimeType={template.templateMimeType}
                      logoAssetUrl={resolveBackendAssetUrl(
                        template.logoAssetUrl
                      )}
                      signatureAssetUrl={resolveBackendAssetUrl(
                        template.signatureAssetUrl
                      )}
                      values={{
                        companyName,
                        studentName: 'Abebe Bikila',
                        studentIdentifier: 'DBU/SE/140021',
                        internshipDetails:
                          'Completed a Software Engineering internship in Full-Stack Web Development during the 2025/2026 academic year under the supervision of Samuel Abera.',
                        performanceSummary:
                          'Achieved a final industry supervisor evaluation score of 92% and submitted a completed final internship report.',
                        recommendationStatement: resolveRecommendationPlaceholders(
                          watchedValues.defaultRecommendation.trim() ||
                            `We are pleased to recommend {{student.full_name}}, who successfully completed an internship program at {{company.name}} from {{internship.start_date}} to {{internship.end_date}}.`,
                          {
                            companyName,
                            studentName: 'Abebe Bikila',
                            studentIdentifier: 'DBU/SE/140021',
                            department: 'SE',
                            startDate: '2026-02-01T00:00:00.000Z',
                            endDate: '2026-06-30T00:00:00.000Z',
                            academicYear: '2025/2026',
                            assignedTechnicalArea: 'Full-Stack Web Development',
                            supervisorName: 'Samuel Abera',
                            evaluationPercentage: 92,
                            issueDateText: todayFormatted,
                            signerName: watchedValues.signerName.trim() || null,
                            signerTitle: watchedValues.signerTitle.trim() || null,
                          }
                        ),
                        issueDateText: todayFormatted,
                        signerName: watchedValues.signerName.trim() || null,
                        signerTitle: watchedValues.signerTitle.trim() || null,
                      }}
                    />
                  </CardContent>
                </Card>
              </div>
            </div>

            <Card>
              <CardHeader className="border-b border-border pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">
                      Eligible Completed Students
                    </CardTitle>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Students who have successfully completed their internship at your company can be issued a recommendation letter.
                    </p>
                  </div>
                  <Badge variant="secondary">
                    {eligibleStudents.length} Eligible
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="pt-5">
                {eligibleStudents.length === 0 ? (
                  <EmptyState
                    title="No completed internships yet"
                    description="Students become eligible for recommendation letters once their internship placement status reaches Completed."
                  />
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-border">
                    <table className="w-full min-w-[780px] text-left text-sm">
                      <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                        <tr>
                          <th className="px-4 py-3 font-medium">Student</th>
                          <th className="px-4 py-3 font-medium">
                            Technical Area
                          </th>
                          <th className="px-4 py-3 font-medium">Period</th>
                          <th className="px-4 py-3 font-medium">Supervisor</th>
                          <th className="px-4 py-3 font-medium">Status</th>
                          <th className="px-4 py-3 font-medium">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {eligibleStudents.map((student) => (
                          <tr key={student.placementId}>
                            <td className="px-4 py-3">
                              <p className="font-medium text-foreground">
                                {student.studentName}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {student.studentIdentifier ?? 'ID pending'}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {student.assignedTechnicalArea}
                            </td>
                            <td className="px-4 py-3 text-xs text-muted-foreground">
                              {formatDate(student.startDate)} –{' '}
                              {formatDate(student.endDate)}
                            </td>
                            <td className="px-4 py-3 text-foreground">
                              {student.supervisorName ?? '—'}
                            </td>
                            <td className="px-4 py-3">
                              {student.issuedLetter ? (
                                <Badge variant="success">Issued</Badge>
                              ) : (
                                <Badge variant="warning">Pending Issue</Badge>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <Link
                                href={`/company-rep/students/${encodeURIComponent(
                                  student.placementId
                                )}/recommendation`}
                                className={buttonVariants({
                                  size: 'sm',
                                  variant: student.issuedLetter
                                    ? 'outline'
                                    : 'primary',
                                })}
                              >
                                {student.issuedLetter
                                  ? 'View / Re-issue'
                                  : 'Prepare Letter'}
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </RoleGuard>
  );
}
