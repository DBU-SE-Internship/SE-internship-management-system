import fs from 'node:fs/promises';
import path from 'node:path';
import type { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import type { AuthenticatedUser } from '../../shared/types/express';
import { AppError } from '../../shared/utils/AppError';
import { buildRecommendationLetterPdf } from './recommendations.pdf';
import type {
  CompanyRecommendationTemplateDTO,
  EligibleRecommendationStudentDTO,
  IssuedRecommendationLetterDTO,
  RecommendationAssetKind,
  RecommendationAutoPopulatedData,
  RecommendationFieldLayout,
  RecommendationWorkspaceDTO,
  StudentRecommendationLetterSummaryDTO,
} from './recommendations.types';
import {
  DEFAULT_RECOMMENDATION_FIELD_LAYOUT,
  recommendationFieldLayoutSchema,
  type IssueRecommendationLetterDTO,
  type UpdateRecommendationTemplateDTO,
} from './recommendations.validation';

const MAX_TEMPLATE_BYTES = 10 * 1024 * 1024;
const MAX_IMAGE_ASSET_BYTES = 5 * 1024 * 1024;
const UPLOADS_ROOT = path.resolve(process.cwd(), 'uploads', 'recommendations');

const EXTENSION_BY_MIME: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'application/pdf': '.pdf',
};

function requireRepCompanyId(user: AuthenticatedUser): string {
  if (!user.companyId) {
    throw new AppError(
      'Your account is not associated with any company.',
      403,
      'FORBIDDEN'
    );
  }
  return user.companyId;
}

function parseStoredLayout(raw: Prisma.JsonValue | null | undefined): RecommendationFieldLayout {
  const parsed = recommendationFieldLayoutSchema.safeParse(raw);
  return parsed.success ? parsed.data : DEFAULT_RECOMMENDATION_FIELD_LAYOUT;
}

function resolveUploadsSubpath(relativePath: string | null | undefined): string | null {
  if (!relativePath) return null;
  const resolved = path.resolve(UPLOADS_ROOT, relativePath);
  if (!resolved.startsWith(UPLOADS_ROOT + path.sep)) {
    return null;
  }
  return resolved;
}

async function readUploadBuffer(relativePath: string | null | undefined): Promise<Buffer | null> {
  const resolved = resolveUploadsSubpath(relativePath);
  if (!resolved) return null;
  try {
    return await fs.readFile(resolved);
  } catch {
    return null;
  }
}

async function removeFileQuietly(relativePath: string | null | undefined): Promise<void> {
  const resolved = resolveUploadsSubpath(relativePath);
  if (!resolved) return;
  try {
    await fs.unlink(resolved);
  } catch {
    // Ignore missing cleanup files
  }
}

function detectFileSignatureMime(buffer: Buffer): string | null {
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'image/png';
  }
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return 'image/jpeg';
  }
  if (buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-') {
    return 'application/pdf';
  }
  return null;
}

