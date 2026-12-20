import fs from 'node:fs/promises';
import path from 'node:path';
import { Prisma } from '@prisma/client';
import { prisma } from '../../../config/prisma';
import { AppError } from '../../../shared/utils/AppError';
import type {
  DepartmentHeadReportArchive,
  DepartmentHeadReportAttachment,
  DepartmentHeadReportSubmission,
  DepartmentHeadReportSubmissionsPage,
} from '../types/report-submissions.types';
import type {
  ReportSubmissionsArchiveQueryDTO,
  ReportSubmissionsQueryDTO,
} from '../validations/report-submissions.validation';
import { createZipArchive } from './zip-archive';

const SUBMITTED_TO_DEPARTMENT_PREFIX = 'SUBMITTED_TO_DEPARTMENT:';
const REPORT_FILE_URL_PREFIX = '/api/student/report-files/';
const MAX_ARCHIVE_FILES = 500;
const MAX_ARCHIVE_CONTENT_BYTES = 250 * 1024 * 1024;

const studentSelect = {
  name: true,
  identifier: true,
  studentProfile: {
    select: {
      firstName: true,
      middleName: true,
      lastName: true,
      studentId: true,
      batch: true,
    },
  },
} satisfies Prisma.UserSelect;

const mentorReportSelect = {
  id: true,
  studentId: true,
  title: true,
  summary: true,
  fileUrl: true,
  fileName: true,
  mimeType: true,
  updatedAt: true,
  acceptedByMentorName: true,
  departmentComments: true,
  student: { select: studentSelect },
  placement: {
    select: {
      academicYear: true,
      company: { select: { name: true } },
      mentor: { select: { name: true } },
    },
  },
} satisfies Prisma.ReportSelect;

const supervisorReportSelect = {
  id: true,
  placementId: true,
  studentId: true,
  completionSummary: true,
  tasksOverview: true,
  attendanceOverview: true,
  strengths: true,
  areasForImprovement: true,
  recommendation: true,
  pdfFileName: true,
  submittedAt: true,
  updatedAt: true,
  supervisor: { select: { name: true } },
  student: { select: studentSelect },
  placement: {
    select: {
      academicYear: true,
      company: { select: { name: true } },
    },
  },
} satisfies Prisma.SupervisorFinalReportSelect;

function resolveLegacySupervisorFinalPdfPath(placementId: string): string {
  const cwdBase = path.basename(process.cwd());
  const serverRoot =
    cwdBase === 'server' ? process.cwd() : path.resolve(process.cwd(), 'server');
  const safeId =
    path.basename(placementId.trim()).replace(/[^a-zA-Z0-9_-]/g, '_') ||
    'unknown';
  return path.join(
    serverRoot,
    'uploads',
    'supervisor-final-reports',
    `${safeId}.pdf`
  );
}

async function readLegacySupervisorFinalPdf(
  placementId: string
): Promise<Buffer | null> {
  try {
    return await fs.readFile(resolveLegacySupervisorFinalPdfPath(placementId));
  } catch {
    return null;
  }
}

async function hasLegacySupervisorFinalPdf(
  placementId: string
): Promise<boolean> {
  try {
    await fs.access(resolveLegacySupervisorFinalPdfPath(placementId));
    return true;
  } catch {
    return false;
  }
}

function buildDefaultSupervisorPdfName(studentIdentifier: string): string {
  const safeStudent = studentIdentifier.replace(/[^a-zA-Z0-9_-]/g, '_');
  return `DBU-Final-Internship-Report-${safeStudent}.pdf`;
}

function getStudentName(student: {
  name: string;
  studentProfile: {
    firstName: string;
    middleName: string | null;
    lastName: string;
  } | null;
}): string {
  const profile = student.studentProfile;
  if (!profile) return student.name;
  return (
    [profile.firstName, profile.middleName, profile.lastName]
      .filter((name): name is string => Boolean(name))
      .join(' ') || student.name
  );
}

