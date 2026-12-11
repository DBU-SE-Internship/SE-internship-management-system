import { Prisma } from '@prisma/client';
import { prisma } from '../../../config/prisma';
import { AppError } from '../../../shared/utils/AppError';
import type {
  DepartmentHeadReportAttachment,
  DepartmentHeadReportSubmission,
  DepartmentHeadReportSubmissionsPage,
} from '../types/report-submissions.types';
import type { ReportSubmissionsQueryDTO } from '../validations/report-submissions.validation';

const SUBMITTED_TO_DEPARTMENT_PREFIX = 'SUBMITTED_TO_DEPARTMENT:';
const REPORT_FILE_URL_PREFIX = '/api/student/report-files/';

const studentSelect = {
  name: true,
  identifier: true,
  studentProfile: {
    select: {
      firstName: true,
      middleName: true,
      lastName: true,
      studentId: true,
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
      company: { select: { name: true } },
      mentor: { select: { name: true } },
    },
  },
} satisfies Prisma.ReportSelect;

const supervisorReportSelect = {
  id: true,
  studentId: true,
  completionSummary: true,
  tasksOverview: true,
  attendanceOverview: true,
  strengths: true,
  areasForImprovement: true,
  recommendation: true,
  submittedAt: true,
  updatedAt: true,
  supervisor: { select: { name: true } },
  student: { select: studentSelect },
  placement: { select: { company: { select: { name: true } } } },
} satisfies Prisma.SupervisorFinalReportSelect;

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
  const studentSearch = buildStudentSearch(query.search);
  const skip = (query.page - 1) * query.limit;

  if (query.source === 'MENTOR') {
    const where: Prisma.ReportWhereInput = {
      reportType: 'FINAL',
      status: 'APPROVED',
      departmentComments: { startsWith: SUBMITTED_TO_DEPARTMENT_PREFIX },
      ...(studentSearch ? { student: { is: studentSearch } } : {}),
    };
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

  const where: Prisma.SupervisorFinalReportWhereInput = {
    status: 'SUBMITTED',
    ...(studentSearch ? { student: { is: studentSearch } } : {}),
  };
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

  return {
    items: rows.map((row): DepartmentHeadReportSubmission => ({
      source: 'SUPERVISOR',
      reportId: row.id,
      studentId: getStudentIdentifier(row.student),
      studentName: getStudentName(row.student),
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
      fileName: null,
      mimeType: null,
      hasAttachment: false,
    })),
    pagination: getPagination(query.page, query.limit, totalItems),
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
