import type { Prisma } from '@prisma/client';
import { prisma } from '../../../config/prisma';
import type { AuthenticatedUser } from '../../../shared/types/express';
import { AppError } from '../../../shared/utils/AppError';
import type {
  StudentAppealDTO,
  UploadedAppealEvidenceDTO,
} from '../types';
import {
  APPEAL_EVIDENCE_DOCUMENT_POLICY,
  MAX_APPEAL_EVIDENCE_BYTES,
  resolveValidatedDocumentMetadata,
} from '../utils/file-upload';
import type {
  AppealListQueryDTO,
  CreateAppealDTO,
  UpdateAppealDTO,
} from '../validations/appeal.validation';

const EVIDENCE_URL_PREFIX = '/api/student/appeals/evidence/';

const appealInclude = {
  reviewedBy: {
    select: {
      id: true,
      name: true,
    },
  },
} satisfies Prisma.AppealInclude;

type AppealWithReviewer = Prisma.AppealGetPayload<{
  include: typeof appealInclude;
}>;

function mapAppealToDTO(appeal: AppealWithReviewer): StudentAppealDTO {
  return {
    id: appeal.id,
    studentId: appeal.studentId,
    category: appeal.category,
    subject: appeal.subject,
    description: appeal.description,
    evidenceUrl: appeal.evidenceUrl,
    evidenceFileName: appeal.evidenceFileName,
    evidenceMimeType: appeal.evidenceMimeType,
    evidenceSizeBytes: appeal.evidenceSizeBytes,
    status: appeal.status,
    resolutionNote: appeal.resolutionNote,
    reviewedById: appeal.reviewedById,
    reviewerName: appeal.reviewedBy?.name ?? null,
    resolvedAt: appeal.resolvedAt ? appeal.resolvedAt.toISOString() : null,
    canModify: appeal.status === 'OPEN',
    createdAt: appeal.createdAt.toISOString(),
    updatedAt: appeal.updatedAt.toISOString(),
  };
}

async function resolveOwnedEvidenceMetadata(
  studentId: string,
  evidenceUrl: string
): Promise<{
  fileId: string;
  url: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}> {
  if (!evidenceUrl.startsWith(EVIDENCE_URL_PREFIX)) {
    throw new AppError(
      'Evidence URL must reference an uploaded appeal supporting document.',
      400,
      'VALIDATION_ERROR'
    );
  }

  const fileId = evidenceUrl.slice(EVIDENCE_URL_PREFIX.length);
  const file = await prisma.appealEvidenceFile.findUnique({
    where: { id: fileId },
    select: {
      id: true,
      studentId: true,
      originalName: true,
      mimeType: true,
      sizeBytes: true,
    },
  });

  if (!file) {
    throw new AppError(
      'Referenced appeal supporting evidence file was not found.',
      404,
      'NOT_FOUND'
    );
  }

  if (file.studentId !== studentId) {
    throw new AppError(
      'You are not authorized to attach another student’s evidence file.',
      403,
      'FORBIDDEN'
    );
  }

  return {
    fileId: file.id,
    url: `${EVIDENCE_URL_PREFIX}${file.id}`,
    fileName: file.originalName,
    mimeType: file.mimeType,
    sizeBytes: file.sizeBytes,
  };
}

export async function saveAppealEvidenceFile(
  studentId: string,
  rawFileName: string,
  contentTypeHeader: string,
  fileBuffer: Buffer
): Promise<UploadedAppealEvidenceDTO> {
  const { originalName, mimeType } = resolveValidatedDocumentMetadata(
    rawFileName,
    contentTypeHeader,
    fileBuffer.byteLength,
    'supporting evidence',
    MAX_APPEAL_EVIDENCE_BYTES,
    APPEAL_EVIDENCE_DOCUMENT_POLICY
  );

  const created = await prisma.appealEvidenceFile.create({
    data: {
      studentId,
      originalName,
      mimeType,
      sizeBytes: fileBuffer.byteLength,
      content: Uint8Array.from(fileBuffer),
    },
  });

  return {
    fileId: created.id,
    fileUrl: `${EVIDENCE_URL_PREFIX}${created.id}`,
    originalName: created.originalName,
    mimeType: created.mimeType,
    sizeBytes: created.sizeBytes,
  };
}

export async function getAppealEvidenceFileForStudent(
  studentId: string,
  fileId: string
): Promise<{
  originalName: string;
  mimeType: string;
  content: Buffer;
}> {
  const file = await prisma.appealEvidenceFile.findUnique({
    where: { id: fileId },
  });

  if (!file) {
    throw new AppError('Appeal evidence file not found.', 404, 'NOT_FOUND');
  }

  if (file.studentId !== studentId) {
    throw new AppError(
      'You are not authorized to access another student’s appeal evidence.',
      403,
      'FORBIDDEN'
    );
  }

  return {
    originalName: file.originalName,
    mimeType: file.mimeType,
    content: Buffer.from(file.content),
  };
}

