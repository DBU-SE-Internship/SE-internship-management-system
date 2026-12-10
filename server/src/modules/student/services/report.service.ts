import type { Prisma } from '@prisma/client';
import { prisma } from '../../../config/prisma';
import type { AuthenticatedUser } from '../../../shared/types/express';
import { AppError } from '../../../shared/utils/AppError';
import type {
  ReportCommentDTO,
  ReportVersionDTO,
  StudentFeedbackItemDTO,
  StudentFeedbackSummaryDTO,
  StudentReportContextDTO,
  StudentReportDTO,
  UploadedReportFileDTO,
} from '../types';
import { buildSinglePagePdf } from '../utils/pdf-builder';
import {
  MAX_STUDENT_DOCUMENT_BYTES,
  PDF_MIME,
  resolveValidatedDocumentMetadata,
} from '../utils/file-upload';
import type {
  ReportFilterQueryDTO,
  ResubmitReportDTO,
  SubmitReportDTO,
  UpdateReportDTO,
  WeeklyTemplatePdfDTO,
} from '../validations/report.validation';
import { getOrCreateStudentProfile } from './student-store';

export const MAX_REPORT_FILE_BYTES = MAX_STUDENT_DOCUMENT_BYTES;

function formatMentorDisplayName(mentor: {
  name: string;
  mentorProfile?: {
    title: string;
    firstName: string;
    middleName: string | null;
    lastName: string;
  } | null;
} | null): string | null {
  if (!mentor) return null;
  if (mentor.mentorProfile) {
    return [
      mentor.mentorProfile.title,
      mentor.mentorProfile.firstName,
      mentor.mentorProfile.middleName,
      mentor.mentorProfile.lastName,
    ]
      .filter(Boolean)
      .join(' ');
  }
  return mentor.name;
}

export async function saveUploadedReportFile(
  userId: string,
  rawFileName: string,
  contentTypeHeader: string,
  fileBuffer: Buffer
): Promise<UploadedReportFileDTO> {
  const { originalName, mimeType } = resolveValidatedDocumentMetadata(
    rawFileName,
    contentTypeHeader,
    fileBuffer.byteLength,
    'report'
  );

  const created = await prisma.reportFile.create({
    data: {
      studentId: userId,
      originalName,
      mimeType,
      sizeBytes: fileBuffer.byteLength,
      content: Uint8Array.from(fileBuffer),
    },
  });

  return {
    fileId: created.id,
    fileUrl: `/api/student/report-files/${created.id}`,
    originalName: created.originalName,
    mimeType: created.mimeType,
    sizeBytes: created.sizeBytes,
  };
}

export async function getReportFileForStudent(
  userId: string,
  fileId: string
): Promise<{
  originalName: string;
  mimeType: string;
  content: Buffer;
}> {
  const fileRecord = await prisma.reportFile.findUnique({
    where: { id: fileId },
  });

  if (!fileRecord) {
    throw new AppError('Report attachment not found.', 404, 'NOT_FOUND');
  }

  if (fileRecord.studentId !== userId) {
    throw new AppError(
      'You are not authorized to download another student report attachment.',
      403,
      'FORBIDDEN'
    );
  }

  return {
    originalName: fileRecord.originalName,
    mimeType: fileRecord.mimeType,
    content: Buffer.from(fileRecord.content),
  };
}

async function resolveOwnedReportFile(userId: string, fileUrl: string) {
  const fileId = fileUrl.slice('/api/student/report-files/'.length).trim();
  if (!fileId) {
    throw new AppError('Invalid report file reference.', 400, 'INVALID_FILE_TYPE');
  }

  const fileRecord = await prisma.reportFile.findUnique({
    where: { id: fileId },
    select: {
      id: true,
      studentId: true,
      originalName: true,
      mimeType: true,
      sizeBytes: true,
    },
  });

  if (!fileRecord) {
    throw new AppError(
      'Uploaded report file was not found. Please upload your file again.',
      404,
      'NOT_FOUND'
    );
  }

  if (fileRecord.studentId !== userId) {
    throw new AppError(
      'You cannot attach a file uploaded by another student.',
      403,
      'FORBIDDEN'
    );
  }

  return fileRecord;
}

