'use client';

import { useEffect, useState } from 'react';
import { Alert } from '@/components/feedback/alert';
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
import { formatDate } from '@/lib/utils';
import {
  downloadSupervisorMonthlyReportPdf,
  getSupervisorErrorMessage,
} from '../api/supervisor.api';
import type {
  AttendanceStatus,
  MonthlyAttendanceSnapshot,
  MonthlyEvaluationRecord,
  SupervisorEvaluationDetail,
} from '../types/supervisor.types';
import {
  GENERAL_CRITERIA,
  PERSONAL_CRITERIA,
  PROFESSIONAL_CRITERIA,
  type RubricRowConfig,
} from './dbu-rubric.constants';

const ATTENDANCE_WORD_BADGES: Record<
  AttendanceStatus,
  { label: string; variant: BadgeVariant }
> = {
  PRESENT: { label: 'Present', variant: 'success' },
  ABSENT: { label: 'Absent', variant: 'destructive' },
  LATE: { label: 'Late', variant: 'warning' },
  EXCUSED: { label: 'Excused', variant: 'secondary' },
};

function CategorySummaryBox({
  title,
  maxPercent,
  subtotal,
  rows,
  month,
  accentClass,
}: Readonly<{
  title: string;
  maxPercent: number;
  subtotal: number;
  rows: ReadonlyArray<RubricRowConfig>;
  month: MonthlyEvaluationRecord;
  accentClass: string;
}>) {
  return (
    <div
      className={`rounded-xl border border-border border-t-4 bg-background p-4 ${accentClass}`}
    >
      <div className="mb-3 flex items-baseline justify-between gap-2 border-b border-border pb-2">
        <h4 className="text-sm font-semibold text-foreground">
          {title} ({maxPercent}%)
        </h4>
        <span className="shrink-0 whitespace-nowrap text-sm font-bold tabular-nums text-primary">
          {subtotal.toFixed(2).replace(/\.00$/, '')} / {maxPercent}%
        </span>
      </div>
      <ul className="space-y-2 text-xs">
        {rows.map((row) => (
          <li
            key={row.key}
            className="flex items-center justify-between gap-2 text-muted-foreground"
          >
            <span className="truncate" title={row.label}>
              {row.label}
            </span>
            <span className="shrink-0 font-semibold tabular-nums text-foreground">
              {month.scores[row.key]}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface CombinedMonthlyReportModalProps {
  open: boolean;
  detail: SupervisorEvaluationDetail;
  month: MonthlyEvaluationRecord;
  attendanceSheet?: MonthlyAttendanceSnapshot;
  onClose: () => void;
}

export function CombinedMonthlyReportModal({
  open,
  detail,
  month,
  attendanceSheet,
  onClose,
}: Readonly<CombinedMonthlyReportModalProps>) {
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const sheet = month.attendanceSnapshot ?? attendanceSheet;
  const periodRange =
    sheet && sheet.weeks.length > 0
      ? `${sheet.periodStartDate} to ${sheet.periodEndDate}`
      : `Month ${month.monthNumber}`;

  const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    setDownloadError(null);
    try {
      const { blob, fileName } = await downloadSupervisorMonthlyReportPdf(
        detail.student.id,
        month.monthNumber
      );
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      setDownloadError(
        getSupervisorErrorMessage(
          err,
          'Could not download combined monthly PDF.'
        )
      );
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="combined-monthly-report-title"
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-4 sm:p-6 print:static print:inset-auto print:block print:overflow-visible print:bg-transparent print:p-0"
    >
      <Card className="w-full max-w-5xl overflow-hidden border-t-4 border-t-primary bg-card shadow-2xl print:max-w-none print:border-0 print:bg-white print:shadow-none">
        {/* Document Header */}
        <CardHeader className="space-y-2 border-b border-border pb-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle
                id="combined-monthly-report-title"
                className="text-xl font-bold text-foreground"
              >
                Monthly Internship Performance &amp; Attendance Report &ndash;
                Month {month.monthNumber}
              </CardTitle>
              <CardDescription className="mt-1">
                {month.monthLabel} &bull; Official Debre Berhan University
                Monthly Internship Record
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Badge
                variant={month.status === 'SUBMITTED' ? 'success' : 'warning'}
              >
                {month.status === 'SUBMITTED' ? 'SUBMITTED' : 'DRAFT PREVIEW'}
              </Badge>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="print:hidden"
                onClick={onClose}
              >
                Close
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-border pt-3 text-xs text-muted-foreground">
            <span>
              Student:{' '}
              <strong className="text-foreground">
                {detail.student.name} ({detail.student.identifier})
              </strong>
            </span>
            <span>
              Company:{' '}
              <strong className="text-foreground">{detail.companyName}</strong>
            </span>
            <span>
              Supervisor:{' '}
              <strong className="text-foreground">
                {detail.supervisorName}
              </strong>
            </span>
            <span>
              Period:{' '}
              <strong className="text-foreground">
                Month {month.monthNumber} (Week 1 &ndash; Week 4 &bull;{' '}
                {periodRange})
              </strong>
            </span>
          </div>
        </CardHeader>

        {/* Unified Body: Attendance + Performance */}
        <CardContent className="space-y-6 pt-6">
          {/* 1. Monthly Attendance Sheet */}
          <section className="space-y-3">
            <h3 className="text-base font-bold text-foreground">
              1. Monthly Attendance Sheet
            </h3>
            {!sheet || sheet.weeks.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No Mon&ndash;Fri attendance slots fall inside this placement
                period.
              </p>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] border-collapse text-sm">
                    <thead>
                      <tr className="bg-muted/50 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        <th className="border border-border px-3 py-2 text-left">
                          Week
                        </th>
                        <th className="border border-border px-3 py-2 text-center">
                          Monday
                        </th>
                        <th className="border border-border px-3 py-2 text-center">
                          Tuesday
                        </th>
                        <th className="border border-border px-3 py-2 text-center">
                          Wednesday
                        </th>
                        <th className="border border-border px-3 py-2 text-center">
                          Thursday
                        </th>
                        <th className="border border-border px-3 py-2 text-center">
                          Friday
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {sheet.weeks.map((week) => {
                        const days = [
                          week.monday,
                          week.tuesday,
                          week.wednesday,
                          week.thursday,
                          week.friday,
                        ];
                        return (
                          <tr key={week.weekNumber}>
                            <td className="border border-border bg-muted/20 px-3 py-2">
                              <div className="font-semibold text-foreground">
                                {week.weekLabel}
                              </div>
                              <div className="text-[11px] text-muted-foreground">
                                {week.dateRangeLabel}
                              </div>
                            </td>
                            {days.map((cell, idx) => {
                              if (!cell.date || cell.dayOfMonth === null) {
                                return (
                                  <td
                                    key={`w-${week.weekNumber}-d-${idx}`}
                                    className="border border-border bg-muted/10 px-2 py-2 text-center text-xs text-muted-foreground"
                                  >
                                    &mdash;
                                  </td>
                                );
                              }
                              const wordBadge = cell.status
                                ? ATTENDANCE_WORD_BADGES[cell.status]
                                : null;
                              return (
                                <td
                                  key={cell.date}
                                  className="border border-border px-2 py-2 text-center"
                                >
                                  <div className="flex flex-col items-center gap-1">
                                    <span className="text-[11px] font-medium tabular-nums text-muted-foreground">
                                      {cell.displayDate ?? cell.dayOfMonth}
                                    </span>
                                    {wordBadge ? (
                                      <Badge variant={wordBadge.variant}>
                                        {wordBadge.label}
                                      </Badge>
                                    ) : (
                                      <span className="text-xs text-muted-foreground/70">
                                        -
                                      </span>
                                    )}
                                  </div>
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-4 py-2.5 text-xs sm:text-sm">
                  <div className="flex flex-wrap items-center gap-4">
                    <span>
                      Total Present:{' '}
                      <strong className="tabular-nums text-foreground">
                        {sheet.totalPresentInMonth}{' '}
                        {sheet.totalPresentInMonth === 1 ? 'day' : 'days'}
                      </strong>
                    </span>
                    <span>
                      Total Absent (Month):{' '}
                      <strong className="tabular-nums text-foreground">
                        {sheet.totalAbsentInMonth}{' '}
                        {sheet.totalAbsentInMonth === 1 ? 'day' : 'days'}
                      </strong>
                    </span>
                    <span>
                      Late:{' '}
                      <strong className="tabular-nums text-foreground">
                        {sheet.totalLateInMonth}{' '}
                        {sheet.totalLateInMonth === 1 ? 'day' : 'days'}
                      </strong>
                    </span>
                    <span>
                      Excused:{' '}
                      <strong className="tabular-nums text-foreground">
                        {sheet.totalExcusedInMonth}{' '}
                        {sheet.totalExcusedInMonth === 1 ? 'day' : 'days'}
                      </strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-muted-foreground">
                      Cumulative Absences:
                    </span>
                    <strong className="tabular-nums text-foreground">
                      {sheet.cumulativeAbsentDays}
                    </strong>
                  </div>
                </div>
              </>
            )}
          </section>

          {/* 2. Monthly Performance Evaluation */}
          <section className="space-y-4 border-t border-border pt-6">
            <h3 className="text-base font-bold text-foreground">
              2. Monthly Performance Evaluation
            </h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <CategorySummaryBox
                title="General Performance"
                maxPercent={25}
                subtotal={month.generalSubtotal}
                rows={GENERAL_CRITERIA}
                month={month}
                accentClass="border-t-secondary"
              />
              <CategorySummaryBox
                title="Personal Skills"
                maxPercent={25}
                subtotal={month.personalSubtotal}
                rows={PERSONAL_CRITERIA}
                month={month}
                accentClass="border-t-primary"
              />
              <CategorySummaryBox
                title="Professional Skills"
                maxPercent={50}
                subtotal={month.professionalSubtotal}
                rows={PROFESSIONAL_CRITERIA}
                month={month}
                accentClass="border-t-secondary"
              />
            </div>

            {month.remark && (
              <div className="rounded-lg border border-border bg-muted/20 px-4 py-2.5 text-xs text-muted-foreground">
                <strong className="text-foreground">Supervisor Note:</strong>{' '}
                {month.remark}
              </div>
            )}
          </section>
        </CardContent>

        <CardFooter className="flex flex-col items-stretch gap-3 border-t border-border pt-4">
          {downloadError && (
            <Alert variant="error" className="print:hidden">
              {downloadError}
            </Alert>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-base font-bold tabular-nums text-foreground">
                Total Score:{' '}
                <span className="text-primary">
                  {month.totalPercentage.toFixed(2).replace(/\.00$/, '')}%
                </span>
              </span>
              <Badge variant="outline">
                {detail.student.department} &bull; {month.monthLabel}
              </Badge>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs text-muted-foreground">
                {month.digitalSignature ? (
                  <>
                    Signed by{' '}
                    <strong className="text-foreground">
                      {month.digitalSignature.signedByName}
                    </strong>{' '}
                    ({month.digitalSignature.signedByIdentifier}) &bull;{' '}
                    <strong className="text-foreground">
                      {formatDate(month.digitalSignature.signedAt)}
                    </strong>
                  </>
                ) : (
                  <>
                    Supervisor Sign-off &amp; Timestamp:{' '}
                    <strong className="text-foreground">
                      {month.submittedAt
                        ? formatDate(month.submittedAt)
                        : 'Not submitted yet'}
                    </strong>
                  </>
                )}
              </span>
              {month.status === 'SUBMITTED' && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="print:hidden"
                  isLoading={isDownloadingPdf}
                  onClick={() => void handleDownloadPdf()}
                >
                  Download PDF
                </Button>
              )}
              <Button
                type="button"
                variant="primary"
                size="sm"
                className="print:hidden"
                onClick={() => window.print()}
              >
                Print Combined DBU Form
              </Button>
            </div>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
