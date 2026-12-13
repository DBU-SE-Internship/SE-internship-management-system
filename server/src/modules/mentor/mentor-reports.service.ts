import { prisma } from '../../config/prisma';
import { AppError } from '../../shared/utils/AppError';
import type {
  MentorReportDTO,
  ReportReviewStatus,
  StudentProgressReportDTO,
} from './mentor.types';
import type {
  AddReportCommentDTO,
  FinalReportActionDTO,
  ReportsListQueryDTO,
  ReviewReportDTO,
} from './mentor.validation';

function buildActivitiesSummary(row: {
  mondayActivity: string | null;
  tuesdayActivity: string | null;
  wednesdayActivity: string | null;
  thursdayActivity: string | null;
  fridayActivity: string | null;
  saturdayActivity: string | null;
  sundayActivity: string | null;
}): string {
  const days: Array<[string, string | null]> = [
    ['Monday', row.mondayActivity],
    ['Tuesday', row.tuesdayActivity],
    ['Wednesday', row.wednesdayActivity],
    ['Thursday', row.thursdayActivity],
    ['Friday', row.fridayActivity],
    ['Saturday', row.saturdayActivity],
    ['Sunday', row.sundayActivity],
  ];
  const lines = days
    .filter(([, val]) => val && val.trim().length > 0)
    .map(([day, val]) => `${day}: ${val!.trim()}`);
  return lines.length > 0
    ? lines.join('\n')
    : 'See attached report document for activity details.';
}

function mapReportStatus(row: {
  status: 'SUBMITTED' | 'REVISION_REQUESTED' | 'APPROVED';
  departmentComments: string | null;
}): ReportReviewStatus {
  if (
    row.status === 'APPROVED' &&
    row.departmentComments?.startsWith('SUBMITTED_TO_DEPARTMENT:')
  ) {
    return 'SUBMITTED_TO_DEPARTMENT';
  }
  return row.status;
}

function mapPrismaReportToDTO(row: {
  id: string;
  placementId: string;
  studentId: string;
  reportType: 'WEEKLY' | 'FINAL';
  weekNumber: number | null;
  title: string;
  summary: string;
  fileUrl: string;
  fileName: string | null;
  weekStartDate: Date | null;
  weekEndDate: Date | null;
  mondayActivity: string | null;
  tuesdayActivity: string | null;
  wednesdayActivity: string | null;
  thursdayActivity: string | null;
  fridayActivity: string | null;
  saturdayActivity: string | null;
  sundayActivity: string | null;
  acceptedByMentorName: string | null;
  acceptedByMentorAt: Date | null;
  mentorSignature: string | null;
  departmentComments: string | null;
  status: 'SUBMITTED' | 'REVISION_REQUESTED' | 'APPROVED';
  submittedAt: Date;
  updatedAt: Date;
  student: { id: string; name: string; identifier: string };
  placement: {
    id: string;
    company: { name: string };
    mentorEvaluation?: {
      id: string;
      placementId: string;
      studentId: string;
      awardedScore: number;
      maxScore: number;
      comment: string | null;
      status: 'DRAFT' | 'SUBMITTED';
      submittedAt: Date | null;
    } | null;
  };
  comments: Array<{
    id: string;
    authorId: string;
    comment: string;
    createdAt: Date;
    author: { id: string; name: string; role: string };
  }>;
}): MentorReportDTO {
  const mappedStatus = mapReportStatus(row);
  const submittedToDeptAt =
    mappedStatus === 'SUBMITTED_TO_DEPARTMENT' && row.departmentComments
      ? row.departmentComments.replace('SUBMITTED_TO_DEPARTMENT:', '').trim() ||
        row.updatedAt.toISOString()
      : null;

  return {
    id: row.id,
    placementId: row.placementId,
    studentId: row.studentId,
    studentName: row.student.name,
    studentIdentifier: row.student.identifier,
    companyName: row.placement.company.name,
    category: row.reportType,
    weekNumber: row.weekNumber,
    dateFrom: row.weekStartDate ? row.weekStartDate.toISOString().slice(0, 10) : null,
    dateTo: row.weekEndDate ? row.weekEndDate.toISOString().slice(0, 10) : null,
    title: row.title,
    abstract: row.summary,
    activitiesSummary: buildActivitiesSummary(row),
    challenges: '',
    attachmentName: row.fileName,
    attachmentUrl: row.fileUrl || null,
    status: mappedStatus,
    submittedAt: row.submittedAt.toISOString(),
    reviewedAt: row.acceptedByMentorAt ? row.acceptedByMentorAt.toISOString() : null,
    comments: row.comments.map((c) => ({
      id: c.id,
      authorId: c.authorId,
      authorName: c.author.name,
      authorRole: c.author.role === 'MENTOR' ? 'MENTOR' : 'STUDENT',
      action: 'COMMENT' as const,
      comment: c.comment,
      createdAt: c.createdAt.toISOString(),
    })),
    digitalSignature:
      row.mentorSignature && row.acceptedByMentorName && row.acceptedByMentorAt
        ? {
            signedByName: row.acceptedByMentorName,
            signedByIdentifier: row.mentorSignature,
            signedAt: row.acceptedByMentorAt.toISOString(),
          }
        : null,
    submittedToDepartmentAt: submittedToDeptAt,
    mentorEvaluation: row.placement.mentorEvaluation
      ? {
          id: row.placement.mentorEvaluation.id,
          placementId: row.placement.mentorEvaluation.placementId,
          studentId: row.placement.mentorEvaluation.studentId,
          awardedScore: row.placement.mentorEvaluation.awardedScore,
          maxScore: row.placement.mentorEvaluation.maxScore,
          comment: row.placement.mentorEvaluation.comment,
          status: row.placement.mentorEvaluation.status,
          submittedAt: row.placement.mentorEvaluation.submittedAt
            ? row.placement.mentorEvaluation.submittedAt.toISOString()
            : null,
        }
      : null,
  };
}