async function findActiveStudentPlacement(studentUserId: string) {
  const placement = await prisma.placement.findFirst({
    where: {
      studentId: studentUserId,
      status: { in: ['ACTIVE', 'ASSIGNED'] },
    },
    orderBy: [{ updatedAt: 'desc' }],
    include: {
      company: { select: { id: true, name: true } },
      mentor: {
        select: {
          id: true,
          name: true,
          email: true,
          mentorProfile: {
            select: {
              title: true,
              firstName: true,
              middleName: true,
              lastName: true,
            },
          },
        },
      },
      supervisor: { select: { id: true, name: true, email: true } },
    },
  });

  if (!placement) {
    return null;
  }

  let effectiveMentor = placement.mentor;
  if (!effectiveMentor) {
    const activeAssignment = await prisma.studentMentorAssignment.findFirst({
      where: {
        studentId: studentUserId,
        status: 'ACTIVE',
      },
      orderBy: [{ assignedAt: 'desc' }],
      select: {
        mentor: {
          select: {
            id: true,
            name: true,
            email: true,
            mentorProfile: {
              select: {
                title: true,
                firstName: true,
                middleName: true,
                lastName: true,
              },
            },
          },
        },
      },
    });
    effectiveMentor = activeAssignment?.mentor ?? null;
  }

  return {
    ...placement,
    effectiveMentor,
  };
}

const REPORT_INCLUDE = {
  placement: { select: { endDate: true } },
  versions: { orderBy: { versionNumber: 'asc' as const } },
  comments: {
    orderBy: { createdAt: 'asc' as const },
    include: { author: { select: { id: true, name: true, role: true } } },
  },
} satisfies Prisma.ReportInclude;

type ReportWithRelations = Prisma.ReportGetPayload<{
  include: typeof REPORT_INCLUDE;
}>;

function toEndOfUtcDay(date: Date): Date {
  const normalized = new Date(date);
  normalized.setUTCHours(23, 59, 59, 999);
  return normalized;
}

function resolveReportEditEligibility(
  status: ReportWithRelations['status'],
  weekEndDate: Date | null,
  placementEndDate: Date | null
): { canEdit: boolean; editDeadline: Date | null } {
  const rawDeadline = weekEndDate ?? placementEndDate ?? null;
  const editDeadline = rawDeadline ? toEndOfUtcDay(rawDeadline) : null;
  const canEdit =
    status === 'SUBMITTED' &&
    (editDeadline === null || Date.now() <= editDeadline.getTime());
  return { canEdit, editDeadline };
}

function mapReportVersionToDTO(
  version: ReportWithRelations['versions'][number]
): ReportVersionDTO {
  return {
    id: version.id,
    reportId: version.reportId,
    versionNumber: version.versionNumber,
    title: version.title,
    summary: version.summary,
    fileUrl: version.fileUrl,
    fileName: version.fileName,
    mimeType: version.mimeType,
    sizeBytes: version.sizeBytes,
    weekStartDate: version.weekStartDate
      ? version.weekStartDate.toISOString()
      : null,
    weekEndDate: version.weekEndDate
      ? version.weekEndDate.toISOString()
      : null,
    mondayActivity: version.mondayActivity,
    tuesdayActivity: version.tuesdayActivity,
    wednesdayActivity: version.wednesdayActivity,
    thursdayActivity: version.thursdayActivity,
    fridayActivity: version.fridayActivity,
    saturdayActivity: version.saturdayActivity,
    sundayActivity: version.sundayActivity,
    submittedAt: version.submittedAt.toISOString(),
  };
}

function mapReportCommentToDTO(
  comment: ReportWithRelations['comments'][number]
): ReportCommentDTO {
  return {
    id: comment.id,
    reportId: comment.reportId,
    authorId: comment.authorId,
    authorName: comment.author.name,
    authorRole: comment.author.role,
    comment: comment.comment,
    createdAt: comment.createdAt.toISOString(),
    updatedAt: comment.updatedAt.toISOString(),
  };
}

