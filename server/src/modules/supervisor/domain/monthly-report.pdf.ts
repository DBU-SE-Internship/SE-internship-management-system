import { DBU_EVALUATION_CRITERIA } from './dbu-evaluation.policy';
import {
  buildMultiPagePdf,
  drawDbuBannerAndInfoHeader,
  drawRect,
  drawText,
  truncateText,
} from './pdf-primitives';
import type {
  MonthlyAttendanceSnapshotDTO,
  MonthlyDigitalSignatureDTO,
  MonthlyEvaluationRecordDTO,
} from '../types/evaluations.types';

interface BuildCombinedMonthlyReportPdfInput {
  studentName: string;
  studentIdentifier: string;
  studentDepartment: string;
  academicYear: string;
  batch?: string | null;
  companyName: string;
  companySector?: string | null;
  companyAddress?: string | null;
  supervisorName: string;
  supervisorIdentifier?: string | null;
  supervisorEmail?: string | null;
  supervisorPhoneNumber?: string | null;
  monthNumber: 1 | 2 | 3 | 4;
  evaluation: MonthlyEvaluationRecordDTO;
  attendanceSheet: MonthlyAttendanceSnapshotDTO;
  digitalSignature: MonthlyDigitalSignatureDTO | null;
}

const ATTENDANCE_STATUS_WORD: Record<string, string> = {
  PRESENT: 'Present',
  ABSENT: 'Absent',
  LATE: 'Late',
  EXCUSED: 'Excused',
};

