import path from 'node:path';
import { Prisma } from '@prisma/client';
import { prisma } from '../../../config/prisma';
import { USER_STATUSES } from '../../../shared/constants/roles';
import type { PaginationMeta } from '../../../shared/types/common.types';
import type { AuthenticatedUser } from '../../../shared/types/express';
import { AppError } from '../../../shared/utils/AppError';
import {
  assertStudentCanAccessApplicationCycle,
  getStudentApplicationCycleAccess,
} from '../../../shared/utils/internship-application-cycle';
import type {
  AvailableCompanyCapacityDTO,
  CapacityStatus,
  CompanyFilterOptionsDTO,
  StudentApplicationDTO,
  StudentEligibilityDTO,
  UploadedResumeDTO,
  UploadedResumeRecord,
} from '../types';
import type {
  ApplicationFilterQueryDTO,
  CompanySearchQueryDTO,
  SubmitApplicationDTO,
} from '../validations/company-application.validation';
import {
  PLACEMENTS,
  UPLOADED_RESUMES,
  getOrCreateStudentProfile,
} from './student-store';

const MAX_RESUME_BYTES = 5 * 1024 * 1024;
const ALLOWED_RESUME_EXTENSIONS = new Set(['.pdf', '.docx']);
const ALLOWED_RESUME_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/octet-stream',
]);

const capacityWithCompanyInclude = {
  company: true,
} satisfies Prisma.CompanyCapacityInclude;

type CapacityWithCompanyRecord = Prisma.CompanyCapacityGetPayload<{
  include: typeof capacityWithCompanyInclude;
}>;

const applicationWithCapacityInclude = {
  capacity: {
    include: capacityWithCompanyInclude,
  },
} satisfies Prisma.InternshipApplicationInclude;

type ApplicationWithCapacityRecord = Prisma.InternshipApplicationGetPayload<{
  include: typeof applicationWithCapacityInclude;
}>;

function isApprovedAndAvailableCapacity(
  capacity: CapacityWithCompanyRecord
): boolean {
  return (
    capacity.company.partnershipStatus === 'ACTIVE' &&
    capacity.status === 'APPROVED' &&
    capacity.remainingSlots > 0
  );
}

function mapCapacityStatusToDto(
  status: CapacityWithCompanyRecord['status']
): CapacityStatus {
  if (status === 'APPROVED') return 'APPROVED';
  if (status === 'CLOSED') return 'CLOSED';
  return 'PUBLISHED';
}

function mapCapacityToDTO(
  capacity: CapacityWithCompanyRecord,
  existingApplication?: Pick<ApplicationWithCapacityRecord, 'status'>
): AvailableCompanyCapacityDTO {
  return {
    capacityId: capacity.id,
    companyId: capacity.company.id,
    companyName: capacity.company.name,
    industrySector: capacity.company.industrySector,
    address: capacity.company.address,
    website: capacity.company.website ?? null,
    contactEmail: capacity.company.contactEmail ?? '',
    partnershipStatus: capacity.company.partnershipStatus,
    title: capacity.title,
    description: capacity.description,
    specialization: capacity.specialization,
    location: capacity.location,
    academicYear: capacity.academicYear,
    totalSlots: capacity.totalSlots,
    remainingSlots: capacity.remainingSlots,
    maleCapacity: capacity.maleCapacity,
    femaleCapacity: capacity.femaleCapacity,
    minimumGpa: capacity.minimumGpa,
    requiredSkills: capacity.requiredSkills,
    criteria: capacity.criteria,
    availablePositions: capacity.availablePositions,
    benefits: [],
    duration: capacity.duration,
    applicationDeadline: capacity.applicationDeadline.toISOString(),
    isPaid: capacity.internshipType === 'PAID',
    status: mapCapacityStatusToDto(capacity.status),
    approvedAt: capacity.approvedAt ? capacity.approvedAt.toISOString() : null,
    createdAt: capacity.createdAt.toISOString(),
    hasApplied: Boolean(
      existingApplication && existingApplication.status !== 'WITHDRAWN'
    ),
    applicationStatus: existingApplication ? existingApplication.status : null,
  };
}