function mapReportToDTO(report: ReportWithRelations): StudentReportDTO {
  const { canEdit, editDeadline } = resolveReportEditEligibility(
    report.status,
    report.weekEndDate,
    report.placement?.endDate ?? null
  );

  return {
    id: report.id,
    placementId: report.placementId,
    studentId: report.studentId,
    reportType: report.reportType,
    weekNumber: report.weekNumber,
    title: report.title,
    summary: report.summary,
    fileUrl: report.fileUrl,
    fileName: report.fileName,
    mimeType: report.mimeType,
    sizeBytes: report.sizeBytes,
    weekStartDate: report.weekStartDate
      ? report.weekStartDate.toISOString()
      : null,
    weekEndDate: report.weekEndDate ? report.weekEndDate.toISOString() : null,
    mondayActivity: report.mondayActivity,
    tuesdayActivity: report.tuesdayActivity,
    wednesdayActivity: report.wednesdayActivity,
    thursdayActivity: report.thursdayActivity,
    fridayActivity: report.fridayActivity,
    saturdayActivity: report.saturdayActivity,
    sundayActivity: report.sundayActivity,
    acceptedByMentorName: report.acceptedByMentorName,
    acceptedByMentorAt: report.acceptedByMentorAt
      ? report.acceptedByMentorAt.toISOString()
      : null,
    mentorSignature: report.mentorSignature,
    departmentComments: report.departmentComments,
    status: report.status,
    currentVersion: report.currentVersion,
    canEdit,
    editDeadline: editDeadline ? editDeadline.toISOString() : null,
    submittedAt: report.submittedAt.toISOString(),
    updatedAt: report.updatedAt.toISOString(),
    versions: report.versions.map(mapReportVersionToDTO),
    comments: report.comments.map(mapReportCommentToDTO),
  };
}

export async function getStudentReportContext(
  user: AuthenticatedUser
): Promise<StudentReportContextDTO> {
  const [profile, activePlacement] = await Promise.all([
    getOrCreateStudentProfile(user),
    findActiveStudentPlacement(user.id),
  ]);

  const studentName = [profile.firstName, profile.middleName, profile.lastName]
    .filter(Boolean)
    .join(' ');

  const mentorName = formatMentorDisplayName(
    activePlacement?.effectiveMentor ?? null
  );
  const supervisorName = activePlacement?.supervisor?.name ?? null;
  const hasAssignedMentor = Boolean(activePlacement?.effectiveMentor);
  const hasAssignedSupervisor = Boolean(activePlacement?.supervisor);

  return {
    studentName,
    studentIdentifier: profile.studentId,
    department: profile.department,
    placementId: activePlacement?.id ?? null,
    placementStatus: activePlacement?.status ?? null,
    companyName: activePlacement?.company.name ?? null,
    mentorName,
    supervisorName,
    hasAssignedMentor,
    hasAssignedSupervisor,
    canSubmitReport: Boolean(
      activePlacement && hasAssignedMentor && hasAssignedSupervisor
    ),
  };
}

export async function submitStudentReport(
  user: AuthenticatedUser,
  payload: SubmitReportDTO
): Promise<StudentReportDTO> {
  const activePlacement = await findActiveStudentPlacement(user.id);
  if (!activePlacement) {
    throw new AppError(
      'An active internship placement is required before submitting reports.',
      403,
      'FORBIDDEN'
    );
  }

  if (!activePlacement.effectiveMentor || !activePlacement.supervisor) {
    throw new AppError(
      'Both an Academic Mentor and an Industry Supervisor must be assigned before submitting reports.',
      403,
      'FORBIDDEN'
    );
  }

  const ownedFile = await resolveOwnedReportFile(user.id, payload.fileUrl);

  if (payload.reportType === 'WEEKLY' && payload.weekNumber !== undefined) {
    const duplicateWeek = await prisma.report.findFirst({
      where: {
        placementId: activePlacement.id,
        reportType: 'WEEKLY',
        weekNumber: payload.weekNumber,
      },
      select: { id: true },
    });

    if (duplicateWeek) {
      throw new AppError(
        `A weekly report for Week ${payload.weekNumber} has already been submitted.`,
        409,
        'CONFLICT'
      );
    }
  }

  const weekStartDate = payload.weekStartDate
    ? new Date(payload.weekStartDate)
    : null;
  const weekEndDate = payload.weekEndDate ? new Date(payload.weekEndDate) : null;
  const fileName = payload.fileName ?? ownedFile.originalName;

  const created = await prisma.$transaction(async (tx) => {
    const report = await tx.report.create({
      data: {
        placementId: activePlacement.id,
        studentId: user.id,
        reportType: payload.reportType,
        weekNumber:
          payload.reportType === 'WEEKLY' ? payload.weekNumber ?? null : null,
        title: payload.title,
        summary: payload.summary,
        fileUrl: payload.fileUrl,
        fileName,
        mimeType: ownedFile.mimeType,
        sizeBytes: ownedFile.sizeBytes,
        weekStartDate,
        weekEndDate,
        mondayActivity: payload.mondayActivity ?? null,
        tuesdayActivity: payload.tuesdayActivity ?? null,
        wednesdayActivity: payload.wednesdayActivity ?? null,
        thursdayActivity: payload.thursdayActivity ?? null,
        fridayActivity: payload.fridayActivity ?? null,
        saturdayActivity: payload.saturdayActivity ?? null,
        sundayActivity: payload.sundayActivity ?? null,
        status: 'SUBMITTED',
        currentVersion: 1,
      },
    });

    await tx.reportVersion.create({
      data: {
        reportId: report.id,
        versionNumber: 1,
        title: payload.title,
        summary: payload.summary,
        fileUrl: payload.fileUrl,
        fileName,
        mimeType: ownedFile.mimeType,
        sizeBytes: ownedFile.sizeBytes,
        weekStartDate,
        weekEndDate,
        mondayActivity: payload.mondayActivity ?? null,
        tuesdayActivity: payload.tuesdayActivity ?? null,
        wednesdayActivity: payload.wednesdayActivity ?? null,
        thursdayActivity: payload.thursdayActivity ?? null,
        fridayActivity: payload.fridayActivity ?? null,
        saturdayActivity: payload.saturdayActivity ?? null,
        sundayActivity: payload.sundayActivity ?? null,
      },
    });

    return tx.report.findUniqueOrThrow({
      where: { id: report.id },
      include: REPORT_INCLUDE,
    });
  });

  return mapReportToDTO(created);
}

