import type { Prisma } from '@prisma/client';
import { prisma } from '../../../config/prisma';
import { AppError } from '../../../shared/utils/AppError';
import type {
  DepartmentHeadAppealDTO,
  DepartmentHeadAppealEvidenceDTO,
  DepartmentHeadAppealListResultDTO,
  DepartmentHeadAppealsOverviewDTO,
  DepartmentHeadAppealsSummaryDTO,
} from '../types/appeals.types';
import type {
  DepartmentHeadAppealListQueryDTO,
  UpdateAppealReviewDTO,
} from '../validations/appeals.validation';
import { canTransitionAppealStatus } from './appeal-review-lifecycle';

const appealInclude = {
  student: {
    select: {
      id: true,
      name: true,
      email: true,
      identifier: true,
      studentProfile: {
        select: {
          studentId: true,
          department: true,
          batch: true,
          program: true,
        },
      },
    },
  },
  reviewedBy: {
    select: {
      id: true,
      name: true,
    },
  },
} satisfies Prisma.AppealInclude;

type AppealWithRelations = Prisma.AppealGetPayload<{
  include: typeof appealInclude;
}>;

function mapAppeal(appeal: AppealWithRelations): DepartmentHeadAppealDTO {
  return {
    id: appeal.id,
    studentId: appeal.studentId,
    student: appeal.student,
    category: appeal.category,
    subject: appeal.subject,
    description: appeal.description,
    evidenceFileId: appeal.evidenceFileId,
    evidenceFileName: appeal.evidenceFileName,
    evidenceMimeType: appeal.evidenceMimeType,
    evidenceSizeBytes: appeal.evidenceSizeBytes,
    evidenceDownloadUrl:
      appeal.evidenceFileId || appeal.evidenceUrl
        ? `/api/department-head/appeals/${encodeURIComponent(appeal.id)}/evidence`
        : null,
    status: appeal.status,
    resolutionNote: appeal.resolutionNote,
    reviewedById: appeal.reviewedById,
    reviewedBy: appeal.reviewedBy,
    resolvedAt: appeal.resolvedAt?.toISOString() ?? null,
    createdAt: appeal.createdAt.toISOString(),
    updatedAt: appeal.updatedAt.toISOString(),
  };
}

async function getAppealsSummary(): Promise<DepartmentHeadAppealsSummaryDTO> {
  const groupedCounts = await prisma.appeal.groupBy({
    by: ['status'],
    _count: { _all: true },
  });
  const counts = new Map(
    groupedCounts.map((entry) => [entry.status, entry._count._all])
  );

  return {
    total: groupedCounts.reduce((total, entry) => total + entry._count._all, 0),
    open: counts.get('OPEN') ?? 0,
    underReview: counts.get('UNDER_REVIEW') ?? 0,
    resolved: counts.get('RESOLVED') ?? 0,
    dismissed: counts.get('DISMISSED') ?? 0,
  };
}

function buildAppealWhere(
  query: Pick<DepartmentHeadAppealListQueryDTO, 'status' | 'category' | 'search'>
): Prisma.AppealWhereInput {
  const search = query.search?.trim();
  return {
    ...(query.status ? { status: query.status } : {}),
    ...(query.category ? { category: query.category } : {}),
    ...(search
      ? {
          OR: [
            { subject: { contains: search, mode: 'insensitive' } },
            {
              student: {
                is: {
                  OR: [
                    { name: { contains: search, mode: 'insensitive' } },
                    { identifier: { contains: search, mode: 'insensitive' } },
                    {
                      studentProfile: {
                        is: {
                          studentId: { contains: search, mode: 'insensitive' },
                        },
                      },
                    },
                  ],
                },
              },
            },
          ],
        }
      : {}),
  };
}

export async function listDepartmentHeadAppeals(
  query: DepartmentHeadAppealListQueryDTO
): Promise<DepartmentHeadAppealListResultDTO> {
  const where = buildAppealWhere(query);
  const [records, totalItems, summary] = await Promise.all([
    prisma.appeal.findMany({
      where,
      include: appealInclude,
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.appeal.count({ where }),
    getAppealsSummary(),
  ]);
  const totalPages = Math.max(1, Math.ceil(totalItems / query.limit));

  return {
    items: records.map(mapAppeal),
    pagination: {
      page: query.page,
      limit: query.limit,
      totalItems,
      totalPages,
      hasNextPage: query.page < totalPages,
      hasPrevPage: query.page > 1,
    },
    summary,
  };
}

export async function getDepartmentHeadAppealsOverview(): Promise<DepartmentHeadAppealsOverviewDTO> {
  const [summary, pending] = await Promise.all([
    getAppealsSummary(),
    prisma.appeal.findMany({
      where: { status: { in: ['OPEN', 'UNDER_REVIEW'] } },
      include: appealInclude,
      orderBy: [{ createdAt: 'desc' }],
      take: 3,
    }),
  ]);

  return {
    summary,
    latestPending: pending.map(mapAppeal),
  };
}

export async function getDepartmentHeadAppealById(
  appealId: string
): Promise<DepartmentHeadAppealDTO> {
  const appeal = await prisma.appeal.findUnique({
    where: { id: appealId },
    include: appealInclude,
  });
  if (!appeal) {
    throw new AppError('Appeal record not found.', 404, 'NOT_FOUND');
  }

  return mapAppeal(appeal);
}

export async function getDepartmentHeadAppealEvidence(
  appealId: string
): Promise<DepartmentHeadAppealEvidenceDTO> {
  const appeal = await prisma.appeal.findUnique({
    where: { id: appealId },
    include: { evidenceFile: true },
  });
  if (!appeal || !appeal.evidenceFile) {
    throw new AppError('Appeal evidence file not found.', 404, 'NOT_FOUND');
  }

  return {
    originalName: appeal.evidenceFile.originalName,
    mimeType: appeal.evidenceFile.mimeType,
    content: Buffer.from(appeal.evidenceFile.content),
  };
}

export async function reviewDepartmentHeadAppeal(
  reviewerId: string,
  appealId: string,
  payload: UpdateAppealReviewDTO
): Promise<DepartmentHeadAppealDTO> {
  const existing = await prisma.appeal.findUnique({
    where: { id: appealId },
    select: { id: true, status: true, resolutionNote: true },
  });
  if (!existing) {
    throw new AppError('Appeal record not found.', 404, 'NOT_FOUND');
  }
  if (!canTransitionAppealStatus(existing.status, payload.status)) {
    throw new AppError(
      `Appeals in ${existing.status} status cannot be moved to ${payload.status}.`,
      409,
      'CONFLICT'
    );
  }

  const isFinal = payload.status === 'RESOLVED' || payload.status === 'DISMISSED';
  const updated = await prisma.appeal.update({
    where: { id: existing.id },
    data: {
      status: payload.status,
      reviewedById: reviewerId,
      resolutionNote: payload.resolutionNote ?? existing.resolutionNote,
      resolvedAt: isFinal ? new Date() : null,
    },
    include: appealInclude,
  });

  return mapAppeal(updated);
}