function mapApplicationToDTO(
  application: ApplicationWithCapacityRecord
): StudentApplicationDTO {
  return {
    id: application.id,
    studentId: application.studentId,
    capacityId: application.capacityId,
    opportunityTitle: application.capacity.title,
    companyId: application.capacity.company.id,
    companyName: application.capacity.company.name,
    industrySector: application.capacity.company.industrySector,
    address: application.capacity.company.address,
    academicYear: application.capacity.academicYear,
    priority: application.priority,
    preferredPosition: application.preferredPosition,
    preferredLocation: application.preferredLocation,
    skills: application.skills,
    cgpaSnapshot: application.cgpaSnapshot,
    resumeUrl: application.resumeUrl,
    resumeFileName: application.resumeFileName,
    previousExperience: application.previousExperience,
    certificateUrl: application.certificateUrl,
    certificateFileName: application.certificateFileName,
    coverNote: application.coverNote,
    status: application.status,
    reviewNote: application.reviewNote,
    reviewedAt: application.reviewedAt ? application.reviewedAt.toISOString() : null,
    createdAt: application.createdAt.toISOString(),
    updatedAt: application.updatedAt.toISOString(),
  };
}

async function hasStudentActivePlacement(studentUserId: string): Promise<boolean> {
  const dbPlacement = await prisma.placement.findFirst({
    where: {
      studentId: studentUserId,
      status: { in: ['ACTIVE', 'ASSIGNED'] },
    },
    select: { id: true },
  });

  if (dbPlacement) {
    return true;
  }

  return PLACEMENTS.some(
    (placement) =>
      placement.studentId === studentUserId &&
      (placement.status === 'ACTIVE' || placement.status === 'ASSIGNED')
  );
}

export async function evaluateStudentEligibility(
  user: AuthenticatedUser
): Promise<StudentEligibilityDTO> {
  const [profile, hasActivePlacement, applicationCycle] = await Promise.all([
    getOrCreateStudentProfile(user),
    hasStudentActivePlacement(user.id),
    getStudentApplicationCycleAccess(user.id),
  ]);

  const reasons: string[] = [];

  if (user.status === USER_STATUSES.PENDING_PASSWORD_CHANGE) {
    reasons.push('You must complete your initial password setup before applying.');
  } else if (user.status !== USER_STATUSES.ACTIVE) {
    reasons.push('Your student account is currently inactive.');
  }

  if (profile.enrollmentStatus !== 'ACTIVE') {
    reasons.push(`Your enrollment status (${profile.enrollmentStatus}) is not active.`);
  }

  if (!profile.isEligible) {
    reasons.push('You are currently marked as ineligible for internship placement.');
  }

  if (hasActivePlacement) {
    reasons.push('You already have an assigned or active internship placement.');
  }

  if (!applicationCycle.isOpen) {
    reasons.push('The internship application cycle is currently closed.');
  } else if (!applicationCycle.batchEligible) {
    reasons.push(
      'Your student batch is not eligible for the current internship application cycle.'
    );
  }

  const fullName = [profile.firstName, profile.middleName, profile.lastName]
    .filter(Boolean)
    .join(' ');

  return {
    userId: user.id,
    studentId: profile.studentId,
    fullName,
    firstName: profile.firstName,
    middleName: profile.middleName,
    lastName: profile.lastName,
    gender: profile.gender,
    email: profile.email,
    phoneNumber: profile.phoneNumber,
    department: profile.department,
    program: profile.program,
    batch: profile.batch,
    enrollmentStatus: profile.enrollmentStatus,
    academicYear: profile.academicYear,
    cgpa: profile.cgpa,
    skills: profile.skills,
    isEligible: profile.isEligible,
    accountStatus: user.status,
    hasActivePlacement,
    applicationCycle,
    canApply: reasons.length === 0,
    reasons,
  };
}

export async function getAvailableCompanyFilters(
  studentUserId: string
): Promise<CompanyFilterOptionsDTO> {
  await assertStudentCanAccessApplicationCycle(studentUserId);
  const capacities = await prisma.companyCapacity.findMany({
    where: {
      status: 'APPROVED',
      remainingSlots: { gt: 0 },
      company: {
        partnershipStatus: 'ACTIVE',
      },
    },
    select: {
      academicYear: true,
      company: {
        select: {
          industrySector: true,
        },
      },
    },
  });

  const sectors = new Set<string>();
  const academicYears = new Set<string>();

  for (const capacity of capacities) {
    sectors.add(capacity.company.industrySector);
    academicYears.add(capacity.academicYear);
  }

  return {
    sectors: Array.from(sectors).sort((a, b) => a.localeCompare(b)),
    academicYears: Array.from(academicYears).sort((a, b) => b.localeCompare(a)),
  };
}