export async function listStudentReports(
  userId: string,
  filters: ReportFilterQueryDTO = {}
): Promise<StudentReportDTO[]> {
  const reports = await prisma.report.findMany({
    where: {
      studentId: userId,
      ...(filters.reportType ? { reportType: filters.reportType } : {}),
      ...(filters.status ? { status: filters.status } : {}),
    },
    orderBy: [{ submittedAt: 'desc' }],
    include: REPORT_INCLUDE,
  });

  return reports.map(mapReportToDTO);
}

export async function getStudentReportById(
  userId: string,
  reportId: string
): Promise<StudentReportDTO> {
  const report = await prisma.report.findUnique({
    where: { id: reportId },
    include: REPORT_INCLUDE,
  });

  if (!report) {
    throw new AppError('Internship report not found.', 404, 'NOT_FOUND');
  }

  if (report.studentId !== userId) {
    throw new AppError(
      'You are not authorized to access another student report.',
      403,
      'FORBIDDEN'
    );
  }

  return mapReportToDTO(report);
}

export async function updateStudentReport(
  user: AuthenticatedUser,
  reportId: string,
  payload: UpdateReportDTO
): Promise<StudentReportDTO> {
  const existing = await prisma.report.findUnique({
    where: { id: reportId },
    include: { placement: { select: { endDate: true } } },
  });

  if (!existing) {
    throw new AppError('Internship report not found.', 404, 'NOT_FOUND');
  }

  if (existing.studentId !== user.id) {
    throw new AppError(
      'You are not authorized to modify another student report.',
      403,
      'FORBIDDEN'
    );
  }

  if (existing.status === 'APPROVED') {
    throw new AppError(
      'Approved reports cannot be modified.',
      403,
      'FORBIDDEN'
    );
  }

  if (existing.status !== 'SUBMITTED') {
    throw new AppError(
      'Only reports in SUBMITTED status can be edited directly. Use resubmit for revision requests.',
      409,
      'CONFLICT'
    );
  }

  const { canEdit } = resolveReportEditEligibility(
    existing.status,
    existing.weekEndDate,
    existing.placement?.endDate ?? null
  );
  if (!canEdit) {
    throw new AppError(
      'The submission period for this report has ended; it can no longer be edited.',
      403,
      'FORBIDDEN'
    );
  }

  const nextWeekNumber =
    existing.reportType === 'WEEKLY'
      ? payload.weekNumber ?? existing.weekNumber
      : null;

  if (
    existing.reportType === 'WEEKLY' &&
    nextWeekNumber !== null &&
    nextWeekNumber !== existing.weekNumber
  ) {
    const duplicateWeek = await prisma.report.findFirst({
      where: {
        placementId: existing.placementId,
        reportType: 'WEEKLY',
        weekNumber: nextWeekNumber,
        id: { not: existing.id },
      },
      select: { id: true },
    });

    if (duplicateWeek) {
      throw new AppError(
        `A weekly report for Week ${nextWeekNumber} has already been submitted.`,
        409,
        'CONFLICT'
      );
    }
  }

  const ownedFile = payload.fileUrl
    ? await resolveOwnedReportFile(user.id, payload.fileUrl)
    : null;
  const nextFileUrl = payload.fileUrl ?? existing.fileUrl;
  const nextFileName = ownedFile
    ? payload.fileName ?? ownedFile.originalName
    : existing.fileName;
  const nextMimeType = ownedFile ? ownedFile.mimeType : existing.mimeType;
  const nextSizeBytes = ownedFile ? ownedFile.sizeBytes : existing.sizeBytes;
  const nextWeekStartDate = payload.weekStartDate
    ? new Date(payload.weekStartDate)
    : existing.weekStartDate;
  const nextWeekEndDate = payload.weekEndDate
    ? new Date(payload.weekEndDate)
    : existing.weekEndDate;

  const updated = await prisma.$transaction(async (tx) => {
    await tx.reportVersion.updateMany({
      where: {
        reportId: existing.id,
        versionNumber: existing.currentVersion,
      },
      data: {
        title: payload.title,
        summary: payload.summary,
        fileUrl: nextFileUrl,
        fileName: nextFileName,
        mimeType: nextMimeType,
        sizeBytes: nextSizeBytes,
        weekStartDate: nextWeekStartDate,
        weekEndDate: nextWeekEndDate,
        mondayActivity:
          payload.mondayActivity ?? existing.mondayActivity ?? null,
        tuesdayActivity:
          payload.tuesdayActivity ?? existing.tuesdayActivity ?? null,
        wednesdayActivity:
          payload.wednesdayActivity ?? existing.wednesdayActivity ?? null,
        thursdayActivity:
          payload.thursdayActivity ?? existing.thursdayActivity ?? null,
        fridayActivity:
          payload.fridayActivity ?? existing.fridayActivity ?? null,
        saturdayActivity:
          payload.saturdayActivity ?? existing.saturdayActivity ?? null,
        sundayActivity:
          payload.sundayActivity ?? existing.sundayActivity ?? null,
      },
    });

    await tx.report.update({
      where: { id: existing.id },
      data: {
        weekNumber: nextWeekNumber,
        title: payload.title,
        summary: payload.summary,
        fileUrl: nextFileUrl,
        fileName: nextFileName,
        mimeType: nextMimeType,
        sizeBytes: nextSizeBytes,
        weekStartDate: nextWeekStartDate,
        weekEndDate: nextWeekEndDate,
        mondayActivity:
          payload.mondayActivity ?? existing.mondayActivity ?? null,
        tuesdayActivity:
          payload.tuesdayActivity ?? existing.tuesdayActivity ?? null,
        wednesdayActivity:
          payload.wednesdayActivity ?? existing.wednesdayActivity ?? null,
        thursdayActivity:
          payload.thursdayActivity ?? existing.thursdayActivity ?? null,
        fridayActivity:
          payload.fridayActivity ?? existing.fridayActivity ?? null,
        saturdayActivity:
          payload.saturdayActivity ?? existing.saturdayActivity ?? null,
        sundayActivity:
          payload.sundayActivity ?? existing.sundayActivity ?? null,
      },
    });

    return tx.report.findUniqueOrThrow({
      where: { id: existing.id },
      include: REPORT_INCLUDE,
    });
  });

  return mapReportToDTO(updated);
}