export async function submitStudentAppeal(
  user: AuthenticatedUser,
  payload: CreateAppealDTO
): Promise<StudentAppealDTO> {
  const evidence = payload.evidenceUrl
    ? await resolveOwnedEvidenceMetadata(user.id, payload.evidenceUrl)
    : null;

  const created = await prisma.appeal.create({
    data: {
      studentId: user.id,
      evidenceFileId: evidence?.fileId ?? null,
      category: payload.category,
      subject: payload.subject,
      description: payload.description,
      evidenceUrl: evidence?.url ?? null,
      evidenceFileName: evidence?.fileName ?? null,
      evidenceMimeType: evidence?.mimeType ?? null,
      evidenceSizeBytes: evidence?.sizeBytes ?? null,
      status: 'OPEN',
    },
    include: appealInclude,
  });

  return mapAppealToDTO(created);
}

export async function listStudentAppeals(
  studentId: string,
  filter: AppealListQueryDTO = {}
): Promise<StudentAppealDTO[]> {
  const appeals = await prisma.appeal.findMany({
    where: {
      studentId,
      ...(filter.status ? { status: filter.status } : {}),
      ...(filter.category ? { category: filter.category } : {}),
    },
    include: appealInclude,
    orderBy: [{ createdAt: 'desc' }],
  });

  return appeals.map(mapAppealToDTO);
}

export async function getStudentAppealById(
  studentId: string,
  appealId: string
): Promise<StudentAppealDTO> {
  const appeal = await prisma.appeal.findUnique({
    where: { id: appealId },
    include: appealInclude,
  });

  if (!appeal) {
    throw new AppError('Appeal record not found.', 404, 'NOT_FOUND');
  }

  if (appeal.studentId !== studentId) {
    throw new AppError(
      'You are not authorized to access another student’s appeal.',
      403,
      'FORBIDDEN'
    );
  }

  return mapAppealToDTO(appeal);
}

export async function updateStudentAppeal(
  studentId: string,
  appealId: string,
  payload: UpdateAppealDTO
): Promise<StudentAppealDTO> {
  const existing = await prisma.appeal.findUnique({
    where: { id: appealId },
    select: {
      id: true,
      studentId: true,
      status: true,
    },
  });

  if (!existing) {
    throw new AppError('Appeal record not found.', 404, 'NOT_FOUND');
  }

  if (existing.studentId !== studentId) {
    throw new AppError(
      'You are not authorized to modify another student’s appeal.',
      403,
      'FORBIDDEN'
    );
  }

  if (existing.status !== 'OPEN') {
    throw new AppError(
      `Appeals in ${existing.status} status cannot be modified. Only OPEN appeals can be edited.`,
      409,
      'CONFLICT'
    );
  }

  let evidenceUpdate:
    | Record<string, never>
    | {
        evidenceFileId: string | null;
        evidenceUrl: string | null;
        evidenceFileName: string | null;
        evidenceMimeType: string | null;
        evidenceSizeBytes: number | null;
      } = {};

  if (payload.evidenceUrl === null) {
    evidenceUpdate = {
      evidenceFileId: null,
      evidenceUrl: null,
      evidenceFileName: null,
      evidenceMimeType: null,
      evidenceSizeBytes: null,
    };
  } else if (payload.evidenceUrl !== undefined) {
    const evidence = await resolveOwnedEvidenceMetadata(
      studentId,
      payload.evidenceUrl
    );
    evidenceUpdate = {
      evidenceFileId: evidence.fileId,
      evidenceUrl: evidence.url,
      evidenceFileName: evidence.fileName,
      evidenceMimeType: evidence.mimeType,
      evidenceSizeBytes: evidence.sizeBytes,
    };
  }

  const updated = await prisma.appeal.update({
    where: { id: existing.id },
    data: {
      ...(payload.category !== undefined ? { category: payload.category } : {}),
      ...(payload.subject !== undefined ? { subject: payload.subject } : {}),
      ...(payload.description !== undefined
        ? { description: payload.description }
        : {}),
      ...evidenceUpdate,
    },
    include: appealInclude,
  });

  return mapAppealToDTO(updated);
}

export async function deleteStudentAppeal(
  studentId: string,
  appealId: string
): Promise<{ id: string }> {
  const existing = await prisma.appeal.findUnique({
    where: { id: appealId },
    select: {
      id: true,
      studentId: true,
      status: true,
    },
  });

  if (!existing) {
    throw new AppError('Appeal record not found.', 404, 'NOT_FOUND');
  }

  if (existing.studentId !== studentId) {
    throw new AppError(
      'You are not authorized to delete another student’s appeal.',
      403,
      'FORBIDDEN'
    );
  }

  if (existing.status !== 'OPEN') {
    throw new AppError(
      `Appeals in ${existing.status} status cannot be deleted. Only OPEN appeals can be removed.`,
      409,
      'CONFLICT'
    );
  }

  await prisma.appeal.delete({
    where: { id: existing.id },
  });

  return { id: existing.id };
}
