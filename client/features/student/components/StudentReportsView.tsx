'use client';

import React, { useState } from 'react';
import { RoleGuard } from '@/components/auth/role-guard';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useStudentReports } from '../hooks/useStudentReports';
import type { StudentReportItem } from '../types/student.types';
import { FeedbackOverviewPanel } from './FeedbackOverviewPanel';
import { ReportHistoryPanel } from './ReportHistoryPanel';
import { ReportResubmitModal } from './ReportResubmitModal';
import { ReportSubmissionForm } from './ReportSubmissionForm';

type ReportsTab = 'submit' | 'history' | 'feedback';

export function StudentReportsView() {
  const {
    context,
    reports,
    feedbackSummary,
    isLoading,
    isSubmitting,
    errorMessage,
    uploadReportFile,
    submitReport,
    updateReport,
    resubmitReport,
    exportWeeklyTemplatePdf,
    refresh,
  } = useStudentReports();

  const [activeTab, setActiveTab] = useState<ReportsTab>('submit');
  const [editingReport, setEditingReport] = useState<StudentReportItem | null>(
    null
  );
  const [revisingReport, setRevisingReport] =
    useState<StudentReportItem | null>(null);

  return (
    <RoleGuard
      allowedRoles={['STUDENT']}
      fallback={
        <Card>
          <CardContent className="p-6 text-sm text-destructive">
            Only authenticated students can access internship reports and
            feedback.
          </CardContent>
        </Card>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Internship Reports &amp; Feedback
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {context?.companyName && (
              <Badge variant="primary">Hosting: {context.companyName}</Badge>
            )}
            <Button type="button" variant="outline" size="sm" onClick={refresh}>
              Refresh
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
          <Button
            type="button"
            variant={activeTab === 'submit' ? 'primary' : 'outline'}
            onClick={() => setActiveTab('submit')}
          >
            Submit Report
          </Button>
          <Button
            type="button"
            variant={activeTab === 'history' ? 'primary' : 'outline'}
            onClick={() => setActiveTab('history')}
          >
            My Reports &amp; Revisions
            <span className="ml-2 rounded-full bg-background/20 px-2 py-0.5 text-xs">
              {reports.length}
            </span>
          </Button>
          <Button
            type="button"
            variant={activeTab === 'feedback' ? 'primary' : 'outline'}
            onClick={() => setActiveTab('feedback')}
          >
            Mentor &amp; Supervisor Feedback
            <span className="ml-2 rounded-full bg-background/20 px-2 py-0.5 text-xs">
              {feedbackSummary?.items.length ?? 0}
            </span>
          </Button>
        </div>

        {isLoading && (
          <PageLoader message="Loading your internship reports and feedback..." />
        )}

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

        {!isLoading && !errorMessage && activeTab === 'submit' && (
          <ReportSubmissionForm
            context={context}
            isSubmitting={isSubmitting}
            onUploadFile={uploadReportFile}
            onExportWeeklyPdf={exportWeeklyTemplatePdf}
            onSubmitReport={async (payload) => {
              await submitReport(payload);
              setActiveTab('history');
            }}
          />
        )}

        {!isLoading && !errorMessage && activeTab === 'history' && (
          <ReportHistoryPanel
            reports={reports}
            onSelectForEdit={setEditingReport}
            onSelectForRevision={setRevisingReport}
            onSwitchToSubmit={() => setActiveTab('submit')}
          />
        )}

        {!isLoading && !errorMessage && activeTab === 'feedback' && (
          <FeedbackOverviewPanel summary={feedbackSummary} />
        )}

        {editingReport && (
          <ReportResubmitModal
            mode="edit"
            report={editingReport}
            isSubmitting={isSubmitting}
            onClose={() => setEditingReport(null)}
            onUploadFile={uploadReportFile}
            onUpdate={async (reportId, payload) => {
              await updateReport(reportId, payload);
            }}
          />
        )}

        {revisingReport && (
          <ReportResubmitModal
            mode="resubmit"
            report={revisingReport}
            isSubmitting={isSubmitting}
            onClose={() => setRevisingReport(null)}
            onUploadFile={uploadReportFile}
            onResubmit={async (reportId, payload) => {
              await resubmitReport(reportId, payload);
            }}
          />
        )}
      </div>
    </RoleGuard>
  );
}