export async function resubmitStudentReport(
  user: AuthenticatedUser,
  reportId: string,
  payload: ResubmitReportDTO
): Promise<StudentReportDTO> {
  const existing = await prisma.report.findUnique({
    where: { id: reportId },
  });

  if (!existing) {
    throw new AppError('Internship report not found.', 404, 'NOT_FOUND');
  }

  if (existing.studentId !== user.id) {
    throw new AppError(
      'You are not authorized to modify another student report.',
      403,
      'FORBIDDEN'
    );
  }

  if (existing.status === 'APPROVED') {
    throw new AppError(
      'Approved reports cannot be modified or resubmitted.',
      403,
      'FORBIDDEN'
    );
  }

  if (existing.status !== 'REVISION_REQUESTED') {
    throw new AppError(
      'Only reports marked REVISION_REQUESTED can be resubmitted.',
      409,
      'CONFLICT'
    );
  }

  const ownedFile = await resolveOwnedReportFile(user.id, payload.fileUrl);
  const nextVersion = existing.currentVersion + 1;
  const weekStartDate = payload.weekStartDate
    ? new Date(payload.weekStartDate)
    : existing.weekStartDate;
  const weekEndDate = payload.weekEndDate
    ? new Date(payload.weekEndDate)
    : existing.weekEndDate;
  const fileName = payload.fileName ?? ownedFile.originalName;

  const updated = await prisma.$transaction(async (tx) => {
    await tx.reportVersion.create({
      data: {
        reportId: existing.id,
        versionNumber: nextVersion,
        title: payload.title,
        summary: payload.summary,
        fileUrl: payload.fileUrl,
        fileName,
        mimeType: ownedFile.mimeType,
        sizeBytes: ownedFile.sizeBytes,
        weekStartDate,
        weekEndDate,
        mondayActivity:
          payload.mondayActivity ?? existing.mondayActivity ?? null,
        tuesdayActivity:
          payload.tuesdayActivity ?? existing.tuesdayActivity ?? null,
        wednesdayActivity:
          payload.wednesdayActivity ?? existing.wednesdayActivity ?? null,
        thursdayActivity:
          payload.thursdayActivity ?? existing.thursdayActivity ?? null,
        fridayActivity:
          payload.fridayActivity ?? existing.fridayActivity ?? null,
        saturdayActivity:
          payload.saturdayActivity ?? existing.saturdayActivity ?? null,
        sundayActivity:
          payload.sundayActivity ?? existing.sundayActivity ?? null,
      },
    });

    await tx.report.update({
      where: { id: existing.id },
      data: {
        title: payload.title,
        summary: payload.summary,
        fileUrl: payload.fileUrl,
        fileName,
        mimeType: ownedFile.mimeType,
        sizeBytes: ownedFile.sizeBytes,
        weekStartDate,
        weekEndDate,
        mondayActivity:
          payload.mondayActivity ?? existing.mondayActivity ?? null,
        tuesdayActivity:
          payload.tuesdayActivity ?? existing.tuesdayActivity ?? null,
        wednesdayActivity:
          payload.wednesdayActivity ?? existing.wednesdayActivity ?? null,
        thursdayActivity:
          payload.thursdayActivity ?? existing.thursdayActivity ?? null,
        fridayActivity:
          payload.fridayActivity ?? existing.fridayActivity ?? null,
        saturdayActivity:
          payload.saturdayActivity ?? existing.saturdayActivity ?? null,
        sundayActivity:
          payload.sundayActivity ?? existing.sundayActivity ?? null,
        currentVersion: nextVersion,
        status: 'SUBMITTED',
        submittedAt: new Date(),
      },
    });

    return tx.report.findUniqueOrThrow({
      where: { id: existing.id },
      include: REPORT_INCLUDE,
    });
  });

  return mapReportToDTO(updated);
}