export async function listAvailableCompanyCapacities(
  studentUserId: string,
  query: CompanySearchQueryDTO
): Promise<{ items: AvailableCompanyCapacityDTO[]; pagination: PaginationMeta }> {
  await assertStudentCanAccessApplicationCycle(studentUserId);
  const minSlots = query.minSlots !== undefined ? Math.max(1, query.minSlots) : 1;

  const [capacities, existingApplications] = await Promise.all([
    prisma.companyCapacity.findMany({
      where: {
        status: 'APPROVED',
        remainingSlots: { gte: minSlots },
        ...(query.academicYear ? { academicYear: query.academicYear } : {}),
        company: {
          partnershipStatus: 'ACTIVE',
          ...(query.industrySector
            ? {
                industrySector: {
                  equals: query.industrySector,
                  mode: 'insensitive',
                },
              }
            : {}),
        },
      },
      include: capacityWithCompanyInclude,
    }),
    prisma.internshipApplication.findMany({
      where: { studentId: studentUserId },
      select: { capacityId: true, status: true },
    }),
  ]);

  const applicationMap = new Map(
    existingApplications.map((application) => [application.capacityId, application])
  );

  const searchLower = query.search?.toLowerCase();
  const filtered: AvailableCompanyCapacityDTO[] = [];

  for (const capacity of capacities) {
    if (searchLower) {
      const searchable = [
        capacity.company.name,
        capacity.company.industrySector,
        capacity.company.address,
        capacity.title,
        capacity.description,
        capacity.specialization,
        capacity.criteria,
        capacity.location,
        capacity.academicYear,
        ...capacity.requiredSkills,
        ...capacity.availablePositions,
      ]
        .join(' ')
        .toLowerCase();

      if (!searchable.includes(searchLower)) {
        continue;
      }
    }

    filtered.push(mapCapacityToDTO(capacity, applicationMap.get(capacity.id)));
  }

  const direction = query.order === 'asc' ? 1 : -1;
  filtered.sort((a, b) => {
    switch (query.sortBy) {
      case 'companyName':
        return a.companyName.localeCompare(b.companyName) * direction;
      case 'remainingSlots':
        return (a.remainingSlots - b.remainingSlots) * direction;
      case 'academicYear':
        return a.academicYear.localeCompare(b.academicYear) * direction;
      case 'createdAt':
      default:
        return (
          (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) *
          direction
        );
    }
  });

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / query.limit));
  const currentPage = Math.min(query.page, totalPages);
  const startIndex = (currentPage - 1) * query.limit;
  const items = filtered.slice(startIndex, startIndex + query.limit);

  const pagination: PaginationMeta = {
    page: currentPage,
    limit: query.limit,
    totalItems,
    totalPages,
    hasNextPage: currentPage < totalPages,
    hasPrevPage: currentPage > 1,
  };

  return { items, pagination };
}

export async function getAvailableCompanyCapacityById(
  studentUserId: string,
  capacityId: string
): Promise<AvailableCompanyCapacityDTO> {
  await assertStudentCanAccessApplicationCycle(studentUserId);
  const capacity = await prisma.companyCapacity.findUnique({
    where: { id: capacityId },
    include: capacityWithCompanyInclude,
  });

  if (!capacity) {
    throw new AppError('Internship capacity post not found.', 404, 'NOT_FOUND');
  }

  if (!isApprovedAndAvailableCapacity(capacity)) {
    throw new AppError(
      'This internship capacity is not approved or has no available slots.',
      404,
      'NOT_FOUND'
    );
  }

  const existingApplication = await prisma.internshipApplication.findUnique({
    where: {
      studentId_capacityId: {
        studentId: studentUserId,
        capacityId,
      },
    },
    select: { status: true },
  });

  return mapCapacityToDTO(capacity, existingApplication ?? undefined);
}