function validateRecommendationAssetBuffer(
  assetKind: RecommendationAssetKind,
  rawFileName: string,
  contentTypeHeader: string,
  buffer: Buffer
): {
  sanitizedFileName: string;
  mimeType: string;
  extension: string;
} {
  if (!buffer || buffer.length === 0) {
    throw new AppError('Uploaded file is empty.', 400, 'VALIDATION_ERROR');
  }

  const maxBytes =
    assetKind === 'template' ? MAX_TEMPLATE_BYTES : MAX_IMAGE_ASSET_BYTES;
  if (buffer.length > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    throw new AppError(
      `File exceeds maximum allowed size of ${maxMb} MB.`,
      413,
      'PAYLOAD_TOO_LARGE'
    );
  }

  const detectedMime = detectFileSignatureMime(buffer);
  const declaredMime = contentTypeHeader.split(';')[0]?.trim().toLowerCase() ?? '';
  const allowedMimes =
    assetKind === 'template'
      ? new Set(['image/png', 'image/jpeg', 'application/pdf'])
      : new Set(['image/png', 'image/jpeg']);

  const normalizedDeclared =
    declaredMime === 'image/jpg' ? 'image/jpeg' : declaredMime;

  if (!detectedMime || !allowedMimes.has(detectedMime)) {
    throw new AppError(
      assetKind === 'template'
        ? 'Recommendation letter template must be a valid PNG, JPG, or PDF file.'
        : 'Company logo and signature must be valid PNG or JPG images.',
      400,
      'INVALID_FILE_TYPE'
    );
  }

  if (
    normalizedDeclared &&
    normalizedDeclared !== 'application/octet-stream' &&
    normalizedDeclared !== detectedMime
  ) {
    throw new AppError(
      'Uploaded file content does not match its declared MIME type.',
      400,
      'INVALID_FILE_TYPE'
    );
  }

  const baseName = path
    .basename(rawFileName || `${assetKind}${EXTENSION_BY_MIME[detectedMime]}`)
    .replace(/[\r\n"\\]/g, '_')
    .trim();

  return {
    sanitizedFileName: baseName || `${assetKind}${EXTENSION_BY_MIME[detectedMime]}`,
    mimeType: detectedMime,
    extension: EXTENSION_BY_MIME[detectedMime],
  };
}

function mapTemplateDto(
  companyId: string,
  record: {
    id: string;
    templateFilePath: string | null;
    templateFileName: string | null;
    templateMimeType: string | null;
    logoFilePath: string | null;
    logoFileName: string | null;
    logoMimeType: string | null;
    signatureFilePath: string | null;
    signatureFileName: string | null;
    signatureMimeType: string | null;
    signerName: string | null;
    signerTitle: string | null;
    defaultRecommendation: string;
    fieldLayout: Prisma.JsonValue;
    updatedAt: Date;
  } | null
): CompanyRecommendationTemplateDTO {
  const versionTag = record ? `?v=${record.updatedAt.getTime()}` : '';
  return {
    id: record?.id ?? null,
    companyId,
    hasTemplateFile: Boolean(record?.templateFilePath),
    templateFileName: record?.templateFileName ?? null,
    templateMimeType: record?.templateMimeType ?? null,
    templateAssetUrl: record?.templateFilePath
      ? `/api/companies/me/recommendations/assets/template${versionTag}`
      : null,
    hasLogoFile: Boolean(record?.logoFilePath),
    logoFileName: record?.logoFileName ?? null,
    logoMimeType: record?.logoMimeType ?? null,
    logoAssetUrl: record?.logoFilePath
      ? `/api/companies/me/recommendations/assets/logo${versionTag}`
      : null,
    hasSignatureFile: Boolean(record?.signatureFilePath),
    signatureFileName: record?.signatureFileName ?? null,
    signatureMimeType: record?.signatureMimeType ?? null,
    signatureAssetUrl: record?.signatureFilePath
      ? `/api/companies/me/recommendations/assets/signature${versionTag}`
      : null,
    signerName: record?.signerName ?? null,
    signerTitle: record?.signerTitle ?? null,
    defaultRecommendation: record?.defaultRecommendation ?? '',
    fieldLayout: parseStoredLayout(record?.fieldLayout),
    updatedAt: record?.updatedAt.toISOString() ?? null,
  };
}

function mapIssuedLetterDto(
  record: {
    id: string;
    placementId: string;
    companyId: string;
    studentId: string;
    studentName: string;
    studentIdentifier: string | null;
    companyName: string;
    internshipDetails: string;
    performanceSummary: string;
    recommendationStatement: string;
    issueDateText: string;
    signerName: string | null;
    signerTitle: string | null;
    templateFilePath: string | null;
    templateMimeType: string | null;
    logoFilePath: string | null;
    signatureFilePath: string | null;
    fieldLayout: Prisma.JsonValue;
    issuedAt: Date;
    updatedAt: Date;
  }
): IssuedRecommendationLetterDTO {
  const v = `?v=${record.updatedAt.getTime()}`;
  return {
    id: record.id,
    placementId: record.placementId,
    companyId: record.companyId,
    studentId: record.studentId,
    studentName: record.studentName,
    studentIdentifier: record.studentIdentifier,
    companyName: record.companyName,
    internshipDetails: record.internshipDetails,
    performanceSummary: record.performanceSummary,
    recommendationStatement: record.recommendationStatement,
    issueDateText: record.issueDateText,
    signerName: record.signerName,
    signerTitle: record.signerTitle,
    templateMimeType: record.templateMimeType,
    hasTemplateFile: Boolean(record.templateFilePath),
    templateAssetUrl: record.templateFilePath
      ? `/api/companies/me/recommendations/${encodeURIComponent(record.placementId)}/assets/template${v}`
      : null,
    hasLogoFile: Boolean(record.logoFilePath),
    logoAssetUrl: record.logoFilePath
      ? `/api/companies/me/recommendations/${encodeURIComponent(record.placementId)}/assets/logo${v}`
      : null,
    hasSignatureFile: Boolean(record.signatureFilePath),
    signatureAssetUrl: record.signatureFilePath
      ? `/api/companies/me/recommendations/${encodeURIComponent(record.placementId)}/assets/signature${v}`
      : null,
    downloadUrl: `/api/companies/me/recommendations/${encodeURIComponent(record.placementId)}/download`,
    fieldLayout: parseStoredLayout(record.fieldLayout),
    issuedAt: record.issuedAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

function formatPersonName(
  fallbackName: string,
  profile: {
    firstName: string;
    middleName: string | null;
    lastName: string;
  } | null
): string {
  if (!profile) return fallbackName;
  return [profile.firstName, profile.middleName, profile.lastName]
    .filter(Boolean)
    .join(' ');
}

function formatDateShort(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function formatReadableUtcDate(date: Date): string {
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function resolveRecommendationPlaceholders(
  text: string,
  context: {
    studentName: string;
    studentIdentifier: string | null;
    department: string | null;
    companyName: string;
    startDate: Date;
    endDate: Date;
    academicYear: string;
    assignedTechnicalArea: string;
    supervisorName: string | null;
    evaluationPercentage: number | null;
    issueDateText: string;
    signerName: string | null;
    signerTitle: string | null;
  }
): string {
  if (!text || !text.includes('{{')) {
    return text;
  }

  const startDateText = formatReadableUtcDate(context.startDate);
  const endDateText = formatReadableUtcDate(context.endDate);
  const scoreText =
    context.evaluationPercentage !== null
      ? `${context.evaluationPercentage.toFixed(1)}%`
      : 'Completed';

  const lookup: Record<string, string> = {
    'student.full_name': context.studentName,
    'student.fullname': context.studentName,
    'student.name': context.studentName,
    'student.id': context.studentIdentifier?.trim() || 'ID pending',
    'student.identifier': context.studentIdentifier?.trim() || 'ID pending',
    'student.student_id': context.studentIdentifier?.trim() || 'ID pending',
    'student.department': context.department?.trim() || 'Software Engineering',
    'company.name': context.companyName,
    'internship.start_date': startDateText,
    'internship.startdate': startDateText,
    'internship.end_date': endDateText,
    'internship.enddate': endDateText,
    'internship.technical_area': context.assignedTechnicalArea,
    'internship.area': context.assignedTechnicalArea,
    'internship.role': context.assignedTechnicalArea,
    'internship.academic_year': context.academicYear,
    'internship.academicyear': context.academicYear,
    'supervisor.name': context.supervisorName?.trim() || 'Industry Supervisor',
    'evaluation.score': scoreText,
    'evaluation.percentage': scoreText,
    'issue.date': context.issueDateText,
    'issue.date_text': context.issueDateText,
    'signer.name': context.signerName?.trim() || '',
    'signer.title': context.signerTitle?.trim() || '',
  };

  return text.replace(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g, (match, rawKey) => {
    const key = String(rawKey).toLowerCase();
    return Object.prototype.hasOwnProperty.call(lookup, key)
      ? lookup[key]
      : match;
  });
}

function buildDefaultAutoPopulatedData(params: {
  studentName: string;
  studentIdentifier: string | null;
  department: string | null;
  companyName: string;
  academicYear: string;
  assignedTechnicalArea: string;
  startDate: Date;
  endDate: Date;
  supervisorName: string | null;
  evaluationPercentage: number | null;
  evaluationComment: string | null;
  finalReportSummary: string | null;
  finalReportStrengths: string | null;
  finalReportRecommendation: string | null;
  template: CompanyRecommendationTemplateDTO;
}): RecommendationAutoPopulatedData {
  const issueDateText = formatDateShort(new Date());
  const placeholderContext = {
    studentName: params.studentName,
    studentIdentifier: params.studentIdentifier,
    department: params.department,
    companyName: params.companyName,
    startDate: params.startDate,
    endDate: params.endDate,
    academicYear: params.academicYear,
    assignedTechnicalArea: params.assignedTechnicalArea,
    supervisorName: params.supervisorName,
    evaluationPercentage: params.evaluationPercentage,
    issueDateText,
    signerName: params.template.signerName,
    signerTitle: params.template.signerTitle,
  };

  const internshipDetails = [
    `Internship Role / Area: ${params.assignedTechnicalArea}`,
    `Duration: ${formatDateShort(params.startDate)} to ${formatDateShort(params.endDate)} (${params.academicYear})`,
    ...(params.supervisorName
      ? [`Industry Supervisor: ${params.supervisorName}`]
      : []),
  ].join('\n');

  const perfParts: string[] = [];
  if (params.evaluationPercentage !== null) {
    perfParts.push(
      `Supervisor Performance Score: ${params.evaluationPercentage.toFixed(1)}%`
    );
  }
  if (params.finalReportStrengths?.trim()) {
    perfParts.push(`Key Strengths: ${params.finalReportStrengths.trim()}`);
  }
  if (params.finalReportSummary?.trim()) {
    perfParts.push(params.finalReportSummary.trim());
  } else if (params.evaluationComment?.trim()) {
    perfParts.push(params.evaluationComment.trim());
  }
  if (perfParts.length === 0) {
    perfParts.push(
      `Successfully completed all assigned workplace internship duties in ${params.assignedTechnicalArea}.`
    );
  }

  const rawDefaultStatement =
    params.template.defaultRecommendation.trim() ||
    params.finalReportRecommendation?.trim() ||
    `We are pleased to recommend ${params.studentName}, who successfully completed an internship program at ${params.companyName} from ${formatReadableUtcDate(params.startDate)} to ${formatReadableUtcDate(params.endDate)}.`;

  return {
    studentName: params.studentName,
    studentIdentifier: params.studentIdentifier,
    department: params.department,
    companyName: params.companyName,
    academicYear: params.academicYear,
    assignedTechnicalArea: params.assignedTechnicalArea,
    internshipDetails,
    performanceSummary: perfParts.join('\n'),
    recommendationStatement: resolveRecommendationPlaceholders(
      rawDefaultStatement,
      placeholderContext
    ),
    issueDateText,
    signerName: params.template.signerName ?? '',
    signerTitle: params.template.signerTitle ?? '',
    supervisorName: params.supervisorName,
    evaluationPercentage: params.evaluationPercentage,
  };
}

export async function getMyCompanyRecommendationTemplate(
  user: AuthenticatedUser
): Promise<CompanyRecommendationTemplateDTO> {
  const companyId = requireRepCompanyId(user);
  const existing = await prisma.companyRecommendationTemplate.findUnique({
    where: { companyId },
  });
  return mapTemplateDto(companyId, existing);
}

async function removeAssetFileIfUnreferenced(
  assetKind: RecommendationAssetKind,
  filePath: string
): Promise<void> {
  const where =
    assetKind === 'template'
      ? { templateFilePath: filePath }
      : assetKind === 'logo'
        ? { logoFilePath: filePath }
        : { signatureFilePath: filePath };

  const refCount = await prisma.issuedRecommendationLetter.count({ where });
  if (refCount === 0) {
    await removeFileQuietly(filePath);
  }
}

export async function removeMyCompanyRecommendationAsset(
  user: AuthenticatedUser,
  assetKind: RecommendationAssetKind
): Promise<CompanyRecommendationTemplateDTO> {
  const companyId = requireRepCompanyId(user);
  const existing = await prisma.companyRecommendationTemplate.findUnique({
    where: { companyId },
  });

  const oldPath =
    assetKind === 'template'
      ? existing?.templateFilePath
      : assetKind === 'logo'
        ? existing?.logoFilePath
        : existing?.signatureFilePath;

  if (!existing || !oldPath) {
    return mapTemplateDto(companyId, existing);
  }

  const clearFields =
    assetKind === 'template'
      ? {
          templateFilePath: null,
          templateFileName: null,
          templateMimeType: null,
        }
      : assetKind === 'logo'
        ? {
            logoFilePath: null,
            logoFileName: null,
            logoMimeType: null,
          }
        : {
            signatureFilePath: null,
            signatureFileName: null,
            signatureMimeType: null,
          };

  const saved = await prisma.$transaction(async (tx) => {
    const template = await tx.companyRecommendationTemplate.update({
      where: { companyId },
      data: {
        updatedById: user.id,
        ...clearFields,
      },
    });

    await tx.companyAuditLog.create({
      data: {
        companyId,
        actorId: user.id,
        action: 'PROFILE_UPDATED',
        changedFields: [`recommendation_${assetKind}`],
        note: `Removed company recommendation ${assetKind}.`,
      },
    });

    return template;
  });

  await removeAssetFileIfUnreferenced(assetKind, oldPath);

  return mapTemplateDto(companyId, saved);
}

export async function uploadMyCompanyRecommendationAsset(
  user: AuthenticatedUser,
  assetKind: RecommendationAssetKind,
  rawFileName: string,
  contentTypeHeader: string,
  buffer: Buffer
): Promise<CompanyRecommendationTemplateDTO> {
  const companyId = requireRepCompanyId(user);
  const validated = validateRecommendationAssetBuffer(
    assetKind,
    rawFileName,
    contentTypeHeader,
    buffer
  );

  const companyDir = path.join(UPLOADS_ROOT, companyId);
  await fs.mkdir(companyDir, { recursive: true });

  const relativePath = path.join(
    companyId,
    `${assetKind}-${Date.now()}${validated.extension}`
  );
  const absolutePath = path.join(UPLOADS_ROOT, relativePath);
  await fs.writeFile(absolutePath, buffer);

  const existing = await prisma.companyRecommendationTemplate.findUnique({
    where: { companyId },
  });

  const oldPath =
    assetKind === 'template'
      ? existing?.templateFilePath
      : assetKind === 'logo'
        ? existing?.logoFilePath
        : existing?.signatureFilePath;

  const updateFields =
    assetKind === 'template'
      ? {
          templateFilePath: relativePath,
          templateFileName: validated.sanitizedFileName,
          templateMimeType: validated.mimeType,
        }
      : assetKind === 'logo'
        ? {
            logoFilePath: relativePath,
            logoFileName: validated.sanitizedFileName,
            logoMimeType: validated.mimeType,
          }
        : {
            signatureFilePath: relativePath,
            signatureFileName: validated.sanitizedFileName,
            signatureMimeType: validated.mimeType,
          };

  const saved = await prisma.$transaction(async (tx) => {
    const template = await tx.companyRecommendationTemplate.upsert({
      where: { companyId },
      create: {
        companyId,
        fieldLayout: DEFAULT_RECOMMENDATION_FIELD_LAYOUT as unknown as Prisma.InputJsonValue,
        updatedById: user.id,
        ...updateFields,
      },
      update: {
        updatedById: user.id,
        ...updateFields,
      },
    });

    await tx.companyAuditLog.create({
      data: {
        companyId,
        actorId: user.id,
        action: 'PROFILE_UPDATED',
        changedFields: [`recommendation_${assetKind}`],
        note: `Uploaded company recommendation ${assetKind} (${validated.sanitizedFileName}).`,
      },
    });

    return template;
  });

  if (oldPath && oldPath !== relativePath) {
    await removeAssetFileIfUnreferenced(assetKind, oldPath);
  }

  return mapTemplateDto(companyId, saved);
}

export async function updateMyCompanyRecommendationTemplate(
  user: AuthenticatedUser,
  dto: UpdateRecommendationTemplateDTO
): Promise<CompanyRecommendationTemplateDTO> {
  const companyId = requireRepCompanyId(user);
  const existing = await prisma.companyRecommendationTemplate.findUnique({
    where: { companyId },
  });

  const saved = await prisma.$transaction(async (tx) => {
    const template = await tx.companyRecommendationTemplate.upsert({
      where: { companyId },
      create: {
        companyId,
        signerName: dto.signerName ?? null,
        signerTitle: dto.signerTitle ?? null,
        defaultRecommendation: dto.defaultRecommendation ?? '',
        fieldLayout: (dto.fieldLayout ??
          DEFAULT_RECOMMENDATION_FIELD_LAYOUT) as unknown as Prisma.InputJsonValue,
        updatedById: user.id,
      },
      update: {
        ...(dto.signerName !== undefined ? { signerName: dto.signerName } : {}),
        ...(dto.signerTitle !== undefined
          ? { signerTitle: dto.signerTitle }
          : {}),
        ...(dto.defaultRecommendation !== undefined
          ? { defaultRecommendation: dto.defaultRecommendation }
          : {}),
        ...(dto.fieldLayout !== undefined
          ? {
              fieldLayout: dto.fieldLayout as unknown as Prisma.InputJsonValue,
            }
          : {}),
        updatedById: user.id,
      },
    });

    if (existing || Object.keys(dto).length > 0) {
      await tx.companyAuditLog.create({
        data: {
          companyId,
          actorId: user.id,
          action: 'PROFILE_UPDATED',
          changedFields: ['recommendationTemplateLayout'],
          note: 'Updated company recommendation letter template settings and field layout.',
        },
      });
    }

    return template;
  });

  return mapTemplateDto(companyId, saved);
}

export async function getMyCompanyRecommendationTemplateAssetFile(
  user: AuthenticatedUser,
  assetKind: RecommendationAssetKind
): Promise<{ buffer: Buffer; mimeType: string; fileName: string }> {
  const companyId = requireRepCompanyId(user);
  const template = await prisma.companyRecommendationTemplate.findUnique({
    where: { companyId },
  });

  const relativePath =
    assetKind === 'template'
      ? template?.templateFilePath
      : assetKind === 'logo'
        ? template?.logoFilePath
        : template?.signatureFilePath;
  const mimeType =
    assetKind === 'template'
      ? template?.templateMimeType
      : assetKind === 'logo'
        ? template?.logoMimeType
        : template?.signatureMimeType;
  const fileName =
    assetKind === 'template'
      ? template?.templateFileName
      : assetKind === 'logo'
        ? template?.logoFileName
        : template?.signatureFileName;

  const buffer = await readUploadBuffer(relativePath);
  if (!buffer || !mimeType) {
    throw new AppError(
      `Company recommendation ${assetKind} asset not found.`,
      404,
      'NOT_FOUND'
    );
  }

  return {
    buffer,
    mimeType,
    fileName: fileName ?? `${assetKind}`,
  };
}

export async function listEligibleCompletedPlacementsForRecommendation(
  user: AuthenticatedUser
): Promise<EligibleRecommendationStudentDTO[]> {
  const companyId = requireRepCompanyId(user);
  const placements = await prisma.placement.findMany({
    where: {
      companyId,
      status: 'COMPLETED',
    },
    orderBy: [{ endDate: 'desc' }, { updatedAt: 'desc' }],
    include: {
      student: {
        select: {
          id: true,
          name: true,
          studentProfile: {
            select: {
              studentId: true,
              firstName: true,
              middleName: true,
              lastName: true,
              department: true,
            },
          },
        },
      },
      supervisor: {
        select: {
          name: true,
          industrySupervisorProfile: { select: { fullName: true } },
        },
      },
      application: {
        select: {
          preferredPosition: true,
          capacity: { select: { specialization: true } },
        },
      },
      supervisorEvaluations: {
        orderBy: { updatedAt: 'desc' },
        take: 1,
        select: { percentage: true },
      },
      supervisorFinalReport: {
        select: { id: true },
      },
      recommendationLetter: {
        select: { id: true, issuedAt: true },
      },
    },
  });

  return placements.map((p) => ({
    placementId: p.id,
    studentId: p.student.id,
    studentName: formatPersonName(p.student.name, p.student.studentProfile),
    studentIdentifier: p.student.studentProfile?.studentId ?? null,
    department: p.student.studentProfile?.department ?? null,
    academicYear: p.academicYear,
    assignedTechnicalArea:
      p.application?.preferredPosition?.trim() ||
      p.application?.capacity?.specialization?.trim() ||
      'Software Engineering Internship',
    startDate: p.startDate.toISOString(),
    endDate: p.endDate.toISOString(),
    supervisorName:
      p.supervisor?.industrySupervisorProfile?.fullName ??
      p.supervisor?.name ??
      null,
    evaluationPercentage: p.supervisorEvaluations[0]?.percentage ?? null,
    hasFinalReport: Boolean(p.supervisorFinalReport),
    issuedLetter: p.recommendationLetter
      ? {
          id: p.recommendationLetter.id,
          issuedAt: p.recommendationLetter.issuedAt.toISOString(),
        }
      : null,
  }));
}

async function loadOwnedPlacementForRecommendation(
  companyId: string,
  placementId: string
) {
  const placement = await prisma.placement.findUnique({
    where: { id: placementId },
    include: {
      company: { select: { id: true, name: true } },
      student: {
        select: {
          id: true,
          name: true,
          studentProfile: {
            select: {
              studentId: true,
              department: true,
              firstName: true,
              middleName: true,
              lastName: true,
            },
          },
        },
      },
      supervisor: {
        select: {
          name: true,
          industrySupervisorProfile: { select: { fullName: true } },
        },
      },
      application: {
        select: {
          preferredPosition: true,
          capacity: { select: { specialization: true } },
        },
      },
      supervisorEvaluations: {
        orderBy: { updatedAt: 'desc' },
        take: 1,
        select: {
          percentage: true,
          comment: true,
        },
      },
      supervisorFinalReport: {
        select: {
          completionSummary: true,
          strengths: true,
          recommendation: true,
        },
      },
      recommendationLetter: true,
    },
  });

  if (!placement) {
    throw new AppError('Student placement record not found.', 404, 'NOT_FOUND');
  }

  if (placement.companyId !== companyId) {
    throw new AppError(
      'You do not have permission to access placements belonging to another company.',
      403,
      'FORBIDDEN'
    );
  }

  return placement;
}

export async function getMyCompanyRecommendationWorkspace(
  user: AuthenticatedUser,
  placementId: string
): Promise<RecommendationWorkspaceDTO> {
  const companyId = requireRepCompanyId(user);
  const [placement, templateRecord] = await Promise.all([
    loadOwnedPlacementForRecommendation(companyId, placementId),
    prisma.companyRecommendationTemplate.findUnique({
      where: { companyId },
    }),
  ]);

  const template = mapTemplateDto(companyId, templateRecord);
  const technicalArea =
    placement.application?.preferredPosition?.trim() ||
    placement.application?.capacity?.specialization?.trim() ||
    'Software Engineering Internship';

  const autoPopulated = buildDefaultAutoPopulatedData({
    studentName: formatPersonName(
      placement.student.name,
      placement.student.studentProfile
    ),
    studentIdentifier: placement.student.studentProfile?.studentId ?? null,
    department: placement.student.studentProfile?.department ?? null,
    companyName: placement.company.name,
    academicYear: placement.academicYear,
    assignedTechnicalArea: technicalArea,
    startDate: placement.startDate,
    endDate: placement.endDate,
    supervisorName:
      placement.supervisor?.industrySupervisorProfile?.fullName ??
      placement.supervisor?.name ??
      null,
    evaluationPercentage:
      placement.supervisorEvaluations[0]?.percentage ?? null,
    evaluationComment: placement.supervisorEvaluations[0]?.comment ?? null,
    finalReportSummary:
      placement.supervisorFinalReport?.completionSummary ?? null,
    finalReportStrengths: placement.supervisorFinalReport?.strengths ?? null,
    finalReportRecommendation:
      placement.supervisorFinalReport?.recommendation ?? null,
    template,
  });

  return {
    placement: {
      id: placement.id,
      status: placement.status,
      academicYear: placement.academicYear,
      assignedTechnicalArea: technicalArea,
      startDate: placement.startDate.toISOString(),
      endDate: placement.endDate.toISOString(),
      isEligible: placement.status === 'COMPLETED',
    },
    template,
    autoPopulated,
    issuedLetter: placement.recommendationLetter
      ? mapIssuedLetterDto(placement.recommendationLetter)
      : null,
  };
}

async function generateAndStoreIssuedPdf(params: {
  companyId: string;
  placementId: string;
  companyName: string;
  studentName: string;
  studentIdentifier: string | null;
  internshipDetails: string;
  performanceSummary: string;
  recommendationStatement: string;
  issueDateText: string;
  signerName: string | null;
  signerTitle: string | null;
  fieldLayout: RecommendationFieldLayout;
  templateFilePath: string | null;
  templateMimeType: string | null;
  logoFilePath: string | null;
  logoMimeType: string | null;
  signatureFilePath: string | null;
  signatureMimeType: string | null;
}): Promise<{ relativePath: string; buffer: Buffer }> {
  const [templateBuffer, logoBuffer, signatureBuffer] = await Promise.all([
    readUploadBuffer(params.templateFilePath),
    readUploadBuffer(params.logoFilePath),
    readUploadBuffer(params.signatureFilePath),
  ]);

  const buffer = buildRecommendationLetterPdf({
    companyName: params.companyName,
    studentName: params.studentName,
    studentIdentifier: params.studentIdentifier,
    internshipDetails: params.internshipDetails,
    performanceSummary: params.performanceSummary,
    recommendationStatement: params.recommendationStatement,
    issueDateText: params.issueDateText,
    signerName: params.signerName,
    signerTitle: params.signerTitle,
    fieldLayout: params.fieldLayout,
    templateBuffer,
    templateMimeType: params.templateMimeType,
    logoBuffer,
    logoMimeType: params.logoMimeType,
    signatureBuffer,
    signatureMimeType: params.signatureMimeType,
  });

  const companyDir = path.join(UPLOADS_ROOT, params.companyId);
  await fs.mkdir(companyDir, { recursive: true });
  const relativePath = path.join(
    params.companyId,
    `issued-${params.placementId}.pdf`
  );
  await fs.writeFile(path.join(UPLOADS_ROOT, relativePath), buffer);

  return { relativePath, buffer };
}

export async function issueMyCompanyRecommendationLetter(
  user: AuthenticatedUser,
  placementId: string,
  dto: IssueRecommendationLetterDTO
): Promise<IssuedRecommendationLetterDTO> {
  const companyId = requireRepCompanyId(user);
  const [placement, templateRecord] = await Promise.all([
    loadOwnedPlacementForRecommendation(companyId, placementId),
    prisma.companyRecommendationTemplate.findUnique({
      where: { companyId },
    }),
  ]);

  if (placement.status !== 'COMPLETED') {
    throw new AppError(
      'Recommendation letters can only be issued for students who have COMPLETED their internship.',
      400,
      'BAD_REQUEST'
    );
  }

  const templateDto = mapTemplateDto(companyId, templateRecord);
  const technicalArea =
    placement.application?.preferredPosition?.trim() ||
    placement.application?.capacity?.specialization?.trim() ||
    'Software Engineering Internship';

  const autoPopulated = buildDefaultAutoPopulatedData({
    studentName: formatPersonName(
      placement.student.name,
      placement.student.studentProfile
    ),
    studentIdentifier: placement.student.studentProfile?.studentId ?? null,
    department: placement.student.studentProfile?.department ?? null,
    companyName: placement.company.name,
    academicYear: placement.academicYear,
    assignedTechnicalArea: technicalArea,
    startDate: placement.startDate,
    endDate: placement.endDate,
    supervisorName:
      placement.supervisor?.industrySupervisorProfile?.fullName ??
      placement.supervisor?.name ??
      null,
    evaluationPercentage:
      placement.supervisorEvaluations[0]?.percentage ?? null,
    evaluationComment: placement.supervisorEvaluations[0]?.comment ?? null,
    finalReportSummary:
      placement.supervisorFinalReport?.completionSummary ?? null,
    finalReportStrengths: placement.supervisorFinalReport?.strengths ?? null,
    finalReportRecommendation:
      placement.supervisorFinalReport?.recommendation ?? null,
    template: templateDto,
  });

  const fieldLayout = dto.fieldLayout ?? templateDto.fieldLayout;
  const issueDateText =
    dto.issueDateText?.trim() || autoPopulated.issueDateText;
  const signerName =
    dto.signerName !== undefined ? dto.signerName : templateRecord?.signerName ?? null;
  const signerTitle =
    dto.signerTitle !== undefined
      ? dto.signerTitle
      : templateRecord?.signerTitle ?? null;

  const placeholderContext = {
    studentName: autoPopulated.studentName,
    studentIdentifier: autoPopulated.studentIdentifier,
    department: autoPopulated.department,
    companyName: autoPopulated.companyName,
    startDate: placement.startDate,
    endDate: placement.endDate,
    academicYear: placement.academicYear,
    assignedTechnicalArea: technicalArea,
    supervisorName: autoPopulated.supervisorName,
    evaluationPercentage: autoPopulated.evaluationPercentage,
    issueDateText,
    signerName,
    signerTitle,
  };

  const internshipDetails = resolveRecommendationPlaceholders(
    dto.internshipDetails?.trim() || autoPopulated.internshipDetails,
    placeholderContext
  );
  const performanceSummary = resolveRecommendationPlaceholders(
    dto.performanceSummary?.trim() || autoPopulated.performanceSummary,
    placeholderContext
  );
  const recommendationStatement = resolveRecommendationPlaceholders(
    dto.recommendationStatement.trim(),
    placeholderContext
  );

  const { relativePath: renderedPdfFilePath } = await generateAndStoreIssuedPdf({
    companyId,
    placementId,
    companyName: autoPopulated.companyName,
    studentName: autoPopulated.studentName,
    studentIdentifier: autoPopulated.studentIdentifier,
    internshipDetails,
    performanceSummary,
    recommendationStatement,
    issueDateText,
    signerName,
    signerTitle,
    fieldLayout,
    templateFilePath: templateRecord?.templateFilePath ?? null,
    templateMimeType: templateRecord?.templateMimeType ?? null,
    logoFilePath: templateRecord?.logoFilePath ?? null,
    logoMimeType: templateRecord?.logoMimeType ?? null,
    signatureFilePath: templateRecord?.signatureFilePath ?? null,
    signatureMimeType: templateRecord?.signatureMimeType ?? null,
  });

  const issued = await prisma.$transaction(async (tx) => {
    const record = await tx.issuedRecommendationLetter.upsert({
      where: { placementId },
      create: {
        placementId,
        companyId,
        studentId: placement.student.id,
        issuedById: user.id,
        studentName: autoPopulated.studentName,
        studentIdentifier: autoPopulated.studentIdentifier,
        companyName: autoPopulated.companyName,
        internshipDetails,
        performanceSummary,
        recommendationStatement,
        issueDateText,
        signerName,
        signerTitle,
        templateFilePath: templateRecord?.templateFilePath ?? null,
        templateFileName: templateRecord?.templateFileName ?? null,
        templateMimeType: templateRecord?.templateMimeType ?? null,
        logoFilePath: templateRecord?.logoFilePath ?? null,
        logoMimeType: templateRecord?.logoMimeType ?? null,
        signatureFilePath: templateRecord?.signatureFilePath ?? null,
        signatureMimeType: templateRecord?.signatureMimeType ?? null,
        renderedPdfFilePath,
        fieldLayout: fieldLayout as unknown as Prisma.InputJsonValue,
      },
      update: {
        issuedById: user.id,
        studentName: autoPopulated.studentName,
        studentIdentifier: autoPopulated.studentIdentifier,
        companyName: autoPopulated.companyName,
        internshipDetails,
        performanceSummary,
        recommendationStatement,
        issueDateText,
        signerName,
        signerTitle,
        templateFilePath: templateRecord?.templateFilePath ?? null,
        templateFileName: templateRecord?.templateFileName ?? null,
        templateMimeType: templateRecord?.templateMimeType ?? null,
        logoFilePath: templateRecord?.logoFilePath ?? null,
        logoMimeType: templateRecord?.logoMimeType ?? null,
        signatureFilePath: templateRecord?.signatureFilePath ?? null,
        signatureMimeType: templateRecord?.signatureMimeType ?? null,
        renderedPdfFilePath,
        fieldLayout: fieldLayout as unknown as Prisma.InputJsonValue,
        issuedAt: new Date(),
      },
    });

    await tx.companyAuditLog.create({
      data: {
        companyId,
        actorId: user.id,
        action: 'PROFILE_UPDATED',
        changedFields: ['issuedRecommendationLetter'],
        note: `Issued internship recommendation letter for ${autoPopulated.studentName}.`,
      },
    });

    await tx.notification.create({
      data: {
        recipientId: placement.student.id,
        type: 'SYSTEM',
        title: 'Internship Recommendation Letter Issued',
        message: `${autoPopulated.companyName} has issued your internship recommendation letter. You can view and download it from your Student Dashboard.`,
        entityType: 'RECOMMENDATION_LETTER',
        entityId: record.id,
      },
    });

    return record;
  });

  return mapIssuedLetterDto(issued);
}

export async function getIssuedRecommendationAssetForCompany(
  user: AuthenticatedUser,
  placementId: string,
  assetKind: RecommendationAssetKind
): Promise<{ buffer: Buffer; mimeType: string; fileName: string }> {
  const companyId = requireRepCompanyId(user);
  const letter = await prisma.issuedRecommendationLetter.findUnique({
    where: { placementId },
  });
  if (!letter || letter.companyId !== companyId) {
    throw new AppError('Issued recommendation letter not found.', 404, 'NOT_FOUND');
  }
  return readLetterAsset(letter, assetKind);
}

async function readLetterAsset(
  letter: {
    templateFilePath: string | null;
    templateFileName: string | null;
    templateMimeType: string | null;
    logoFilePath: string | null;
    logoMimeType: string | null;
    signatureFilePath: string | null;
    signatureMimeType: string | null;
  },
  assetKind: RecommendationAssetKind
): Promise<{ buffer: Buffer; mimeType: string; fileName: string }> {
  const relativePath =
    assetKind === 'template'
      ? letter.templateFilePath
      : assetKind === 'logo'
        ? letter.logoFilePath
        : letter.signatureFilePath;
  const mimeType =
    assetKind === 'template'
      ? letter.templateMimeType
      : assetKind === 'logo'
        ? letter.logoMimeType
        : letter.signatureMimeType;

  const buffer = await readUploadBuffer(relativePath);
  if (!buffer || !mimeType) {
    throw new AppError(`Recommendation ${assetKind} asset not found.`, 404, 'NOT_FOUND');
  }

  return {
    buffer,
    mimeType,
    fileName:
      assetKind === 'template'
        ? letter.templateFileName ?? 'template'
        : assetKind,
  };
}

async function getOrRegenerateIssuedPdf(letter: {
  companyId: string;
  placementId: string;
  companyName: string;
  studentName: string;
  studentIdentifier: string | null;
  internshipDetails: string;
  performanceSummary: string;
  recommendationStatement: string;
  issueDateText: string;
  signerName: string | null;
  signerTitle: string | null;
  fieldLayout: Prisma.JsonValue;
  templateFilePath: string | null;
  templateMimeType: string | null;
  logoFilePath: string | null;
  logoMimeType: string | null;
  signatureFilePath: string | null;
  signatureMimeType: string | null;
  renderedPdfFilePath: string | null;
}): Promise<{ buffer: Buffer; fileName: string }> {
  const safeStudent = letter.studentName.replace(/[^A-Za-z0-9_-]+/g, '-');
  const fileName = `Recommendation-Letter-${safeStudent}.pdf`;

  const existingBuffer = await readUploadBuffer(letter.renderedPdfFilePath);
  if (existingBuffer) {
    return { buffer: existingBuffer, fileName };
  }

  const regenerated = await generateAndStoreIssuedPdf({
    companyId: letter.companyId,
    placementId: letter.placementId,
    companyName: letter.companyName,
    studentName: letter.studentName,
    studentIdentifier: letter.studentIdentifier,
    internshipDetails: letter.internshipDetails,
    performanceSummary: letter.performanceSummary,
    recommendationStatement: letter.recommendationStatement,
    issueDateText: letter.issueDateText,
    signerName: letter.signerName,
    signerTitle: letter.signerTitle,
    fieldLayout: parseStoredLayout(letter.fieldLayout),
    templateFilePath: letter.templateFilePath,
    templateMimeType: letter.templateMimeType,
    logoFilePath: letter.logoFilePath,
    logoMimeType: letter.logoMimeType,
    signatureFilePath: letter.signatureFilePath,
    signatureMimeType: letter.signatureMimeType,
  });

  return { buffer: regenerated.buffer, fileName };
}

export async function downloadMyCompanyIssuedRecommendationPdf(
  user: AuthenticatedUser,
  placementId: string
): Promise<{ buffer: Buffer; fileName: string }> {
  const companyId = requireRepCompanyId(user);
  const letter = await prisma.issuedRecommendationLetter.findUnique({
    where: { placementId },
  });
  if (!letter || letter.companyId !== companyId) {
    throw new AppError(
      'Issued recommendation letter not found for this student.',
      404,
      'NOT_FOUND'
    );
  }
  return getOrRegenerateIssuedPdf(letter);
}

// ---------------------------------------------------------------------------
// Student-Facing Public Boundary Helpers (Imported by Student Module)
// ---------------------------------------------------------------------------

function mapStudentLetterSummary(
  letter: {
    id: string;
    placementId: string;
    studentName: string;
    studentIdentifier: string | null;
    companyName: string;
    internshipDetails: string;
    performanceSummary: string;
    recommendationStatement: string;
    issueDateText: string;
    signerName: string | null;
    signerTitle: string | null;
    templateFilePath: string | null;
    templateMimeType: string | null;
    logoFilePath: string | null;
    signatureFilePath: string | null;
    fieldLayout: Prisma.JsonValue;
    issuedAt: Date;
    updatedAt: Date;
  }
): StudentRecommendationLetterSummaryDTO {
  const v = `?v=${letter.updatedAt.getTime()}`;
  return {
    id: letter.id,
    placementId: letter.placementId,
    studentName: letter.studentName,
    studentIdentifier: letter.studentIdentifier,
    companyName: letter.companyName,
    internshipDetails: letter.internshipDetails,
    performanceSummary: letter.performanceSummary,
    recommendationStatement: letter.recommendationStatement,
    issueDateText: letter.issueDateText,
    signerName: letter.signerName,
    signerTitle: letter.signerTitle,
    hasTemplateFile: Boolean(letter.templateFilePath),
    templateMimeType: letter.templateMimeType,
    templateAssetUrl: letter.templateFilePath
      ? `/api/student/recommendation-letters/${encodeURIComponent(letter.id)}/assets/template${v}`
      : null,
    hasLogoFile: Boolean(letter.logoFilePath),
    logoAssetUrl: letter.logoFilePath
      ? `/api/student/recommendation-letters/${encodeURIComponent(letter.id)}/assets/logo${v}`
      : null,
    hasSignatureFile: Boolean(letter.signatureFilePath),
    signatureAssetUrl: letter.signatureFilePath
      ? `/api/student/recommendation-letters/${encodeURIComponent(letter.id)}/assets/signature${v}`
      : null,
    downloadUrl: `/api/student/recommendation-letters/${encodeURIComponent(letter.id)}/download`,
    fieldLayout: parseStoredLayout(letter.fieldLayout),
    issuedAt: letter.issuedAt.toISOString(),
  };
}

export async function listStudentRecommendationLetters(
  studentUserId: string
): Promise<StudentRecommendationLetterSummaryDTO[]> {
  const letters = await prisma.issuedRecommendationLetter.findMany({
    where: { studentId: studentUserId },
    orderBy: [{ issuedAt: 'desc' }],
  });
  return letters.map(mapStudentLetterSummary);
}

export async function getStudentRecommendationLetterAssetFile(
  studentUserId: string,
  letterId: string,
  assetKind: RecommendationAssetKind
): Promise<{ buffer: Buffer; mimeType: string; fileName: string }> {
  const letter = await prisma.issuedRecommendationLetter.findUnique({
    where: { id: letterId },
  });
  if (!letter || letter.studentId !== studentUserId) {
    throw new AppError('Recommendation letter not found.', 404, 'NOT_FOUND');
  }
  return readLetterAsset(letter, assetKind);
}

export async function downloadStudentRecommendationLetterPdf(
  studentUserId: string,
  letterId: string
): Promise<{ buffer: Buffer; fileName: string }> {
  const letter = await prisma.issuedRecommendationLetter.findUnique({
    where: { id: letterId },
  });
  if (!letter || letter.studentId !== studentUserId) {
    throw new AppError('Recommendation letter not found.', 404, 'NOT_FOUND');
  }
  return getOrRegenerateIssuedPdf(letter);
}
