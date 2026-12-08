import { prisma } from '../../config/prisma';
import { AppError } from '../../shared/utils/AppError';
import type {
  MentorReportDTO,
  StudentProgressReportDTO,
} from './mentor.types';
import type {
  AddReportCommentDTO,
  FinalReportActionDTO,
  ReportsListQueryDTO,
  ReviewReportDTO,
} from './mentor.validation';

/**
 * In-memory Report store keyed by mentorId until Student `Report` Prisma model is added.
 */
const REPORTS_BY_MENTOR = new Map<string, MentorReportDTO[]>();

function seedReportsForPlacements(
  placements: Array<{
    id: string;
    student: { id: string; name: string; identifier: string };
    company: { name: string };
  }>
): MentorReportDTO[] {
  const reports: MentorReportDTO[] = [];
  const now = Date.now();

  placements.forEach((p, idx) => {
    if (!p.student || !p.company) return;
    const first = p.student.id;
    const daysAgo = (d: number) => new Date(now - d * 24 * 60 * 60 * 1000).toISOString();

    reports.push({
      id: `rep-wk4-${first}`,
      placementId: p.id,
      studentId: p.student.id,
      studentName: p.student.name,
      studentIdentifier: p.student.identifier,
      companyName: p.company.name,
      category: 'WEEKLY',
      weekNumber: 4,
      dateFrom: daysAgo(9).slice(0, 10),
      dateTo: daysAgo(2).slice(0, 10),
      title: `Week 4 Progress Report`,
      abstract:
        idx === 0
          ? 'Completed billing reconciliation REST endpoints, OpenAPI schema docs, and integration test suite.'
          : idx === 1
            ? 'Implemented initial dashboard wireframes and reviewed API authentication flow with team.'
            : 'Completed environment onboarding and began reviewing backend service architecture.',
      activitiesSummary:
        '1. Built and tested API endpoints with Zod validation.\n2. Participated in daily standups and code reviews.',
      challenges: 'Resolved staging database migration lock with supervisor guidance.',
      attachmentName: null,
      attachmentUrl: null,
      status: idx === 2 ? 'REVISION_REQUESTED' : 'SUBMITTED',
      submittedAt: daysAgo(2 + idx),
      reviewedAt: idx === 2 ? daysAgo(1) : null,
      comments:
        idx === 2
          ? [
              {
                id: `cmt-init-${first}`,
                authorName: 'Academic Advisor',
                comment: 'Please add specific task deliverables completed this week.',
                action: 'REVISION_REQUESTED',
                createdAt: daysAgo(1),
              },
            ]
          : [],
      digitalSignature: null,
      submittedToDepartmentAt: null,
    });

    if (idx === 0) {
      reports.push({
        id: `rep-wk3-${first}`,
        placementId: p.id,
        studentId: p.student.id,
        studentName: p.student.name,
        studentIdentifier: p.student.identifier,
        companyName: p.company.name,
        category: 'WEEKLY',
        weekNumber: 3,
        dateFrom: daysAgo(16).slice(0, 10),
        dateTo: daysAgo(10).slice(0, 10),
        title: 'Week 3 Progress Report',
        abstract: 'Designed database indexes and implemented customer lookup queries.',
        activitiesSummary: 'Created PostgreSQL composite indexes and benchmarked latency.',
        challenges: 'None.',
        attachmentName: null,
        attachmentUrl: null,
        status: 'APPROVED',
        submittedAt: daysAgo(10),
        reviewedAt: daysAgo(8),
        comments: [
          {
            id: `cmt-wk3-${first}`,
            authorName: 'Academic Advisor',
            comment: 'Clear summary and strong technical progress.',
            action: 'APPROVED',
            createdAt: daysAgo(8),
          },
        ],
        digitalSignature: null,
        submittedToDepartmentAt: null,
      });

      reports.push({
        id: `rep-final-${first}`,
        placementId: p.id,
        studentId: p.student.id,
        studentName: p.student.name,
        studentIdentifier: p.student.identifier,
        companyName: p.company.name,
        category: 'FINAL',
        weekNumber: null,
        dateFrom: null,
        dateTo: null,
        title: 'Final Internship Report (DBU SE Format)',
        abstract:
          'Complete internship report documenting organizational background, problem statement, system design, implementation, and recommendations.',
        activitiesSummary: null,
        challenges: null,
        attachmentName: `${p.student.name.replace(/\s+/g, '_')}_Final_Internship_Report.pdf`,
        attachmentUrl: `/api/mentor/reports/rep-final-${first}/pdf`,
        status: 'SUBMITTED',
        submittedAt: daysAgo(1),
        reviewedAt: null,
        comments: [],
        digitalSignature: null,
        submittedToDepartmentAt: null,
      });
    } else if (idx === 1 || idx === 2) {
      reports.push({
        id: `rep-final-${first}`,
        placementId: p.id,
        studentId: p.student.id,
        studentName: p.student.name,
        studentIdentifier: p.student.identifier,
        companyName: p.company.name,
        category: 'FINAL',
        weekNumber: null,
        dateFrom: null,
        dateTo: null,
        title: `Final Internship Report — ${p.student.name}`,
        abstract:
          'Final internship technical report covering architecture, implementation deliverables, testing, and lessons learned.',
        activitiesSummary: null,
        challenges: null,
        attachmentName: `${p.student.name.replace(/\s+/g, '_')}_Final_Internship_Report.pdf`,
        attachmentUrl: `/api/mentor/reports/rep-final-${first}/pdf`,
        status: 'SUBMITTED',
        submittedAt: daysAgo(idx),
        reviewedAt: null,
        comments: [],
        digitalSignature: null,
        submittedToDepartmentAt: null,
      });
    }
  });

  return reports;
}

