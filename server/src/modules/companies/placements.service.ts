import fs from 'node:fs/promises';
import path from 'node:path';
import type { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import type { PaginationMeta } from '../../shared/types/common.types';
import type { AuthenticatedUser } from '../../shared/types/express';
import { AppError } from '../../shared/utils/AppError';
import type {
  CompanyPlacementDetail,
  CompanyPlacementHistoryItem,
  CompanyPlacementLetterMeta,
  CompanyPlacementNotificationItem,
  CompanyPlacementPersonnelSummary,
  CompanyPlacementStatus,
  CompanyPlacementSummary,
} from './placements.types';
import type {
  ListCompanyNotificationsQueryDTO,
  ListCompanyPlacementsQueryDTO,
} from './placements.validation';

const COMPANY_PLACEMENT_INCLUDE = {
  student: {
    select: {
      id: true,
      name: true,
      email: true,
      phoneNumber: true,
      studentProfile: {
        select: {
          studentId: true,
          firstName: true,
          middleName: true,
          lastName: true,
          department: true,
          program: true,
          batch: true,
        },
      },
    },
  },
  company: {
    select: {
      id: true,
      name: true,
      industrySector: true,
      address: true,
      contactEmail: true,
      contactPhone: true,
    },
  },
  supervisor: {
    select: { id: true, name: true, email: true },
  },
  mentor: {
    select: {
      id: true,
      name: true,
      email: true,
      mentorProfile: {
        select: { firstName: true, middleName: true, lastName: true },
      },
    },
  },
  assignedBy: {
    select: { id: true, name: true },
  },
  application: {
    select: {
      id: true,
      preferredPosition: true,
      capacity: {
        select: {
          id: true,
          title: true,
          specialization: true,
          selectionCriteria: {
            select: { workModality: true },
          },
        },
      },
    },
  },
  histories: {
    orderBy: { createdAt: 'asc' as const },
    include: {
      actor: { select: { id: true, name: true } },
    },
  },
  recommendationLetter: {
    select: { id: true },
  },
} satisfies Prisma.PlacementInclude;

type CompanyPlacementRecord = Prisma.PlacementGetPayload<{
  include: typeof COMPANY_PLACEMENT_INCLUDE;
}>;

function requireRepCompanyId(user: AuthenticatedUser): string {
  if (!user.companyId) {
    throw new AppError(
      'Your account is not associated with a partner company.',
      403,
      'FORBIDDEN'
    );
  }
  return user.companyId;
}

function buildPagination(
  page: number,
  limit: number,
  totalItems: number
): PaginationMeta {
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

function formatPersonName(
  fallback: string,
  profile?: {
    firstName: string;
    middleName: string | null;
    lastName: string;
  } | null
): string {
  if (!profile) {
    return fallback;
  }
  return [profile.firstName, profile.middleName, profile.lastName]
    .filter(Boolean)
    .join(' ');
}

function resolveTechnicalArea(record: CompanyPlacementRecord): string {
  const preferred = record.application?.preferredPosition?.trim();
  if (preferred) {
    return preferred;
  }
  const specialization = record.application?.capacity?.specialization?.trim();
  if (specialization) {
    return specialization;
  }
  return 'Software Engineering';
}

function mapPersonnel(
  person: {
    id: string;
    name: string;
    email: string;
    mentorProfile?: {
      firstName: string;
      middleName: string | null;
      lastName: string;
    } | null;
  } | null
): CompanyPlacementPersonnelSummary | null {
  if (!person) {
    return null;
  }
  return {
    id: person.id,
    fullName: formatPersonName(person.name, person.mentorProfile),
    email: person.email,
  };
}

function mapLetterMeta(
  record: CompanyPlacementRecord,
  studentFullName: string
): CompanyPlacementLetterMeta {
  const studentCode = record.student.studentProfile?.studentId ?? null;
  const safeToken = (studentCode || record.id).replace(/[^a-zA-Z0-9_-]/g, '-');
  return {
    placementId: record.id,
    fileName: `SEIMS-Placement-Letter-${safeToken}.pdf`,
    mimeType: 'application/pdf',
    hasStoredDocument: Boolean(record.assignmentLetterUrl),
    previewUrl: `/api/companies/me/placements/${record.id}/letter/download?disposition=inline`,
    downloadUrl: `/api/companies/me/placements/${record.id}/letter/download`,
    studentFullName,
    studentId: studentCode,
    companyName: record.company.name,
    academicYear: record.academicYear,
    issuedAt: record.createdAt.toISOString(),
  };
}

function mapPlacementHistories(
  record: CompanyPlacementRecord,
  assignedTechnicalArea: string
): CompanyPlacementHistoryItem[] {
  if (record.histories.length > 0) {
    return record.histories.map((entry) => ({
      id: entry.id,
      placementId: entry.placementId,
      eventType: entry.eventType,
      previousStatus: (entry.previousStatus as CompanyPlacementStatus | null) ?? null,
      newStatus: entry.newStatus as CompanyPlacementStatus,
      assignedTechnicalArea: entry.assignedTechnicalArea,
      note: entry.note,
      actorName: entry.actor?.name ?? null,
      createdAt: entry.createdAt.toISOString(),
    }));
  }

  return [
    {
      id: `initial-${record.id}`,
      placementId: record.id,
      eventType: 'PLACEMENT_ASSIGNED',
      previousStatus: null,
      newStatus: record.status as CompanyPlacementStatus,
      assignedTechnicalArea,
      note: 'Student officially assigned to company by Department Head.',
      actorName: record.assignedBy.name,
      createdAt: record.createdAt.toISOString(),
    },
  ];
}

function mapPlacementSummary(
  record: CompanyPlacementRecord
): CompanyPlacementSummary {
  const profile = record.student.studentProfile;
  const fullName = formatPersonName(record.student.name, profile);
  const assignedTechnicalArea = resolveTechnicalArea(record);

  return {
    id: record.id,
    academicYear: record.academicYear,
    startDate: record.startDate.toISOString(),
    endDate: record.endDate.toISOString(),
    status: record.status as CompanyPlacementStatus,
    assignedTechnicalArea,
    opportunityTitle: record.application?.capacity?.title ?? null,
    student: {
      id: record.student.id,
      fullName,
      studentId: profile?.studentId ?? null,
      department: profile?.department ?? null,
      program: profile?.program ?? null,
      batch: profile?.batch ?? null,
    },
    supervisor: mapPersonnel(record.supervisor),
    mentor: mapPersonnel(record.mentor),
    hasOfficialLetter: true,
    hasRecommendationLetter: Boolean(record.recommendationLetter),
    letterDownloadUrl: `/api/companies/me/placements/${record.id}/letter/download`,
    assignedAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

function mapPlacementDetail(
  record: CompanyPlacementRecord
): CompanyPlacementDetail {
  const summary = mapPlacementSummary(record);
  const modality =
    record.application?.capacity?.selectionCriteria?.workModality ?? null;

  return {
    ...summary,
    student: {
      ...summary.student,
      email: record.student.email,
      phoneNumber: record.student.phoneNumber,
    },
    workModality: modality as CompanyPlacementDetail['workModality'],
    assignedBy: record.assignedBy,
    letter: mapLetterMeta(record, summary.student.fullName),
    histories: mapPlacementHistories(record, summary.assignedTechnicalArea),
  };
}

async function assertOwnedCompanyPlacement(
  user: AuthenticatedUser,
  placementId: string
): Promise<CompanyPlacementRecord> {
  const companyId = requireRepCompanyId(user);
  const record = await prisma.placement.findUnique({
    where: { id: placementId },
    include: COMPANY_PLACEMENT_INCLUDE,
  });

  if (!record) {
    throw new AppError('Student placement record not found.', 404, 'NOT_FOUND');
  }

  if (record.companyId !== companyId) {
    throw new AppError(
      'You do not have permission to access placements belonging to another company.',
      403,
      'FORBIDDEN'
    );
  }

  return record;
}

function escapePdfLiteral(value: string): string {
  return value
    .replace(/[^\x20-\x7E]/g, '?')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function generateCompanyPlacementPdfBuffer(
  detail: CompanyPlacementDetail,
  companyName: string,
  companyAddress: string
): Buffer {
  const lines = [
    'DEBRE BIRHAN UNIVERSITY - DEPARTMENT OF SOFTWARE ENGINEERING',
    'SEIMS OFFICIAL COMPANY PLACEMENT ASSIGNMENT LETTER',
    '------------------------------------------------------------------------',
    `Placement ID: ${detail.id}`,
    `Academic Year: ${detail.academicYear}     Status: ${detail.status}`,
    `Issued Date: ${detail.assignedAt.slice(0, 10)}`,
    '',
    'ASSIGNED STUDENT',
    `Student Name: ${detail.student.fullName}`,
    `Student ID: ${detail.student.studentId ?? 'N/A'}`,
    `Department / Program: ${detail.student.department ?? 'SE'} (${detail.student.program ?? 'REGULAR'}, Batch ${detail.student.batch ?? 'N/A'})`,
    `Coordination Email: ${detail.student.email}`,
    '',
    'HOST PARTNER COMPANY',
    `Company Name: ${companyName}`,
    `Address: ${companyAddress}`,
    `Assigned Technical Area: ${detail.assignedTechnicalArea}`,
    `Internship Period: ${detail.startDate.slice(0, 10)} to ${detail.endDate.slice(0, 10)}`,
    '',
    'UNIVERSITY & INDUSTRY SUPERVISION',
    detail.supervisor
      ? `Industry Supervisor: ${detail.supervisor.fullName} (${detail.supervisor.email})`
      : 'Industry Supervisor: Pending Company Assignment',
    detail.mentor
      ? `Academic Mentor: ${detail.mentor.fullName} (${detail.mentor.email})`
      : 'Academic Mentor: Pending Mentor Assignment',
    `Authorized By: ${detail.assignedBy.name} (Department Head)`,
  ];

  const streamBody =
    lines
      .map((line, idx) => {
        const size = idx === 0 ? 12 : 10;
        const y = 755 - idx * 20;
        return `BT /F1 ${size} Tf 50 ${y} Td (${escapePdfLiteral(line)}) Tj ET`;
      })
      .join('\n') + '\n';

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamBody, 'utf8')} >>\nstream\n${streamBody}endstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let out = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(out, 'utf8'));
    out += obj;
  }
  const xrefAt = Buffer.byteLength(out, 'utf8');
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i += 1) {
    out += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`;
  return Buffer.from(out, 'utf8');
}

async function tryReadStoredUploadPdf(
  storedUrl: string | null
): Promise<Buffer | null> {
  if (!storedUrl || /^https?:\/\//i.test(storedUrl) || storedUrl.startsWith('/api/')) {
    return null;
  }

  const uploadsRoot = path.resolve(process.cwd(), 'uploads');
  const relative = storedUrl.replace(/^\/+/, '').replace(/^uploads[\\/]/i, '');
  const resolvedPath = path.resolve(uploadsRoot, relative);
  if (!resolvedPath.startsWith(uploadsRoot + path.sep)) {
    return null;
  }

  try {
    return await fs.readFile(resolvedPath);
  } catch {
    return null;
  }
}

export async function getMyCompanyPlacementFilterOptions(
  user: AuthenticatedUser
): Promise<{ academicYears: string[] }> {
  const companyId = requireRepCompanyId(user);
  const rows = await prisma.placement.findMany({
    where: { companyId },
    distinct: ['academicYear'],
    orderBy: [{ academicYear: 'desc' }],
    select: { academicYear: true },
  });

  return {
    academicYears: rows.map((row) => row.academicYear),
  };
}

/**
 * FR-04.1: List finalized student placements officially assigned to the rep's company.
 */
export async function listMyCompanyPlacements(
  user: AuthenticatedUser,
  query: ListCompanyPlacementsQueryDTO
): Promise<{ items: CompanyPlacementSummary[]; pagination: PaginationMeta }> {
  const companyId = requireRepCompanyId(user);
  const searchTerm = query.search?.trim();

  const where: Prisma.PlacementWhereInput = {
    companyId,
    ...(query.academicYear ? { academicYear: query.academicYear } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.supervisorAssignment === 'ASSIGNED'
      ? { supervisorId: { not: null } }
      : query.supervisorAssignment === 'UNASSIGNED'
        ? { supervisorId: null }
        : {}),
    ...(searchTerm
      ? {
          OR: [
            { student: { name: { contains: searchTerm, mode: 'insensitive' } } },
            {
              student: {
                studentProfile: {
                  studentId: { contains: searchTerm, mode: 'insensitive' },
                },
              },
            },
            {
              application: {
                preferredPosition: { contains: searchTerm, mode: 'insensitive' },
              },
            },
            {
              application: {
                capacity: {
                  specialization: { contains: searchTerm, mode: 'insensitive' },
                },
              },
            },
          ],
        }
      : {}),
  };

  const skip = (query.page - 1) * query.limit;
  const [records, totalItems] = await prisma.$transaction([
    prisma.placement.findMany({
      where,
      skip,
      take: query.limit,
      orderBy: [{ createdAt: 'desc' }],
      include: COMPANY_PLACEMENT_INCLUDE,
    }),
    prisma.placement.count({ where }),
  ]);

  return {
    items: records.map(mapPlacementSummary),
    pagination: buildPagination(query.page, query.limit, totalItems),
  };
}

/**
 * FR-04.2: Retrieve read-only detailed placement information for an assigned student.
 */
export async function getMyCompanyPlacementById(
  user: AuthenticatedUser,
  placementId: string
): Promise<CompanyPlacementDetail> {
  const record = await assertOwnedCompanyPlacement(user, placementId);
  return mapPlacementDetail(record);
}

/**
 * FR-04.5: Retrieve placement assignment & status history for an owned placement.
 */
export async function getMyCompanyPlacementHistory(
  user: AuthenticatedUser,
  placementId: string
): Promise<CompanyPlacementHistoryItem[]> {
  const record = await assertOwnedCompanyPlacement(user, placementId);
  return mapPlacementHistories(record, resolveTechnicalArea(record));
}

/**
 * FR-04.3: Retrieve official placement letter metadata for an owned placement.
 */
export async function getMyCompanyPlacementLetterMeta(
  user: AuthenticatedUser,
  placementId: string
): Promise<CompanyPlacementLetterMeta> {
  const record = await assertOwnedCompanyPlacement(user, placementId);
  const fullName = formatPersonName(
    record.student.name,
    record.student.studentProfile
  );
  return mapLetterMeta(record, fullName);
}

/**
 * FR-04.3: Download or preview the official placement letter PDF for an owned placement.
 */
export async function downloadMyCompanyPlacementLetter(
  user: AuthenticatedUser,
  placementId: string
): Promise<{ fileName: string; mimeType: string; content: Buffer }> {
  const record = await assertOwnedCompanyPlacement(user, placementId);
  const detail = mapPlacementDetail(record);
  const stored = await tryReadStoredUploadPdf(record.assignmentLetterUrl);
  const content =
    stored ??
    generateCompanyPlacementPdfBuffer(
      detail,
      record.company.name,
      record.company.address
    );

  return {
    fileName: detail.letter.fileName,
    mimeType: detail.letter.mimeType,
    content,
  };
}

/**
 * FR-04.4: Triggered after Department Head placement run finalization commits.
 * Idempotently creates PlacementHistory entries and CompanyPlacementNotification records.
 */
export async function recordFinalizedCompanyPlacements(
  placementIds: string[],
  actorId: string
): Promise<void> {
  if (placementIds.length === 0) {
    return;
  }

  const placements = await prisma.placement.findMany({
    where: { id: { in: placementIds } },
    include: COMPANY_PLACEMENT_INCLUDE,
  });

  if (placements.length === 0) {
    return;
  }

  const existingHistories = await prisma.placementHistory.findMany({
    where: {
      placementId: { in: placements.map((p) => p.id) },
      eventType: 'PLACEMENT_ASSIGNED',
    },
    select: { placementId: true },
  });
  const historySet = new Set(existingHistories.map((h) => h.placementId));

  const historyRows: Prisma.PlacementHistoryCreateManyInput[] = [];
  const notificationRows: Prisma.CompanyPlacementNotificationCreateManyInput[] = [];

  for (const placement of placements) {
    const technicalArea = resolveTechnicalArea(placement);
    const studentName = formatPersonName(
      placement.student.name,
      placement.student.studentProfile
    );
    const studentCode = placement.student.studentProfile?.studentId;
    const studentLabel = studentCode
      ? `${studentName} (${studentCode})`
      : studentName;

    if (!historySet.has(placement.id)) {
      historyRows.push({
        placementId: placement.id,
        companyId: placement.companyId,
        actorId,
        eventType: 'PLACEMENT_ASSIGNED',
        previousStatus: null,
        newStatus: placement.status,
        assignedTechnicalArea: technicalArea,
        note: 'Official student placement finalized by Department Head.',
      });
    }

    notificationRows.push({
      companyId: placement.companyId,
      placementId: placement.id,
      studentId: placement.studentId,
      title: `New student assigned: ${studentName}`,
      message: `${studentLabel} has been officially placed with your company for ${placement.academicYear} (${technicalArea}).`,
      academicYear: placement.academicYear,
      assignedTechnicalArea: technicalArea,
    });
  }

  await prisma.$transaction(async (tx) => {
    if (historyRows.length > 0) {
      await tx.placementHistory.createMany({ data: historyRows });
    }
    if (notificationRows.length > 0) {
      await tx.companyPlacementNotification.createMany({
        data: notificationRows,
        skipDuplicates: true,
      });
    }
  });
}

function mapNotificationItem(record: {
  id: string;
  placementId: string;
  title: string;
  message: string;
  academicYear: string;
  assignedTechnicalArea: string | null;
  isRead: boolean;
  readAt: Date | null;
  createdAt: Date;
  student: {
    name: string;
    studentProfile: {
      studentId: string;
      firstName: string;
      middleName: string | null;
      lastName: string;
    } | null;
  };
}): CompanyPlacementNotificationItem {
  return {
    id: record.id,
    placementId: record.placementId,
    title: record.title,
    message: record.message,
    academicYear: record.academicYear,
    assignedTechnicalArea: record.assignedTechnicalArea,
    studentFullName: formatPersonName(
      record.student.name,
      record.student.studentProfile
    ),
    studentId: record.student.studentProfile?.studentId ?? null,
    isRead: record.isRead,
    readAt: record.readAt?.toISOString() ?? null,
    createdAt: record.createdAt.toISOString(),
  };
}

/**
 * FR-04.4: List assignment notifications for the representative's company.
 */
export async function listMyCompanyPlacementNotifications(
  user: AuthenticatedUser,
  query: ListCompanyNotificationsQueryDTO
): Promise<{
  items: CompanyPlacementNotificationItem[];
  unreadCount: number;
  pagination: PaginationMeta;
}> {
  const companyId = requireRepCompanyId(user);
  const where: Prisma.CompanyPlacementNotificationWhereInput = {
    companyId,
    ...(query.unreadOnly ? { isRead: false } : {}),
  };

  const skip = (query.page - 1) * query.limit;
  const [records, totalItems, unreadCount] = await prisma.$transaction([
    prisma.companyPlacementNotification.findMany({
      where,
      skip,
      take: query.limit,
      orderBy: { createdAt: 'desc' },
      include: {
        student: {
          select: {
            name: true,
            studentProfile: {
              select: {
                studentId: true,
                firstName: true,
                middleName: true,
                lastName: true,
              },
            },
          },
        },
      },
    }),
    prisma.companyPlacementNotification.count({ where }),
    prisma.companyPlacementNotification.count({
      where: { companyId, isRead: false },
    }),
  ]);

  return {
    items: records.map(mapNotificationItem),
    unreadCount,
    pagination: buildPagination(query.page, query.limit, totalItems),
  };
}

/**
 * FR-04.4: Mark a single assignment notification as read (ownership enforced).
 */
export async function markCompanyPlacementNotificationRead(
  user: AuthenticatedUser,
  notificationId: string
): Promise<CompanyPlacementNotificationItem> {
  const companyId = requireRepCompanyId(user);
  const existing = await prisma.companyPlacementNotification.findUnique({
    where: { id: notificationId },
    include: {
      student: {
        select: {
          name: true,
          studentProfile: {
            select: {
              studentId: true,
              firstName: true,
              middleName: true,
              lastName: true,
            },
          },
        },
      },
    },
  });

  if (!existing) {
    throw new AppError('Notification not found.', 404, 'NOT_FOUND');
  }

  if (existing.companyId !== companyId) {
    throw new AppError(
      'You do not have permission to update another company notification.',
      403,
      'FORBIDDEN'
    );
  }

  if (existing.isRead) {
    return mapNotificationItem(existing);
  }

  const updated = await prisma.companyPlacementNotification.update({
    where: { id: notificationId },
    data: {
      isRead: true,
      readAt: new Date(),
      readById: user.id,
    },
    include: {
      student: {
        select: {
          name: true,
          studentProfile: {
            select: {
              studentId: true,
              firstName: true,
              middleName: true,
              lastName: true,
            },
          },
        },
      },
    },
  });

  return mapNotificationItem(updated);
}

/**
 * FR-04.4: Mark all assignment notifications for the representative's company as read.
 */
export async function markAllCompanyPlacementNotificationsRead(
  user: AuthenticatedUser
): Promise<{ updatedCount: number }> {
  const companyId = requireRepCompanyId(user);
  const result = await prisma.companyPlacementNotification.updateMany({
    where: { companyId, isRead: false },
    data: {
      isRead: true,
      readAt: new Date(),
      readById: user.id,
    },
  });

  return { updatedCount: result.count };
}
