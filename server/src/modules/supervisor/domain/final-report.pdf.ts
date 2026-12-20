import {
  buildMultiPagePdf,
  drawDbuBannerAndInfoHeader,
  drawRect,
  drawText,
  truncateText,
  wrapPdfLines,
} from './pdf-primitives';
import type { FinalReportDetailDTO } from '../types/final-reports.types';

function formatEnumLabel(raw: string | null | undefined): string {
  if (!raw) return 'N/A';
  return raw
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

function formatScoreValue(value: number | null): string {
  if (value === null) return '-';
  return Number.isInteger(value)
    ? String(value)
    : value.toFixed(2).replace(/\.?0+$/, '');
}

export function buildTwoPageFinalReportPdf(detail: FinalReportDetailDTO): {
  fileName: string;
  buffer: Buffer;
} {
  const left = 38;
  const pageWidth = 519;
  const reportRef = detail.reportId
    ? `DBU/SEIMS/${detail.academicYear}/${detail.reportId.slice(-6).toUpperCase()}`
    : `DBU/SEIMS/${detail.academicYear}/FINAL`;

  // =========================================================================
  // PAGE 1: Header + Placement Info + 1. Attendance Summary + 2. Evaluation Summary
  // =========================================================================
  const p1: string[] = [];

  drawDbuBannerAndInfoHeader(p1, {
    left,
    pageWidth,
    title: 'FINAL INTERNSHIP EVALUATION & ATTENDANCE REPORT',
    subtitle:
      'Debre Berhan University | College of Computing | Dept. of Software Engineering',
    reportId: reportRef,
    statusText:
      detail.status === 'SUBMITTED' ? 'FINAL (LOCKED)' : detail.status,
    studentName: detail.studentName,
    studentIdentifier: detail.studentIdentifier,
    studentDepartment: detail.studentDepartment,
    academicYear: detail.academicYear,
    batch: detail.batch,
    companyName: detail.companyName,
    companySector: detail.companySector,
    companyAddress: detail.companyAddress,
    periodStartDate: detail.placementStartDate,
    periodEndDate: detail.placementEndDate,
    supervisorName: detail.supervisorName,
    supervisorIdentifier: detail.supervisorIdentifier,
    supervisorEmail: detail.supervisorEmail,
    supervisorPhoneNumber: detail.supervisorPhoneNumber,
  });

  // 1. 4-Month Workplace Attendance Summary
  drawText(p1, left, 678, '1. WORKPLACE ATTENDANCE SUMMARY', {
    font: 'F2',
    size: 9.8,
    color: '0.00 0.35 0.56',
  });

  const attColWidths = [95, 95, 118, 121, 90];
  const attHeaders = [
    'Month',
    'Working Days',
    'Absent w/ Permission',
    'Absent w/o Permission',
    'Total Absent',
  ];
  let cursorY = 671;
  const attHeaderH = 16;
  drawRect(p1, left, cursorY - attHeaderH, pageWidth, attHeaderH, {
    fill: '0.93 0.95 0.98',
    stroke: '0.78 0.82 0.88',
    lineWidth: 0.6,
  });

  let colX = left;
  for (let i = 0; i < attHeaders.length; i += 1) {
    drawRect(p1, colX, cursorY - attHeaderH, attColWidths[i], attHeaderH, {
      stroke: '0.78 0.82 0.88',
      lineWidth: 0.5,
    });
    drawText(p1, colX + 8, cursorY - 12, attHeaders[i], {
      font: 'F2',
      size: 7.8,
    });
    colX += attColWidths[i];
  }
  cursorY -= attHeaderH;

  const attRowH = 14.5;
  for (const row of detail.attendanceSummary.months) {
    drawRect(p1, left, cursorY - attRowH, pageWidth, attRowH, {
      stroke: '0.84 0.87 0.91',
      lineWidth: 0.4,
    });
    const vals = [
      row.monthLabel,
      String(row.workingDays),
      String(row.absentWithPermission),
      String(row.absentWithoutPermission),
      String(row.totalAbsent),
    ];
    colX = left;
    for (let i = 0; i < vals.length; i += 1) {
      drawRect(p1, colX, cursorY - attRowH, attColWidths[i], attRowH, {
        stroke: '0.86 0.89 0.93',
        lineWidth: 0.4,
      });
      drawText(p1, colX + 10, cursorY - 10.5, vals[i], {
        font: i === 0 ? 'F2' : 'F1',
        size: 8,
      });
      colX += attColWidths[i];
    }
    cursorY -= attRowH;
  }

  // Attendance Total Row
  drawRect(p1, left, cursorY - attRowH, pageWidth, attRowH, {
    fill: '0.96 0.97 0.99',
    stroke: '0.78 0.82 0.88',
    lineWidth: 0.5,
  });
  const totalAttVals = [
    'Total',
    String(detail.attendanceSummary.totalWorkingDays),
    String(detail.attendanceSummary.totalAbsentWithPermission),
    String(detail.attendanceSummary.totalAbsentWithoutPermission),
    String(detail.attendanceSummary.totalAbsent),
  ];
  colX = left;
  for (let i = 0; i < totalAttVals.length; i += 1) {
    drawRect(p1, colX, cursorY - attRowH, attColWidths[i], attRowH, {
      stroke: '0.78 0.82 0.88',
      lineWidth: 0.4,
    });
    drawText(p1, colX + 10, cursorY - 10.5, totalAttVals[i], {
      font: 'F2',
      size: 8,
    });
    colX += attColWidths[i];
  }
  cursorY -= attRowH + 6;

  // Attendance Policy Status Line
  const unexcused = detail.attendanceSummary.totalAbsentWithoutPermission;
  const attPolicyMsg =
    unexcused > 5
      ? `Unexcused Absences: ${unexcused} / 5 (Exceeded 5-Day Limit - Dept. Head Fail Review)`
      : unexcused === 5
        ? `Unexcused Absences: 5 / 5 (Final Warning Reached - Within Max Limit)`
        : `Unexcused Absences: ${unexcused} / 5 (Within DBU Attendance Policy)   |   Overall Rate: ${detail.metrics.attendanceRate.toFixed(1)}%`;
  drawText(p1, left + 2, cursorY - 8, attPolicyMsg, {
    font: 'F2',
    size: 7.8,
    color: unexcused > 5 ? '0.75 0.15 0.15' : '0.08 0.48 0.25',
  });
  cursorY -= 24;

  // 2. Overall Performance Summary (Average of 4 Months)
  drawText(
    p1,
    left,
    cursorY,
    '2. OVERALL PERFORMANCE SUMMARY (AVERAGE OF 4 MONTHS)',
    { font: 'F2', size: 9.8, color: '0.00 0.35 0.56' }
  );
  cursorY -= 8;

  const evalColWidths = [249, 44, 44, 44, 44, 44, 50];
  const evalHeaders = [
    'Category & Criteria',
    'Weight',
    'M1',
    'M2',
    'M3',
    'M4',
    'Average',
  ];

  drawRect(p1, left, cursorY - attHeaderH, pageWidth, attHeaderH, {
    fill: '0.93 0.95 0.98',
    stroke: '0.78 0.82 0.88',
    lineWidth: 0.6,
  });
  colX = left;
  for (let i = 0; i < evalHeaders.length; i += 1) {
    drawRect(p1, colX, cursorY - attHeaderH, evalColWidths[i], attHeaderH, {
      stroke: '0.78 0.82 0.88',
      lineWidth: 0.4,
    });
    drawText(p1, colX + (i === 0 ? 6 : 8), cursorY - 12, evalHeaders[i], {
      font: 'F2',
      size: 7.6,
    });
    colX += evalColWidths[i];
  }
  cursorY -= attHeaderH;

  const catRowH = 14.5;
  const critRowH = 13.5;
  for (const cat of detail.performanceSummary.categories) {
    drawRect(p1, left, cursorY - catRowH, pageWidth, catRowH, {
      fill: '0.95 0.97 1.00',
      stroke: '0.78 0.82 0.88',
      lineWidth: 0.45,
    });
    const catVals = [
      cat.title,
      String(cat.maxWeight),
      formatScoreValue(cat.monthSubtotals[0]),
      formatScoreValue(cat.monthSubtotals[1]),
      formatScoreValue(cat.monthSubtotals[2]),
      formatScoreValue(cat.monthSubtotals[3]),
      formatScoreValue(cat.averageScore),
    ];
    colX = left;
    for (let i = 0; i < catVals.length; i += 1) {
      drawText(
        p1,
        colX + (i === 0 ? 6 : 8),
        cursorY - 10.5,
        truncateText(catVals[i], i === 0 ? 48 : 10),
        {
          font: 'F2',
          size: 7.6,
          color: i === 6 ? '0.00 0.35 0.56' : '0.10 0.12 0.16',
        }
      );
      colX += evalColWidths[i];
    }
    cursorY -= catRowH;

    const catCriteria = detail.performanceSummary.criteria.filter(
      (c) => c.category === cat.category
    );
    for (let idx = 0; idx < catCriteria.length; idx += 1) {
      const crit = catCriteria[idx];
      drawRect(p1, left, cursorY - critRowH, pageWidth, critRowH, {
        stroke: '0.88 0.90 0.94',
        lineWidth: 0.35,
      });
      const rowVals = [
        `${idx + 1}. ${crit.label}`,
        String(crit.maxWeight),
        formatScoreValue(crit.monthScores[0]),
        formatScoreValue(crit.monthScores[1]),
        formatScoreValue(crit.monthScores[2]),
        formatScoreValue(crit.monthScores[3]),
        formatScoreValue(crit.averageScore),
      ];
      colX = left;
      for (let i = 0; i < rowVals.length; i += 1) {
        drawText(
          p1,
          colX + (i === 0 ? 10 : 8),
          cursorY - 9.8,
          truncateText(rowVals[i], i === 0 ? 50 : 10),
          { font: i === 6 ? 'F2' : 'F1', size: 7.3 }
        );
        colX += evalColWidths[i];
      }
      cursorY -= critRowH;
    }
  }

  // Total Row (Weights & Monthly Totals out of 100)
  drawRect(p1, left, cursorY - catRowH, pageWidth, catRowH, {
    fill: '0.93 0.96 0.99',
    stroke: '0.78 0.82 0.88',
    lineWidth: 0.5,
  });
  const totalEvalVals = [
    'Total Score',
    '100',
    formatScoreValue(detail.performanceSummary.monthTotals[0]),
    formatScoreValue(detail.performanceSummary.monthTotals[1]),
    formatScoreValue(detail.performanceSummary.monthTotals[2]),
    formatScoreValue(detail.performanceSummary.monthTotals[3]),
    formatScoreValue(detail.performanceSummary.totalWeightedScore),
  ];
  colX = left;
  for (let i = 0; i < totalEvalVals.length; i += 1) {
    drawText(
      p1,
      colX + (i === 0 ? 6 : 8),
      cursorY - 10.5,
      totalEvalVals[i],
      {
        font: 'F2',
        size: 7.6,
        color: i === 6 ? '0.00 0.35 0.56' : '0.10 0.12 0.16',
      }
    );
    colX += evalColWidths[i];
  }
  cursorY -= catRowH;

  // Evaluation Summary Total Bar
  cursorY -= 8;
  drawRect(p1, left, cursorY - 26, pageWidth, 26, {
    fill: '0.95 0.98 1.00',
    stroke: '0.00 0.48 0.72',
    lineWidth: 0.75,
  });
  drawText(
    p1,
    left + 12,
    cursorY - 16.5,
    `Total Score: ${detail.performanceSummary.totalWeightedScore.toFixed(2)} / 100   |   Final Result: ${detail.performanceSummary.overallPercentage.toFixed(2)}%   |   Rating: ${detail.performanceSummary.gradeLabel}`,
    { font: 'F2', size: 8.6, color: '0.00 0.35 0.56' }
  );

  // Page 1 Footer
  drawText(
    p1,
    left,
    30,
    'Debre Berhan University SEIMS - Official Workplace Supervisor Final Report',
    { font: 'F1', size: 7.5, color: '0.45 0.50 0.56' }
  );
  drawText(p1, left + pageWidth - 52, 30, 'Page 1 of 2', {
    font: 'F2',
    size: 7.8,
    color: '0.35 0.40 0.48',
  });

  // =========================================================================
  // PAGE 2: DBU Q1-Q7 Overall Comments & Recommendations (Stacked) + Authorization
  // =========================================================================
  const p2: string[] = [];

  drawRect(p2, left, 770, pageWidth, 40, {
    fill: '0.96 0.98 1.00',
    stroke: '0.82 0.87 0.93',
    lineWidth: 0.75,
  });
  drawRect(p2, left, 807, pageWidth, 3, { fill: '0.00 0.48 0.72' });
  drawText(
    p2,
    left + 12,
    792,
    'FINAL INTERNSHIP REPORT - OVERALL COMMENTS & RECOMMENDATIONS',
    { font: 'F2', size: 10.5, color: '0.00 0.35 0.56' }
  );
  drawText(
    p2,
    left + 12,
    778,
    `Student: ${truncateText(detail.studentName, 30)} (${detail.studentIdentifier})   |   Company: ${truncateText(detail.companyName, 26)}   |   Report ID: ${truncateText(reportRef, 18)}`,
    { font: 'F1', size: 8 }
  );

  let p2Y = 752;
  drawText(
    p2,
    left,
    p2Y,
    '3. OVERALL COMMENTS & RECOMMENDATIONS ',
    { font: 'F2', size: 9.8, color: '0.00 0.35 0.56' }
  );
  p2Y -= 8;

  const dbu = detail.dbuAssessment;
  const qBlocks: Array<{
    qLabel: string;
    title: string;
    answer: string;
    maxLines: number;
  }> = [
    {
      qLabel: 'Q1',
      title: "Ways the intern's performance benefited your organization",
      answer: dbu.organizationBenefit || '-',
      maxLines: 3,
    },
    {
      qLabel: 'Q2a',
      title: "Intern's key strengths",
      answer: detail.strengths || '-',
      maxLines: 2,
    },
    {
      qLabel: 'Q2b',
      title: 'Areas the intern needs to improve',
      answer: detail.areasForImprovement || 'None noted',
      maxLines: 2,
    },
    {
      qLabel: 'Q3',
      title: `Functional Area (${dbu.functionalArea || 'N/A'}) - Role Fit & Strengths`,
      answer: dbu.functionalAreaStrengths || '-',
      maxLines: 2,
    },
    {
      qLabel: 'Q4',
      title: 'Overall experience rating with this intern',
      answer: formatEnumLabel(dbu.overallExperienceRating),
      maxLines: 1,
    },
    {
      qLabel: 'Q5',
      title: 'Observed development in skills, knowledge & professional performance',
      answer: dbu.observedDevelopment || '-',
      maxLines: 3,
    },
    {
      qLabel: 'Q6',
      title: `Completed project(s) [Project Rating: ${formatEnumLabel(dbu.projectRating)}]`,
      answer: dbu.completedProjectsSummary || '-',
      maxLines: 3,
    },
    {
      qLabel: 'Q7',
      title: `Would you employ this student again? [${formatEnumLabel(dbu.wouldEmployAgain)}]`,
      answer: dbu.employAgainReason
        ? dbu.employAgainReason
        : formatEnumLabel(dbu.wouldEmployAgain),
      maxLines: 2,
    },
    {
      qLabel: 'Final',
      title: 'Final Recommendation Statement',
      answer: detail.recommendation || '-',
      maxLines: 3,
    },
  ];

  const minBottomY = 48;
  for (const block of qBlocks) {
    const lines = wrapPdfLines(block.answer, 92, block.maxLines);
    const boxH = 16 + lines.length * 10 + 5;
    if (p2Y - boxH < minBottomY) {
      break;
    }

    drawRect(p2, left, p2Y - boxH, pageWidth, boxH, {
      fill: block.qLabel === 'Final' ? '0.95 0.98 1.00' : '0.99 0.99 1.00',
      stroke: block.qLabel === 'Final' ? '0.00 0.48 0.72' : '0.84 0.87 0.91',
      lineWidth: block.qLabel === 'Final' ? 0.65 : 0.45,
    });
    drawText(p2, left + 8, p2Y - 11.5, `[${block.qLabel}] ${block.title}`, {
      font: 'F2',
      size: 8,
      color: '0.00 0.35 0.56',
    });

    let textY = p2Y - 22.5;
    for (const line of lines) {
      drawText(p2, left + 10, textY, line, { font: 'F1', size: 7.8 });
      textY -= 10;
    }

    p2Y -= boxH + 4;
  }

  // Page 2 Footer
  drawText(
    p2,
    left,
    30,
    'System generated 2-Page Official DBU Final Internship Report',
    { font: 'F1', size: 7.5, color: '0.45 0.50 0.56' }
  );
  drawText(p2, left + pageWidth - 52, 30, 'Page 2 of 2', {
    font: 'F2',
    size: 7.8,
    color: '0.35 0.40 0.48',
  });

  const safeStudent = detail.studentIdentifier.replace(/[^a-zA-Z0-9_-]/g, '_');
  return {
    fileName: `DBU-Final-Internship-Report-${safeStudent}.pdf`,
    buffer: buildMultiPagePdf([p1.join('\n'), p2.join('\n')]),
  };
}