async function ensureMentorReports(mentorId: string): Promise<MentorReportDTO[]> {
  const existing = REPORTS_BY_MENTOR.get(mentorId);
  if (existing) return existing;

  const placements = await prisma.placement.findMany({
    where: { mentorId },
    include: {
      student: { select: { id: true, name: true, identifier: true } },
      company: { select: { name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const seeded = seedReportsForPlacements(placements);
  REPORTS_BY_MENTOR.set(mentorId, seeded);
  return seeded;
}

export async function getPendingWeeklyReportsCountFromStore(
  mentorId: string
): Promise<number> {
  const reports = await ensureMentorReports(mentorId);
  return reports.filter(
    (r) =>
      r.category === 'WEEKLY' &&
      (r.status === 'SUBMITTED' || r.status === 'REVISION_REQUESTED')
  ).length;
}

export async function getWeeklyProgressReportsByStudent(
  mentorId: string
): Promise<Map<string, StudentProgressReportDTO[]>> {
  const reports = await ensureMentorReports(mentorId);
  const byStudent = new Map<string, StudentProgressReportDTO[]>();

  for (const r of reports) {
    if (r.category !== 'WEEKLY') continue;
    const list = byStudent.get(r.studentId) ?? [];
    list.push({
      id: r.id,
      weekNumber: r.weekNumber ?? 1,
      dateFrom: r.dateFrom ?? r.submittedAt.slice(0, 10),
      dateTo: r.dateTo ?? r.submittedAt.slice(0, 10),
      title: r.title,
      summary: r.abstract,
      submittedAt: r.submittedAt,
      status:
        r.status === 'APPROVED' || r.status === 'REVISION_REQUESTED'
          ? r.status
          : 'SUBMITTED',
    });
    byStudent.set(r.studentId, list);
  }

  return byStudent;
}

export async function listMentorReports(
  mentorId: string,
  query: ReportsListQueryDTO = {}
): Promise<MentorReportDTO[]> {
  const reports = await ensureMentorReports(mentorId);

  return reports
    .filter((r) => {
      const matchesCat =
        !query.category || query.category === 'ALL' || r.category === query.category;
      const matchesStatus =
        !query.status || query.status === 'ALL' || r.status === query.status;
      const matchesStudent = !query.studentId || r.studentId === query.studentId;
      return matchesCat && matchesStatus && matchesStudent;
    })
    .sort(
      (a, b) =>
        new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );
}

export async function addReportComment(
  mentorId: string,
  mentorName: string,
  reportId: string,
  dto: AddReportCommentDTO
): Promise<MentorReportDTO> {
  const reports = await ensureMentorReports(mentorId);
  const report = reports.find((r) => r.id === reportId);
  if (!report) {
    throw new AppError('Report not found.', 404, 'NOT_FOUND');
  }

  report.comments.unshift({
    id: `cmt-${Date.now()}`,
    authorName: mentorName,
    comment: dto.comment,
    action: 'COMMENT',
    createdAt: new Date().toISOString(),
  });
  return report;
}

export async function reviewMentorReport(
  mentorId: string,
  mentorName: string,
  reportId: string,
  dto: ReviewReportDTO
): Promise<MentorReportDTO> {
  const reports = await ensureMentorReports(mentorId);
  const report = reports.find((r) => r.id === reportId);
  if (!report) {
    throw new AppError('Report not found.', 404, 'NOT_FOUND');
  }

  if (report.status === 'SUBMITTED_TO_DEPARTMENT') {
    throw new AppError(
      'Reports already submitted to the department cannot be modified.',
      400,
      'INVALID_STATE'
    );
  }

  const now = new Date().toISOString();

  if (dto.action === 'APPROVE') {
    report.status = 'APPROVED';
    report.reviewedAt = now;
    if (dto.comment?.trim()) {
      report.comments.unshift({
        id: `cmt-${Date.now()}`,
        authorName: mentorName,
        comment: dto.comment.trim(),
        action: 'APPROVED',
        createdAt: now,
      });
    }
  } else if (dto.action === 'REQUEST_REVISION') {
    report.status = 'REVISION_REQUESTED';
    report.reviewedAt = now;
    report.comments.unshift({
      id: `cmt-${Date.now()}`,
      authorName: mentorName,
      comment: dto.comment!.trim(),
      action: 'REVISION_REQUESTED',
      createdAt: now,
    });
  } else if (dto.action === 'REOPEN') {
    if (report.status !== 'APPROVED') {
      throw new AppError(
        'Only approved reports can be reopened.',
        400,
        'INVALID_STATE'
      );
    }
    report.status = 'SUBMITTED';
    report.reviewedAt = now;
    report.comments.unshift({
      id: `cmt-${Date.now()}`,
      authorName: mentorName,
      comment: dto.comment?.trim() || 'Reopened report for further review.',
      action: 'REOPENED',
      createdAt: now,
    });
  }

  return report;
}

export async function signOrSubmitFinalReport(
  mentorId: string,
  mentorName: string,
  mentorIdentifier: string,
  reportId: string,
  dto: FinalReportActionDTO
): Promise<MentorReportDTO> {
  const reports = await ensureMentorReports(mentorId);
  const report = reports.find((r) => r.id === reportId);
  if (!report) {
    throw new AppError('Report not found.', 404, 'NOT_FOUND');
  }
  if (report.category !== 'FINAL') {
    throw new AppError(
      'Digital signature and department submission apply only to Final Internship Reports.',
      400,
      'INVALID_STATE'
    );
  }

  const now = new Date().toISOString();

  if (dto.action === 'SIGN') {
    if (report.status === 'SUBMITTED_TO_DEPARTMENT') {
      throw new AppError('Final report is already submitted to the department.', 400, 'INVALID_STATE');
    }
    report.status = 'APPROVED';
    report.reviewedAt = now;
    report.digitalSignature = {
      signedByName: dto.signatureName!.trim(),
      signedByIdentifier: mentorIdentifier,
      signedAt: now,
    };
    report.comments.unshift({
      id: `cmt-${Date.now()}`,
      authorName: mentorName,
      comment: `Approved and digitally signed by ${dto.signatureName!.trim()}.`,
      action: 'SIGNED',
      createdAt: now,
    });
    return report;
  }

  if (!report.digitalSignature || report.status !== 'APPROVED') {
    throw new AppError(
      'Final report must be approved and digitally signed before submitting to the department.',
      400,
      'INVALID_STATE'
    );
  }

  report.status = 'SUBMITTED_TO_DEPARTMENT';
  report.submittedToDepartmentAt = now;
  report.comments.unshift({
    id: `cmt-${Date.now()}`,
    authorName: mentorName,
    comment: 'Submitted signed final internship report to the Department Head.',
    action: 'SUBMITTED_TO_DEPARTMENT',
    createdAt: now,
  });

  return report;
}

export async function buildReportPdfPreview(
  mentorId: string,
  reportId: string
): Promise<{ fileName: string; buffer: Buffer }> {
  const reports = await ensureMentorReports(mentorId);
  const report = reports.find((r) => r.id === reportId);
  if (!report) {
    throw new AppError('Report not found.', 404, 'NOT_FOUND');
  }

  const escapePdf = (s: string) => s.replace(/[()\\]/g, '\\$&');
  const lines = [
    `DBU Software Engineering - ${report.title}`,
    `Student: ${report.studentName} (${report.studentIdentifier})`,
    `Company: ${report.companyName}`,
    `Status: ${report.status}`,
    `Abstract: ${report.abstract.slice(0, 90)}`,
    report.digitalSignature
      ? `Digitally Signed By: ${report.digitalSignature.signedByName} (${report.digitalSignature.signedByIdentifier})`
      : 'Signature: Pending Mentor Sign-Off',
  ];

  const textOps = lines
    .map((line, i) => `BT /F1 11 Tf 50 ${740 - i * 24} Td (${escapePdf(line)}) Tj ET`)
    .join('\n');

  const objects = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj',
    `4 0 obj << /Length ${Buffer.byteLength(textOps, 'utf8')} >> stream\n${textOps}\nendstream endobj`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += `${obj}\n`;
  }
  const xrefStart = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return {
    fileName: report.attachmentName ?? `${report.id}.pdf`,
    buffer: Buffer.from(pdf, 'utf8'),
  };
}