function getStudentIdentifier(student: {
  identifier: string;
  studentProfile: { studentId: string } | null;
}): string {
  return student.studentProfile?.studentId ?? student.identifier;
}

function getMentorDepartmentSubmissionDate(
  departmentComments: string | null,
  fallback: Date
): string {
  const rawDate = departmentComments
    ?.slice(SUBMITTED_TO_DEPARTMENT_PREFIX.length)
    .trim();
  if (departmentComments?.startsWith(SUBMITTED_TO_DEPARTMENT_PREFIX) && rawDate) {
    const submittedAt = new Date(rawDate);
    if (!Number.isNaN(submittedAt.getTime())) return submittedAt.toISOString();
  }
  return fallback.toISOString();
}

function buildStudentSearch(search?: string): Prisma.UserWhereInput | undefined {
  const value = search?.trim();
  if (!value) return undefined;

  return {
    OR: [
      { id: value },
      { identifier: { contains: value, mode: 'insensitive' } },
      { name: { contains: value, mode: 'insensitive' } },
      {
        studentProfile: {
          is: {
            OR: [
              { studentId: { contains: value, mode: 'insensitive' } },
              { firstName: { contains: value, mode: 'insensitive' } },
              { middleName: { contains: value, mode: 'insensitive' } },
              { lastName: { contains: value, mode: 'insensitive' } },
            ],
          },
        },
      },
    ],
  };
}

function buildMentorReportWhere(
  search?: string,
  academicYear?: string,
  mentorId?: string
): Prisma.ReportWhereInput {
  const studentSearch = buildStudentSearch(search);
  return {
    reportType: 'FINAL',
    status: 'APPROVED',
    departmentComments: { startsWith: SUBMITTED_TO_DEPARTMENT_PREFIX },
    ...(studentSearch ? { student: { is: studentSearch } } : {}),
    ...(academicYear || mentorId
      ? {
          placement: {
            is: {
              ...(academicYear ? { academicYear } : {}),
              ...(mentorId ? { mentorId } : {}),
            },
          },
        }
      : {}),
  };
}

function buildSupervisorReportWhere(
  search?: string,
  academicYear?: string,
  mentorId?: string
): Prisma.SupervisorFinalReportWhereInput {
  const studentSearch = buildStudentSearch(search);
  return {
    status: 'SUBMITTED',
    ...(studentSearch ? { student: { is: studentSearch } } : {}),
    ...(academicYear || mentorId
      ? {
          placement: {
            is: {
              ...(academicYear ? { academicYear } : {}),
              ...(mentorId ? { mentorId } : {}),
            },
          },
        }
      : {}),
  };
}

function getReportFileId(fileUrl: string): string | null {
  if (!fileUrl.startsWith(REPORT_FILE_URL_PREFIX)) return null;
  const fileId = fileUrl.slice(REPORT_FILE_URL_PREFIX.length);
  return /^[a-zA-Z0-9_-]+$/.test(fileId) ? fileId : null;
}

function getArchiveEntryName(
  studentId: string,
  reportId: string,
  originalName: string
): string {
  const safePart = (value: string) =>
    value
      .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_')
      .replace(/^\.+$/, 'report')
      .slice(0, 100);
  const safeFileName = safePart(originalName.split(/[\\/]/).pop() ?? 'report');
  return `${safePart(studentId)}-${reportId}-${safeFileName}`;
}