export async function generateWeeklyReportTemplatePdf(
  user: AuthenticatedUser,
  payload: WeeklyTemplatePdfDTO
): Promise<{
  fileName: string;
  mimeType: string;
  content: Buffer;
}> {
  const context = await getStudentReportContext(user);
  const weekLabel = payload.weekNumber ? `Week-${payload.weekNumber}` : 'Template';

  const lines = [
    'DEBRE BIRHAN UNIVERSITY - DEPARTMENT OF SOFTWARE ENGINEERING',
    'WEEKLY INTERNSHIP REPORT',
    '------------------------------------------------------------------------',
    `Name of student: ${context.studentName}`,
    `Student ID No.: ${context.studentIdentifier}`,
    `Mentor Name: ${context.mentorName ?? 'Pending Mentor Assignment'}`,
    `Department: ${context.department === 'SE' ? 'Software Engineering' : context.department}`,
    `Company: ${context.companyName ?? 'Not Assigned'}`,
    '',
    'TO BE FILLED OUT BY THE DEPARTMENT:',
    `Submission date: ${new Date().toISOString().slice(0, 10)}   Accepted by mentor: ________________`,
    '',
    `Week No: ${payload.weekNumber ?? '____'}   Dates: ${payload.weekStartDate?.slice(0, 10) ?? '__________'} To: ${payload.weekEndDate?.slice(0, 10) ?? '__________'}`,
    `Title: ${payload.title ?? 'Weekly Internship Report'}`,
    `Abstract: ${(payload.summary ?? '').slice(0, 140)}`,
    '',
    'ACTIVITIES LOG - IN YOUR COMPANY:',
    `Monday: ${(payload.mondayActivity ?? 'N/A').slice(0, 85)}`,
    `Tuesday: ${(payload.tuesdayActivity ?? 'N/A').slice(0, 85)}`,
    `Wednesday: ${(payload.wednesdayActivity ?? 'N/A').slice(0, 85)}`,
    `Thursday: ${(payload.thursdayActivity ?? 'N/A').slice(0, 85)}`,
    `Friday: ${(payload.fridayActivity ?? 'N/A').slice(0, 85)}`,
    '',
    'ACTIVITIES LOG - BY YOUR OWN:',
    `Saturday: ${(payload.saturdayActivity ?? 'N/A').slice(0, 85)}`,
    `Sunday: ${(payload.sundayActivity ?? 'N/A').slice(0, 85)}`,
  ];

  const safeId = context.studentIdentifier.replace(/[^a-zA-Z0-9_-]/g, '-');
  return {
    fileName: `DBU-Weekly-Report-${weekLabel}-${safeId}.pdf`,
    mimeType: PDF_MIME,
    content: buildSinglePagePdf(lines),
  };
}