export function saveStudentDocument(
  studentId: string,
  rawFileName: string,
  mimeType: string,
  content: Buffer,
  urlPrefix: '/api/student/resumes/' | '/api/student/documents/' = '/api/student/documents/'
): UploadedResumeDTO {
  if (!Buffer.isBuffer(content) || content.length === 0) {
    throw new AppError(
      'Uploaded document file cannot be empty.',
      400,
      'VALIDATION_ERROR'
    );
  }

  if (content.length > MAX_RESUME_BYTES) {
    throw new AppError(
      'Uploaded file exceeds the 5MB maximum size limit.',
      413,
      'FILE_TOO_LARGE'
    );
  }

  const safeName = path.basename(rawFileName || 'document.pdf').replace(/[^\w.\-() ]+/g, '_');
  const extension = path.extname(safeName).toLowerCase();
  const normalizedMime = mimeType.split(';')[0].trim().toLowerCase();

  if (
    !ALLOWED_RESUME_EXTENSIONS.has(extension) ||
    (normalizedMime && !ALLOWED_RESUME_MIME_TYPES.has(normalizedMime))
  ) {
    throw new AppError(
      'Only PDF (.pdf) and Word (.docx) files are allowed.',
      400,
      'INVALID_FILE_TYPE'
    );
  }

  const resolvedMime =
    extension === '.pdf'
      ? 'application/pdf'
      : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  const id = `doc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const fileUrl = `${urlPrefix}${id}`;

  const record: UploadedResumeRecord = {
    id,
    studentId,
    fileUrl,
    originalName: safeName,
    mimeType: resolvedMime,
    sizeBytes: content.length,
    content,
    uploadedAt: new Date().toISOString(),
  };

  UPLOADED_RESUMES.set(id, record);

  return {
    fileUrl: record.fileUrl,
    originalName: record.originalName,
    mimeType: record.mimeType,
    sizeBytes: record.sizeBytes,
  };
}

export function saveStudentResume(
  studentId: string,
  rawFileName: string,
  mimeType: string,
  content: Buffer
): UploadedResumeDTO {
  return saveStudentDocument(
    studentId,
    rawFileName,
    mimeType,
    content,
    '/api/student/resumes/'
  );
}

export function getStudentResumeById(
  studentId: string,
  documentId: string
): UploadedResumeRecord {
  const record = UPLOADED_RESUMES.get(documentId);
  if (!record) {
    throw new AppError('Document file not found.', 404, 'NOT_FOUND');
  }
  if (record.studentId !== studentId) {
    throw new AppError(
      'You are not authorized to access another student’s document.',
      403,
      'FORBIDDEN'
    );
  }
  return record;
}

function resolveOwnedDocumentAttachment(
  studentId: string,
  fileUrl: string | undefined,
  fallbackName: string | undefined
): { url: string | null; name: string | null } {
  if (!fileUrl) {
    return { url: null, name: null };
  }

  const prefixes = ['/api/student/resumes/', '/api/student/documents/'];
  const matchedPrefix = prefixes.find((prefix) => fileUrl.startsWith(prefix));
  if (matchedPrefix) {
    const docId = fileUrl.slice(matchedPrefix.length);
    const stored = getStudentResumeById(studentId, docId);
    return { url: stored.fileUrl, name: stored.originalName };
  }

  return { url: fileUrl, name: fallbackName ?? 'Attachment' };
}

export async function submitStudentApplication(
  user: AuthenticatedUser,
  payload: SubmitApplicationDTO
): Promise<StudentApplicationDTO> {
  const eligibility = await evaluateStudentEligibility(user);

  if (!eligibility.applicationCycle.canAccessOpportunities) {
    throw new AppError(eligibility.reasons.at(-1) ?? 'Applications are unavailable.', 403, 'FORBIDDEN');
  }

  if (eligibility.accountStatus === USER_STATUSES.PENDING_PASSWORD_CHANGE) {
    throw new AppError(
      'Password setup is required before submitting internship applications.',
      403,
      'FORBIDDEN'
    );
  }

  if (!eligibility.isEligible || eligibility.enrollmentStatus !== 'ACTIVE') {
    throw new AppError(
      eligibility.reasons[0] ||
        'You are not eligible to submit an internship application.',
      403,
      'FORBIDDEN'
    );
  }

  if (eligibility.hasActivePlacement) {
    throw new AppError(
      'Students with an active or assigned placement cannot submit new applications.',
      409,
      'CONFLICT'
    );
  }

  const capacity = await prisma.companyCapacity.findUnique({
    where: { id: payload.capacityId },
    include: capacityWithCompanyInclude,
  });

  if (
    !capacity ||
    capacity.company.partnershipStatus !== 'ACTIVE' ||
    capacity.status !== 'APPROVED'
  ) {
    throw new AppError(
      'Selected company capacity is unavailable or not approved by the Department Head.',
      404,
      'NOT_FOUND'
    );
  }

  if (capacity.applicationDeadline.getTime() < Date.now()) {
    throw new AppError(
      'The application deadline for this internship opportunity has passed.',
      400,
      'VALIDATION_ERROR'
    );
  }

  if (capacity.remainingSlots <= 0) {
    throw new AppError(
      'This company capacity currently has no remaining internship slots.',
      409,
      'CONFLICT'
    );
  }

  if (
    capacity.minimumGpa !== null &&
    eligibility.cgpa !== null &&
    eligibility.cgpa < capacity.minimumGpa
  ) {
    throw new AppError(
      `This opportunity requires a minimum CGPA of ${capacity.minimumGpa.toFixed(2)}. Your profile CGPA (${eligibility.cgpa.toFixed(2)}) does not meet this requirement.`,
      403,
      'FORBIDDEN'
    );
  }

  const resumeAttachment = resolveOwnedDocumentAttachment(
    user.id,
    payload.resumeUrl,
    payload.resumeFileName
  );
  const certificateAttachment = resolveOwnedDocumentAttachment(
    user.id,
    payload.certificateUrl,
    payload.certificateFileName
  );

  const normalizedSkills = Array.from(
    new Set(payload.skills.map((skill) => skill.trim()).filter(Boolean))
  );

  const persisted = await prisma.$transaction(
    async (tx) => {
      await assertStudentCanAccessApplicationCycle(user.id, tx);

      const existingRecord = await tx.internshipApplication.findUnique({
        where: {
          studentId_capacityId: {
            studentId: user.id,
            capacityId: payload.capacityId,
          },
        },
        select: { id: true, status: true },
      });

      if (existingRecord && existingRecord.status !== 'WITHDRAWN') {
        throw new AppError(
          'You have already submitted an application for this company capacity.',
          409,
          'CONFLICT'
        );
      }

      const conflictingPriority = await tx.internshipApplication.findFirst({
        where: {
          studentId: user.id,
          capacityId: { not: payload.capacityId },
          status: { in: ['PENDING', 'APPROVED'] },
          priority: payload.priority,
        },
        select: { id: true },
      });

      if (conflictingPriority) {
        throw new AppError(
          `You already have an active application with priority #${payload.priority}. Please select a different priority rank.`,
          409,
          'CONFLICT'
        );
      }

      const applicationData = {
        priority: payload.priority,
        preferredPosition: payload.preferredPosition ?? null,
        preferredLocation: payload.preferredLocation,
        skills: normalizedSkills,
        cgpaSnapshot: eligibility.cgpa,
        resumeUrl: resumeAttachment.url,
        resumeFileName: resumeAttachment.name,
        previousExperience: payload.previousExperience ?? null,
        certificateUrl: certificateAttachment.url,
        certificateFileName: certificateAttachment.name,
        coverNote: payload.coverNote ?? null,
        status: 'PENDING' as const,
        reviewedById: null,
        reviewedAt: null,
        reviewNote: null,
      };

      if (existingRecord && existingRecord.status === 'WITHDRAWN') {
        return tx.internshipApplication.update({
          where: { id: existingRecord.id },
          data: applicationData,
          include: applicationWithCapacityInclude,
        });
      }

      return tx.internshipApplication.create({
        data: {
          studentId: user.id,
          capacityId: capacity.id,
          ...applicationData,
        },
        include: applicationWithCapacityInclude,
      });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
  );

  return mapApplicationToDTO(persisted);
}