function getPagination(
  page: number,
  limit: number,
  totalItems: number
): DepartmentHeadReportSubmissionsPage['pagination'] {
  const totalPages = Math.max(1, Math.ceil(totalItems / limit));
  return {
    page,
    limit,
    totalItems,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

export async function listDepartmentHeadReportSubmissions(
  query: ReportSubmissionsQueryDTO
): Promise<DepartmentHeadReportSubmissionsPage> {
  const skip = (query.page - 1) * query.limit;

  if (query.source === 'MENTOR') {
    const where = buildMentorReportWhere(
      query.search,
      query.academicYear,
      query.mentorId
    );
    const [totalItems, rows] = await prisma.$transaction([
      prisma.report.count({ where }),
      prisma.report.findMany({
        where,
        orderBy: [{ departmentComments: 'desc' }, { updatedAt: 'desc' }],
        skip,
        take: query.limit,
        select: mentorReportSelect,
      }),
    ]);

    return {
      items: rows.map((row): DepartmentHeadReportSubmission => ({
        source: 'MENTOR',
        reportId: row.id,
        studentId: getStudentIdentifier(row.student),
        studentName: getStudentName(row.student),
        academicYear: row.placement.academicYear,
        batch: row.student.studentProfile?.batch ?? null,
        submitterName:
          row.acceptedByMentorName ??
          row.placement.mentor?.name ??
          'Academic Mentor',
        companyName: row.placement.company.name,
        title: row.title,
        summary: row.summary,
        tasksOverview: null,
        attendanceOverview: null,
        strengths: null,
        areasForImprovement: null,
        recommendation: null,
        submittedAt: getMentorDepartmentSubmissionDate(
          row.departmentComments,
          row.updatedAt
        ),
        fileName: row.fileName,
        mimeType: row.mimeType,
        hasAttachment: row.fileUrl.startsWith(REPORT_FILE_URL_PREFIX),
      })),
      pagination: getPagination(query.page, query.limit, totalItems),
    };
  }

  const where = buildSupervisorReportWhere(
    query.search,
    query.academicYear,
    query.mentorId
  );
  const [totalItems, rows] = await prisma.$transaction([
    prisma.supervisorFinalReport.count({ where }),
    prisma.supervisorFinalReport.findMany({
      where,
      orderBy: [{ submittedAt: 'desc' }, { updatedAt: 'desc' }],
      skip,
      take: query.limit,
      select: supervisorReportSelect,
    }),
  ]);

  const items = await Promise.all(
    rows.map(async (row): Promise<DepartmentHeadReportSubmission> => {
      const studentIdentifier = getStudentIdentifier(row.student);
      const hasAttachment =
        Boolean(row.pdfFileName) ||
        (await hasLegacySupervisorFinalPdf(row.placementId));
      const resolvedFileName =
        row.pdfFileName ?? buildDefaultSupervisorPdfName(studentIdentifier);

      return {
        source: 'SUPERVISOR',
        reportId: row.id,
        studentId: studentIdentifier,
        studentName: getStudentName(row.student),
        academicYear: row.placement.academicYear,
        batch: row.student.studentProfile?.batch ?? null,
        submitterName: row.supervisor.name,
        companyName: row.placement.company.name,
        title: 'Final Internship Report',
        summary: row.completionSummary,
        tasksOverview: row.tasksOverview,
        attendanceOverview: row.attendanceOverview,
        strengths: row.strengths,
        areasForImprovement: row.areasForImprovement,
        recommendation: row.recommendation,
        submittedAt: (row.submittedAt ?? row.updatedAt).toISOString(),
        fileName: hasAttachment ? resolvedFileName : null,
        mimeType: hasAttachment ? 'application/pdf' : null,
        hasAttachment,
      };
    })
  );

  return {
    items,
    pagination: getPagination(query.page, query.limit, totalItems),
  };
}

export async function createDepartmentHeadMentorReportArchive(
  query: ReportSubmissionsArchiveQueryDTO
): Promise<DepartmentHeadReportArchive> {
  const reports = await prisma.report.findMany({
    where: {
      ...buildMentorReportWhere(
        query.search,
        query.academicYear,
        query.mentorId
      ),
      fileUrl: { startsWith: REPORT_FILE_URL_PREFIX },
    },
    orderBy: [{ departmentComments: 'desc' }, { updatedAt: 'desc' }],
    take: MAX_ARCHIVE_FILES + 1,
    select: {
      id: true,
      studentId: true,
      fileUrl: true,
      student: {
        select: {
          identifier: true,
          studentProfile: { select: { studentId: true } },
        },
      },
    },
  });

  if (reports.length === 0) {
    throw new AppError(
      'No mentor report files were found for the selected filters.',
      404,
      'NOT_FOUND'
    );
  }
  if (reports.length > MAX_ARCHIVE_FILES) {
    throw new AppError(
      `The ZIP can contain at most ${MAX_ARCHIVE_FILES} files. Narrow the filters and try again.`,
      413,
      'FILE_TOO_LARGE'
    );
  }

  const fileIds = reports.map((report) => getReportFileId(report.fileUrl));
  if (fileIds.some((fileId) => fileId === null)) {
    throw new AppError(
      'One or more submitted report files are unavailable.',
      409,
      'CONFLICT'
    );
  }
  const validFileIds = fileIds.filter(
    (fileId): fileId is string => fileId !== null
  );

  const metadata = await prisma.reportFile.findMany({
    where: { id: { in: validFileIds } },
    select: {
      id: true,
      studentId: true,
      originalName: true,
      sizeBytes: true,
    },
  });
  const metadataById = new Map(metadata.map((file) => [file.id, file]));

  let totalContentBytes = 0;
  for (const [index, report] of reports.entries()) {
    const file = metadataById.get(validFileIds[index]);
    if (!file || file.studentId !== report.studentId) {
      throw new AppError(
        'One or more submitted report files are unavailable.',
        409,
        'CONFLICT'
      );
    }

    totalContentBytes += file.sizeBytes;
    if (totalContentBytes > MAX_ARCHIVE_CONTENT_BYTES) {
      throw new AppError(
        'The selected report files are too large to download as one ZIP.',
        413,
        'FILE_TOO_LARGE'
      );
    }
  }

  const contents = await prisma.reportFile.findMany({
    where: { id: { in: validFileIds } },
    select: { id: true, studentId: true, content: true },
  });
  const contentsById = new Map(contents.map((file) => [file.id, file]));
  const entries = reports.map((report, index) => {
    const fileId = validFileIds[index];
    const metadataRecord = metadataById.get(fileId);
    const contentRecord = contentsById.get(fileId);
    if (
      !metadataRecord ||
      !contentRecord ||
      contentRecord.studentId !== report.studentId ||
      contentRecord.content.byteLength !== metadataRecord.sizeBytes
    ) {
      throw new AppError(
        'One or more submitted report files are unavailable.',
        409,
        'CONFLICT'
      );
    }

    return {
      fileName: getArchiveEntryName(
        report.student.studentProfile?.studentId ??
          report.student.identifier,
        report.id,
        metadataRecord.originalName
      ),
      content: Buffer.from(contentRecord.content),
    };
  });

  const yearSuffix = query.academicYear.replace(/[^0-9A-Za-z_-]/g, '-');
  return {
    fileName: `SEIMS-mentor-final-reports-${yearSuffix}.zip`,
    content: createZipArchive(entries),
  };
}

export async function getDepartmentHeadMentorReportAttachment(
  reportId: string
): Promise<DepartmentHeadReportAttachment> {
  const report = await prisma.report.findFirst({
    where: {
      id: reportId,
      reportType: 'FINAL',
      status: 'APPROVED',
      departmentComments: { startsWith: SUBMITTED_TO_DEPARTMENT_PREFIX },
    },
    select: { studentId: true, fileUrl: true },
  });

  if (!report) {
    throw new AppError('Submitted mentor report not found.', 404, 'NOT_FOUND');
  }

  const fileId = report.fileUrl.startsWith(REPORT_FILE_URL_PREFIX)
    ? report.fileUrl.slice(REPORT_FILE_URL_PREFIX.length)
    : '';
  if (!fileId || fileId.includes('/') || fileId.includes('?') || fileId.includes('#')) {
    throw new AppError(
      'The submitted report attachment is unavailable.',
      404,
      'NOT_FOUND'
    );
  }

  const file = await prisma.reportFile.findUnique({
    where: { id: fileId },
    select: {
      studentId: true,
      originalName: true,
      mimeType: true,
      content: true,
    },
  });
  if (!file || file.studentId !== report.studentId) {
    throw new AppError(
      'The submitted report attachment is unavailable.',
      404,
      'NOT_FOUND'
    );
  }

  return {
    originalName: file.originalName,
    mimeType: file.mimeType,
    content: Buffer.from(file.content),
  };
}

export async function createDepartmentHeadSupervisorReportArchive(
  query: ReportSubmissionsArchiveQueryDTO
): Promise<DepartmentHeadReportArchive> {
  const reports = await prisma.supervisorFinalReport.findMany({
    where: buildSupervisorReportWhere(
      query.search,
      query.academicYear,
      query.mentorId
    ),
    orderBy: [{ submittedAt: 'desc' }, { updatedAt: 'desc' }],
    take: MAX_ARCHIVE_FILES + 1,
    select: {
      id: true,
      placementId: true,
      pdfFileName: true,
      pdfContent: true,
      student: {
        select: {
          identifier: true,
          studentProfile: { select: { studentId: true } },
        },
      },
    },
  });

  if (reports.length === 0) {
    throw new AppError(
      'No supervisor final report PDFs were found for the selected filters.',
      404,
      'NOT_FOUND'
    );
  }
  if (reports.length > MAX_ARCHIVE_FILES) {
    throw new AppError(
      `The ZIP can contain at most ${MAX_ARCHIVE_FILES} files. Narrow the filters and try again.`,
      413,
      'FILE_TOO_LARGE'
    );
  }

  let totalContentBytes = 0;
  const entries: Array<{ fileName: string; content: Buffer }> = [];

  for (const report of reports) {
    const buffer = report.pdfContent
      ? Buffer.from(report.pdfContent)
      : await readLegacySupervisorFinalPdf(report.placementId);
    if (!buffer) {
      continue;
    }

    totalContentBytes += buffer.byteLength;
    if (totalContentBytes > MAX_ARCHIVE_CONTENT_BYTES) {
      throw new AppError(
        'The selected report files are too large to download as one ZIP.',
        413,
        'FILE_TOO_LARGE'
      );
    }

    const studentId =
      report.student.studentProfile?.studentId ?? report.student.identifier;
    const originalName =
      report.pdfFileName ?? buildDefaultSupervisorPdfName(studentId);
    entries.push({
      fileName: getArchiveEntryName(studentId, report.id, originalName),
      content: buffer,
    });
  }

  if (entries.length === 0) {
    throw new AppError(
      'No supervisor final report PDFs were found for the selected filters.',
      404,
      'NOT_FOUND'
    );
  }

  const yearSuffix = query.academicYear.replace(/[^0-9A-Za-z_-]/g, '-');
  return {
    fileName: `SEIMS-supervisor-final-reports-${yearSuffix}.zip`,
    content: createZipArchive(entries),
  };
}

export async function getDepartmentHeadSupervisorReportAttachment(
  reportId: string
): Promise<DepartmentHeadReportAttachment> {
  const report = await prisma.supervisorFinalReport.findFirst({
    where: {
      id: reportId,
      status: 'SUBMITTED',
    },
    select: {
      placementId: true,
      pdfFileName: true,
      pdfContent: true,
      student: {
        select: {
          identifier: true,
          studentProfile: { select: { studentId: true } },
        },
      },
    },
  });

  if (!report) {
    throw new AppError(
      'Submitted supervisor final report not found.',
      404,
      'NOT_FOUND'
    );
  }

  const content = report.pdfContent
    ? Buffer.from(report.pdfContent)
    : await readLegacySupervisorFinalPdf(report.placementId);

  if (!content) {
    throw new AppError(
      'The submitted supervisor report PDF is unavailable.',
      404,
      'NOT_FOUND'
    );
  }

  const studentId =
    report.student.studentProfile?.studentId ?? report.student.identifier;
  return {
    originalName:
      report.pdfFileName ?? buildDefaultSupervisorPdfName(studentId),
    mimeType: 'application/pdf',
    content,
  };
}