export async function getStudentFeedbackOverview(
  user: AuthenticatedUser
): Promise<StudentFeedbackSummaryDTO> {
  const [
    placement,
    reportComments,
    taskSubmissions,
    taskEvaluations,
    supervisionVisits,
    supervisorEvaluations,
    supervisorFinalReports,
    directMessages,
  ] = await Promise.all([
    findActiveStudentPlacement(user.id),
    prisma.reportComment.findMany({
      where: { report: { studentId: user.id } },
      include: {
        author: { select: { id: true, name: true, role: true } },
        report: {
          select: { id: true, title: true, reportType: true, weekNumber: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.taskSubmission.findMany({
      where: { studentId: user.id, supervisorFeedback: { not: null } },
      include: {
        task: { select: { id: true, title: true } },
        reviewer: { select: { id: true, name: true, role: true } },
      },
      orderBy: { submittedAt: 'asc' },
    }),
    prisma.taskEvaluation.findMany({
      where: { studentId: user.id },
      include: {
        task: { select: { id: true, title: true, maxScore: true } },
        supervisor: { select: { id: true, name: true, role: true } },
      },
      orderBy: { evaluatedAt: 'asc' },
    }),
    prisma.supervisionVisit.findMany({
      where: {
        studentId: user.id,
        OR: [
          { observations: { not: null } },
          { recommendations: { not: null } },
          { supervisorNote: { not: null } },
        ],
      },
      include: {
        mentor: { select: { id: true, name: true, role: true } },
        supervisor: { select: { id: true, name: true, role: true } },
      },
      orderBy: { updatedAt: 'asc' },
    }),
    prisma.supervisorEvaluation.findMany({
      where: { studentId: user.id, status: 'SUBMITTED' },
      include: {
        supervisor: { select: { id: true, name: true, role: true } },
      },
      orderBy: { submittedAt: 'asc' },
    }),
    prisma.supervisorFinalReport.findMany({
      where: { studentId: user.id, status: 'SUBMITTED' },
      include: {
        supervisor: { select: { id: true, name: true, role: true } },
      },
      orderBy: { submittedAt: 'asc' },
    }),
    prisma.directMessage.findMany({
      where: {
        deletedForAllAt: null,
        senderId: { not: user.id },
        conversation: {
          OR: [{ participantOneId: user.id }, { participantTwoId: user.id }],
        },
      },
      include: {
        sender: { select: { id: true, name: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 25,
    }),
  ]);

  const items: StudentFeedbackItemDTO[] = [];

  for (const comment of reportComments) {
    const label =
      comment.report.reportType === 'WEEKLY' && comment.report.weekNumber
        ? `Week ${comment.report.weekNumber} Report: ${comment.report.title}`
        : `${comment.report.reportType} Report: ${comment.report.title}`;

    items.push({
      id: `rc-${comment.id}`,
      sourceType: 'REPORT_COMMENT',
      sourceTitle: label,
      authorId: comment.author.id,
      authorName: comment.author.name,
      authorRole: comment.author.role,
      comment: comment.comment,
      ratingOrScore: null,
      relatedEntityId: comment.report.id,
      createdAt: comment.createdAt.toISOString(),
    });
  }

  for (const submission of taskSubmissions) {
    if (!submission.supervisorFeedback) continue;
    items.push({
      id: `ts-${submission.id}`,
      sourceType: 'TASK_FEEDBACK',
      sourceTitle: `Task Submission (v${submission.version}): ${submission.task.title}`,
      authorId: submission.reviewer?.id ?? null,
      authorName: submission.reviewer?.name ?? 'Industry Supervisor',
      authorRole: submission.reviewer?.role ?? 'SUPERVISOR',
      comment: submission.supervisorFeedback,
      ratingOrScore: submission.status,
      relatedEntityId: submission.task.id,
      createdAt: (submission.reviewedAt ?? submission.submittedAt).toISOString(),
    });
  }

  for (const evaluation of taskEvaluations) {
    items.push({
      id: `te-${evaluation.id}`,
      sourceType: 'TASK_EVALUATION',
      sourceTitle: `Task Evaluation: ${evaluation.task.title}`,
      authorId: evaluation.supervisor.id,
      authorName: evaluation.supervisor.name,
      authorRole: evaluation.supervisor.role,
      comment: evaluation.feedback,
      ratingOrScore: `${evaluation.awardedScore} / ${evaluation.task.maxScore}`,
      relatedEntityId: evaluation.task.id,
      createdAt: evaluation.evaluatedAt.toISOString(),
    });
  }

  for (const visit of supervisionVisits) {
    const mentorNotes = [visit.observations, visit.recommendations]
      .filter(Boolean)
      .join(' — ');
    if (mentorNotes) {
      items.push({
        id: `sv-mn-${visit.id}`,
        sourceType: 'SUPERVISION_VISIT',
        sourceTitle: `Supervision Visit: ${visit.purpose}`,
        authorId: visit.mentor.id,
        authorName: visit.mentor.name,
        authorRole: visit.mentor.role,
        comment: mentorNotes,
        ratingOrScore: visit.status,
        relatedEntityId: visit.id,
        createdAt: (visit.respondedAt ?? visit.updatedAt).toISOString(),
      });
    }
    if (visit.supervisorNote) {
      items.push({
        id: `sv-sp-${visit.id}`,
        sourceType: 'SUPERVISION_VISIT',
        sourceTitle: `Supervision Visit Note: ${visit.purpose}`,
        authorId: visit.supervisor.id,
        authorName: visit.supervisor.name,
        authorRole: visit.supervisor.role,
        comment: visit.supervisorNote,
        ratingOrScore: visit.status,
        relatedEntityId: visit.id,
        createdAt: (visit.respondedAt ?? visit.updatedAt).toISOString(),
      });
    }
  }

  for (const evalRecord of supervisorEvaluations) {
    items.push({
      id: `se-${evalRecord.id}`,
      sourceType: 'FINAL_EVALUATION',
      sourceTitle: 'Workplace Performance Evaluation',
      authorId: evalRecord.supervisor.id,
      authorName: evalRecord.supervisor.name,
      authorRole: evalRecord.supervisor.role,
      comment:
        evalRecord.comment ||
        `Performance score recorded: ${evalRecord.totalAwardedScore} / ${evalRecord.totalMaxScore}`,
      ratingOrScore:
        evalRecord.percentage !== null
          ? `${evalRecord.percentage.toFixed(1)}%`
          : `${evalRecord.totalAwardedScore} / ${evalRecord.totalMaxScore}`,
      relatedEntityId: evalRecord.id,
      createdAt: (
        evalRecord.submittedAt ?? evalRecord.updatedAt
      ).toISOString(),
    });
  }

  for (const finalReport of supervisorFinalReports) {
    const summaryParts = [
      finalReport.completionSummary,
      finalReport.strengths ? `Strengths: ${finalReport.strengths}` : null,
      finalReport.areasForImprovement
        ? `Areas for Improvement: ${finalReport.areasForImprovement}`
        : null,
      finalReport.recommendation
        ? `Recommendation: ${finalReport.recommendation}`
        : null,
    ].filter(Boolean);

    items.push({
      id: `sfr-${finalReport.id}`,
      sourceType: 'FINAL_REPORT',
      sourceTitle: 'Supervisor Final Performance Report',
      authorId: finalReport.supervisor.id,
      authorName: finalReport.supervisor.name,
      authorRole: finalReport.supervisor.role,
      comment: summaryParts.join(' | '),
      ratingOrScore: finalReport.status,
      relatedEntityId: finalReport.id,
      createdAt: (
        finalReport.submittedAt ?? finalReport.updatedAt
      ).toISOString(),
    });
  }

  for (const message of directMessages) {
    items.push({
      id: `dm-${message.id}`,
      sourceType: 'DIRECT_MESSAGE',
      sourceTitle: 'Direct Communication',
      authorId: message.sender.id,
      authorName: message.sender.name,
      authorRole: message.sender.role,
      comment: message.content,
      ratingOrScore: null,
      relatedEntityId: message.conversationId,
      createdAt: message.createdAt.toISOString(),
    });
  }

  items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return {
    studentId: user.id,
    placementId: placement?.id ?? null,
    companyName: placement?.company.name ?? null,
    mentorName: formatMentorDisplayName(placement?.mentor ?? null),
    mentorEmail: placement?.mentor?.email ?? null,
    supervisorName: placement?.supervisor?.name ?? null,
    supervisorEmail: placement?.supervisor?.email ?? null,
    items,
  };
}