const REPORT_INCLUDE = {
  student: { select: { id: true, name: true, identifier: true } },
  placement: {
    select: {
      id: true,
      mentorId: true,
      company: { select: { name: true } },
      mentorEvaluation: {
        select: {
          id: true,
          placementId: true,
          studentId: true,
          awardedScore: true,
          maxScore: true,
          comment: true,
          status: true,
          submittedAt: true,
        },
      },
    },
  },
  comments: {
    orderBy: { createdAt: 'asc' as const },
    include: {
      author: { select: { id: true, name: true, role: true } },
    },
  },
};

export async function listMentorReports(
  mentorId: string,
  query: ReportsListQueryDTO = {}
): Promise<MentorReportDTO[]> {
  if (query.category === 'MIDTERM') {
    return [];
  }

  const reportTypeFilter =
    query.category && query.category !== 'ALL' ? query.category : undefined;

  const statusFilter =
    query.status && query.status !== 'ALL'
      ? query.status === 'SUBMITTED_TO_DEPARTMENT'
        ? 'APPROVED'
        : query.status
      : undefined;

  const rows = await prisma.report.findMany({
    where: {
      placement: { mentorId },
      ...(reportTypeFilter ? { reportType: reportTypeFilter } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(query.studentId ? { studentId: query.studentId } : {}),
    },
    include: REPORT_INCLUDE,
    orderBy: { submittedAt: 'desc' },
  });

  const mapped = rows.map(mapPrismaReportToDTO);
  if (query.status === 'SUBMITTED_TO_DEPARTMENT') {
    return mapped.filter((r) => r.status === 'SUBMITTED_TO_DEPARTMENT');
  }
  return mapped;
}

export async function getPendingWeeklyReportsCountFromStore(
  mentorId: string
): Promise<number> {
  return prisma.report.count({
    where: {
      placement: { mentorId },
      reportType: 'WEEKLY',
      status: 'SUBMITTED',
    },
  });
}

export async function getWeeklyProgressReportsByStudent(
  mentorId: string,
  studentId: string
): Promise<StudentProgressReportDTO[]> {
  const rows = await prisma.report.findMany({
    where: {
      placement: { mentorId },
      studentId,
      reportType: 'WEEKLY',
    },
    orderBy: [{ weekNumber: 'asc' }, { submittedAt: 'desc' }],
  });

  return rows.map((r) => ({
    id: r.id,
    weekNumber: r.weekNumber ?? 1,
    dateFrom: r.weekStartDate ? r.weekStartDate.toISOString().slice(0, 10) : '',
    dateTo: r.weekEndDate ? r.weekEndDate.toISOString().slice(0, 10) : '',
    title: r.title,
    summary: r.summary,
    submittedAt: r.submittedAt.toISOString(),
    status: r.status,
  }));
}

export async function getWeeklyProgressReportsMapByMentor(
  mentorId: string
): Promise<Map<string, StudentProgressReportDTO[]>> {
  const rows = await prisma.report.findMany({
    where: {
      placement: { mentorId },
      reportType: 'WEEKLY',
    },
    orderBy: [{ weekNumber: 'asc' }, { submittedAt: 'desc' }],
  });

  const map = new Map<string, StudentProgressReportDTO[]>();
  for (const r of rows) {
    const list = map.get(r.studentId) ?? [];
    list.push({
      id: r.id,
      weekNumber: r.weekNumber ?? 1,
      dateFrom: r.weekStartDate ? r.weekStartDate.toISOString().slice(0, 10) : '',
      dateTo: r.weekEndDate ? r.weekEndDate.toISOString().slice(0, 10) : '',
      title: r.title,
      summary: r.summary,
      submittedAt: r.submittedAt.toISOString(),
      status: r.status,
    });
    map.set(r.studentId, list);
  }
  return map;
}

async function getOwnedReportOrThrow(mentorId: string, reportId: string) {
  const report = await prisma.report.findFirst({
    where: {
      id: reportId,
      placement: { mentorId },
    },
    include: REPORT_INCLUDE,
  });
  if (!report) {
    throw new AppError('Report not found.', 404, 'NOT_FOUND');
  }
  return report;
}

export async function addReportComment(
  mentorId: string,
  _mentorName: string,
  reportId: string,
  dto: AddReportCommentDTO
): Promise<MentorReportDTO> {
  await getOwnedReportOrThrow(mentorId, reportId);

  await prisma.reportComment.create({
    data: {
      reportId,
      authorId: mentorId,
      comment: dto.comment.trim(),
    },
  });

  const updated = await getOwnedReportOrThrow(mentorId, reportId);
  return mapPrismaReportToDTO(updated);
}

export async function reviewMentorReport(
  mentorId: string,
  mentorName: string,
  reportId: string,
  dto: ReviewReportDTO
): Promise<MentorReportDTO> {
  const report = await getOwnedReportOrThrow(mentorId, reportId);

  if (
    report.departmentComments?.startsWith('SUBMITTED_TO_DEPARTMENT:') &&
    dto.action === 'REOPEN'
  ) {
    throw new AppError(
      'Cannot reopen a report that has already been submitted to the Department Head.',
      400,
      'INVALID_STATE'
    );
  }

  const nextStatus =
    dto.action === 'APPROVE'
      ? 'APPROVED'
      : dto.action === 'REQUEST_REVISION'
        ? 'REVISION_REQUESTED'
        : 'SUBMITTED';

  await prisma.$transaction(async (tx) => {
    await tx.report.update({
      where: { id: reportId },
      data: {
        status: nextStatus,
        ...(dto.action === 'APPROVE'
          ? { acceptedByMentorName: mentorName, acceptedByMentorAt: new Date() }
          : {}),
      },
    });

    if (dto.comment && dto.comment.trim().length > 0) {
      await tx.reportComment.create({
        data: {
          reportId,
          authorId: mentorId,
          comment: dto.comment.trim(),
        },
      });
    }
  });

  const updated = await getOwnedReportOrThrow(mentorId, reportId);
  return mapPrismaReportToDTO(updated);
}

export async function signOrSubmitFinalReport(
  mentorId: string,
  mentorName: string,
  mentorIdentifier: string,
  reportId: string,
  dto: FinalReportActionDTO
): Promise<MentorReportDTO> {
  const report = await getOwnedReportOrThrow(mentorId, reportId);

  if (report.reportType !== 'FINAL') {
    throw new AppError(
      'Digital sign-off and Department submission apply only to Final Internship Reports.',
      400,
      'VALIDATION_ERROR'
    );
  }

  if (dto.action === 'SIGN') {
    const signer = (dto.signatureName ?? mentorName).trim();
    const signatureHash = `${mentorIdentifier}-${Date.now()}`;
    await prisma.$transaction(async (tx) => {
      await tx.report.update({
        where: { id: reportId },
        data: {
          status: 'APPROVED',
          acceptedByMentorName: signer,
          acceptedByMentorAt: new Date(),
          mentorSignature: signatureHash,
        },
      });
      await tx.reportComment.create({
        data: {
          reportId,
          authorId: mentorId,
          comment: `Approved and digitally signed by ${signer}.`,
        },
      });
    });

    const updated = await getOwnedReportOrThrow(mentorId, reportId);
    return mapPrismaReportToDTO(updated);
  }

  if (!report.mentorSignature) {
    throw new AppError(
      'You must digitally sign the final report before submitting it to the Department Head.',
      400,
      'SIGNATURE_REQUIRED'
    );
  }

  const submittedAtIso = new Date().toISOString();
  await prisma.$transaction(async (tx) => {
    await tx.report.update({
      where: { id: reportId },
      data: {
        status: 'APPROVED',
        departmentComments: `SUBMITTED_TO_DEPARTMENT:${submittedAtIso}`,
      },
    });
    await tx.reportComment.create({
      data: {
        reportId,
        authorId: mentorId,
        comment: 'Submitted signed final internship report to the Department Head.',
      },
    });
  });

  const updated = await getOwnedReportOrThrow(mentorId, reportId);
  return mapPrismaReportToDTO(updated);
}

export async function buildReportPdfPreview(
  mentorId: string,
  reportId: string
): Promise<{ fileName: string; mimeType: string; buffer: Buffer }> {
  const report = await getOwnedReportOrThrow(mentorId, reportId);

  // Parse <fileId> from "/api/student/report-files/<fileId>"
  const match = report.fileUrl.match(/\/api\/student\/report-files\/([^/?#]+)/);
  if (match?.[1]) {
    const file = await prisma.reportFile.findUnique({
      where: { id: match[1] },
    });
    if (file) {
      return {
        fileName: file.originalName,
        mimeType: file.mimeType,
        buffer: Buffer.from(file.content),
      };
    }
  }

  // Fallback: generate a clean minimal PDF summary if no ReportFile binary exists
  const lines = [
    `DBU Software Engineering - ${report.reportType} Internship Report`,
    `Student: ${report.student.name} (${report.student.identifier})`,
    `Company: ${report.placement.company.name}`,
    `Title: ${report.title}`,
    `Status: ${report.status}`,
    `Abstract: ${report.summary.slice(0, 120)}`,
    `Signature: ${
      report.mentorSignature
        ? `${report.acceptedByMentorName} (${report.mentorSignature})`
        : 'Pending Mentor Sign-Off'
    }`,
  ].map((line) => line.replace(/[()\\]/g, ''));

  const textOps = lines
    .map((line, idx) => `BT /F1 11 Tf 50 ${750 - idx * 22} Td (${line}) Tj ET`)
    .join('\n');

  const pdfBody = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length ${Buffer.byteLength(textOps, 'utf8')} >> stream
${textOps}
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000241 00000 n 
0000000${(295 + Buffer.byteLength(textOps, 'utf8')).toString().padStart(3, '0')} 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
${365 + Buffer.byteLength(textOps, 'utf8')}
%%EOF`;

  return {
    fileName: report.fileName || `${report.student.name.replace(/\s+/g, '_')}_Report.pdf`,
    mimeType: 'application/pdf',
    buffer: Buffer.from(pdfBody, 'utf8'),
  };
}