export function buildCombinedMonthlyReportPdf(
  input: BuildCombinedMonthlyReportPdfInput
): { fileName: string; buffer: Buffer } {
  const ops: string[] = [];
  const left = 38;
  const pageWidth = 519;

  const reportRef = `DBU/SEIMS/${input.academicYear}/M${input.monthNumber}`;
  drawDbuBannerAndInfoHeader(ops, {
    left,
    pageWidth,
    title: `MONTHLY PERFORMANCE & ATTENDANCE REPORT - MONTH ${input.monthNumber}`,
    subtitle:
      'Debre Berhan University | College of Computing | Dept. of Software Engineering',
    reportId: reportRef,
    statusText:
      input.evaluation.status === 'SUBMITTED'
        ? 'SUBMITTED TO HEAD'
        : input.evaluation.status,
    studentName: input.studentName,
    studentIdentifier: input.studentIdentifier,
    studentDepartment: input.studentDepartment,
    academicYear: input.academicYear,
    batch: input.batch,
    companyName: input.companyName,
    companySector: input.companySector,
    companyAddress: input.companyAddress,
    periodStartDate: input.attendanceSheet.periodStartDate,
    periodEndDate: input.attendanceSheet.periodEndDate,
    supervisorName: input.digitalSignature?.signedByName ?? input.supervisorName,
    supervisorIdentifier:
      input.supervisorIdentifier ?? input.digitalSignature?.signedByIdentifier,
    supervisorEmail: input.supervisorEmail,
    supervisorPhoneNumber: input.supervisorPhoneNumber,
  });

  // 1. Monthly Attendance Sheet
  drawText(ops, left, 678, '1. Monthly Attendance Sheet', {
    font: 'F2',
    size: 10,
    color: '0.00 0.35 0.56',
  });

  const weekColW = 124;
  const dayColW = 79;
  const tableTop = 671;
  const headerH = 17;
  const rowH = 24;

  // Table header
  drawRect(ops, left, tableTop - headerH, pageWidth, headerH, {
    fill: '0.93 0.95 0.98',
    stroke: '0.78 0.82 0.88',
    lineWidth: 0.6,
  });
  const dayHeaders = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  drawText(ops, left + 6, tableTop - 12, 'Week', { font: 'F2', size: 8.5 });
  for (let d = 0; d < 5; d++) {
    const colX = left + weekColW + d * dayColW;
    drawRect(ops, colX, tableTop - headerH, dayColW, headerH, {
      stroke: '0.78 0.82 0.88',
      lineWidth: 0.6,
    });
    drawText(ops, colX + 14, tableTop - 12, dayHeaders[d], {
      font: 'F2',
      size: 8.5,
    });
  }

  // Table rows (up to 4 weeks)
  const weeks = input.attendanceSheet.weeks.slice(0, 4);
  for (let r = 0; r < 4; r++) {
    const rowTop = tableTop - headerH - r * rowH;
    const rowBottom = rowTop - rowH;
    const week = weeks[r];

    drawRect(ops, left, rowBottom, weekColW, rowH, {
      fill: '0.98 0.99 1.00',
      stroke: '0.82 0.85 0.90',
      lineWidth: 0.5,
    });

    if (week) {
      drawText(ops, left + 6, rowTop - 11, week.weekLabel, {
        font: 'F2',
        size: 8.5,
      });
      drawText(ops, left + 6, rowTop - 22, week.dateRangeLabel, {
        font: 'F1',
        size: 7.5,
        color: '0.40 0.45 0.52',
      });
    } else {
      drawText(ops, left + 6, rowTop - 15, `Week ${r + 1}`, {
        font: 'F2',
        size: 8.5,
      });
    }

    const cells = week
      ? [week.monday, week.tuesday, week.wednesday, week.thursday, week.friday]
      : [];

    for (let c = 0; c < 5; c++) {
      const colX = left + weekColW + c * dayColW;
      drawRect(ops, colX, rowBottom, dayColW, rowH, {
        stroke: '0.82 0.85 0.90',
        lineWidth: 0.5,
      });
      const cell = cells[c];
      if (!cell || !cell.date || cell.dayOfMonth === null) {
        drawText(ops, colX + 34, rowTop - 16, '-', {
          font: 'F1',
          size: 8.5,
          color: '0.50 0.55 0.60',
        });
      } else {
        const dayText = cell.displayDate ?? String(cell.dayOfMonth);
        const statusWord = cell.status
          ? (ATTENDANCE_STATUS_WORD[cell.status] ?? cell.status)
          : '-';
        const statusColor =
          cell.status === 'ABSENT'
            ? '0.75 0.15 0.15'
            : cell.status === 'PRESENT'
              ? '0.08 0.48 0.25'
              : cell.status === 'LATE'
                ? '0.68 0.42 0.00'
                : '0.32 0.37 0.44';
        drawText(ops, colX + 18, rowTop - 10.5, dayText, {
          font: 'F1',
          size: 7.5,
          color: '0.42 0.47 0.54',
        });
        drawText(ops, colX + 18, rowTop - 21.5, statusWord, {
          font: statusWord === '-' ? 'F1' : 'F2',
          size: 8.5,
          color: statusColor,
        });
      }
    }
  }

  // Attendance Summary bar
  const attSummaryY = tableTop - headerH - 4 * rowH - 22;
  const formatDays = (count: number) => `${count} ${count === 1 ? 'day' : 'days'}`;
  drawRect(ops, left, attSummaryY, pageWidth, 18, {
    fill: '0.96 0.97 0.99',
    stroke: '0.82 0.85 0.90',
    lineWidth: 0.5,
  });
  drawText(
    ops,
    left + 8,
    attSummaryY + 6,
    `Total Present: ${formatDays(input.attendanceSheet.totalPresentInMonth)}  |  Total Absent (Month): ${formatDays(input.attendanceSheet.totalAbsentInMonth)}  |  Late: ${input.attendanceSheet.totalLateInMonth}  |  Excused: ${input.attendanceSheet.totalExcusedInMonth}  |  Cumulative Absences: ${input.attendanceSheet.cumulativeAbsentDays}`,
    { font: 'F2', size: 7.8 }
  );

  // 2. Monthly Performance Evaluation
  let cursorY = attSummaryY - 22;
  drawText(ops, left, cursorY, '2. Monthly Performance Evaluation', {
    font: 'F2',
    size: 10.5,
    color: '0.00 0.35 0.56',
  });
  cursorY -= 8;

  const sections: Array<{
    key: 'GENERAL_PERFORMANCE' | 'PERSONAL_SKILLS' | 'PROFESSIONAL_SKILLS';
    title: string;
    max: number;
    subtotal: number;
  }> = [
    {
      key: 'GENERAL_PERFORMANCE',
      title: 'General Performance (25%)',
      max: 25,
      subtotal: input.evaluation.generalSubtotal,
    },
    {
      key: 'PERSONAL_SKILLS',
      title: 'Personal Skills (25%)',
      max: 25,
      subtotal: input.evaluation.personalSubtotal,
    },
    {
      key: 'PROFESSIONAL_SKILLS',
      title: 'Professional Skills (50%)',
      max: 50,
      subtotal: input.evaluation.professionalSubtotal,
    },
  ];

  for (const sec of sections) {
    drawRect(ops, left, cursorY - 17, pageWidth, 17, {
      fill: '0.93 0.95 0.98',
      stroke: '0.78 0.82 0.88',
      lineWidth: 0.5,
    });
    drawText(ops, left + 8, cursorY - 12, sec.title, { font: 'F2', size: 8.5 });
    drawText(
      ops,
      left + pageWidth - 78,
      cursorY - 12,
      `${sec.subtotal.toFixed(2)} / ${sec.max}%`,
      { font: 'F2', size: 8.5, color: '0.00 0.35 0.56' }
    );
    cursorY -= 17;

    const rows = DBU_EVALUATION_CRITERIA.filter((c) => c.category === sec.key);
    for (const row of rows) {
      drawRect(ops, left, cursorY - 16, pageWidth, 16, {
        stroke: '0.86 0.89 0.93',
        lineWidth: 0.4,
      });
      drawText(ops, left + 10, cursorY - 11.5, truncateText(row.label, 72), {
        font: 'F1',
        size: 8,
      });
      const score = input.evaluation.scores[row.key];
      drawText(
        ops,
        left + pageWidth - 72,
        cursorY - 11.5,
        `${score} / ${row.maxWeight}%`,
        { font: 'F2', size: 8 }
      );
      cursorY -= 16;
    }
    cursorY -= 4;
  }

  // Total Score Row
  drawRect(ops, left, cursorY - 22, pageWidth, 22, {
    fill: '0.95 0.98 1.00',
    stroke: '0.00 0.48 0.72',
    lineWidth: 0.75,
  });
  drawText(
    ops,
    left + 10,
    cursorY - 14.5,
    `Result - Total Percentage (${truncateText(input.evaluation.monthLabel, 24)}):`,
    { font: 'F2', size: 9.5 }
  );
  drawText(
    ops,
    left + pageWidth - 78,
    cursorY - 14.5,
    `${input.evaluation.totalPercentage.toFixed(2)}%`,
    { font: 'F2', size: 10.5, color: '0.00 0.35 0.56' }
  );
  cursorY -= 30;

  if (input.evaluation.remark) {
    drawText(
      ops,
      left,
      cursorY,
      `Supervisor Note: ${truncateText(input.evaluation.remark, 88)}`,
      { font: 'F1', size: 8, color: '0.30 0.35 0.42' }
    );
  }

  const safeStudent = input.studentIdentifier.replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `DBU-Month-${input.monthNumber}-Combined-Report-${safeStudent}.pdf`;

  return {
    fileName,
    buffer: buildMultiPagePdf([ops.join('\n')]),
  };
}