export async function listStudentApplications(
  studentUserId: string,
  filter: ApplicationFilterQueryDTO = {}
): Promise<StudentApplicationDTO[]> {
  const applications = await prisma.internshipApplication.findMany({
    where: {
      studentId: studentUserId,
      ...(filter.status ? { status: filter.status } : {}),
    },
    include: applicationWithCapacityInclude,
    orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }],
  });

  return applications.map(mapApplicationToDTO);
}

export async function getStudentApplicationById(
  studentUserId: string,
  applicationId: string
): Promise<StudentApplicationDTO> {
  const application = await prisma.internshipApplication.findUnique({
    where: { id: applicationId },
    include: applicationWithCapacityInclude,
  });

  if (!application) {
    throw new AppError('Internship application not found.', 404, 'NOT_FOUND');
  }

  if (application.studentId !== studentUserId) {
    throw new AppError(
      'You are not authorized to access another student’s application.',
      403,
      'FORBIDDEN'
    );
  }

  return mapApplicationToDTO(application);
}

export async function withdrawStudentApplication(
  studentUserId: string,
  applicationId: string
): Promise<StudentApplicationDTO> {
  const existing = await prisma.internshipApplication.findUnique({
    where: { id: applicationId },
    select: {
      id: true,
      studentId: true,
      status: true,
    },
  });

  if (!existing) {
    throw new AppError('Internship application not found.', 404, 'NOT_FOUND');
  }

  if (existing.studentId !== studentUserId) {
    throw new AppError(
      'You are not authorized to withdraw another student’s application.',
      403,
      'FORBIDDEN'
    );
  }

  if (existing.status !== 'PENDING') {
    throw new AppError(
      `Cannot withdraw an application with status ${existing.status}. Only PENDING applications can be withdrawn.`,
      409,
      'CONFLICT'
    );
  }

  const updated = await prisma.internshipApplication.update({
    where: { id: existing.id },
    data: { status: 'WITHDRAWN' },
    include: applicationWithCapacityInclude,
  });

  return mapApplicationToDTO(updated);
}
