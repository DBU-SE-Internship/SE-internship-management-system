import type { CapacityStatus as PrismaCapacityStatus } from '@prisma/client';
import { prisma } from '../../../config/prisma';
import { ROLES } from '../../../shared/constants/roles';
import type { AuthenticatedUser } from '../../../shared/types/express';
import { AppError } from '../../../shared/utils/AppError';
import { getDepartmentHeadCriteriaSummariesByCapacityIds } from '../../companies';
import type {
  CapacityCreationAction,
  CompanyCapacityDTO,
  CompanyCapacityListQueryDTO,
  CompanyCapacityListResultDTO,
  CreateCompanyCapacityDTO,
  UpdateCompanyCapacityDTO,
  UpdateCapacityStatusDTO,
} from '../types/department-head.types';

function mapCapacity(capacity: {
  id: string;
  companyId: string;
  title: string;
  description: string;
  specialization: string;
  internshipType: CompanyCapacityDTO['internshipType'];
  availablePositions: string[];
  academicYear: string;
  totalSlots: number;
  remainingSlots: number;
  maleCapacity: number | null;
  femaleCapacity: number | null;
  minimumGpa: number | null;
  requiredSkills: string[];
  criteria: string;
  applicationDeadline: Date;
  duration: string;
  location: string;
  status: PrismaCapacityStatus;
  createdAt: Date;
  updatedAt: Date;
}): CompanyCapacityDTO {
  return {
    id: capacity.id,
    companyId: capacity.companyId,
    title: capacity.title,
    description: capacity.description,
    specialization: capacity.specialization,
    internshipType: capacity.internshipType,
    availablePositions: capacity.availablePositions,
    academicYear: capacity.academicYear,
    capacity: capacity.totalSlots,
    remainingSlots: capacity.remainingSlots,
    maleCapacity: capacity.maleCapacity,
    femaleCapacity: capacity.femaleCapacity,
    minimumGpa: capacity.minimumGpa,
    requiredSkills: capacity.requiredSkills,
    criteria: capacity.criteria,
    applicationDeadline: capacity.applicationDeadline.toISOString(),
    duration: capacity.duration,
    location: capacity.location,
    status: capacity.status,
    createdAt: capacity.createdAt.toISOString(),
    updatedAt: capacity.updatedAt.toISOString(),
  };
}

async function ensureCompanyCanReceiveCapacity(
  companyId: string,
  user: AuthenticatedUser
): Promise<void> {
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { id: true, partnershipStatus: true },
  });

  if (!company) {
    throw new AppError('Company not found.', 404, 'NOT_FOUND');
  }
  if (
    user.role === ROLES.COMPANY_REP &&
    company.partnershipStatus !== 'ACTIVE'
  ) {
    throw new AppError(
      'Internship opportunities can only be submitted for active partner companies.',
      403,
      'FORBIDDEN'
    );
  }
}

function getInitialStatus(
  action: CapacityCreationAction,
  user: AuthenticatedUser
): PrismaCapacityStatus {
  if (action === 'SAVE_DRAFT') return 'DRAFT';
  return user.role === ROLES.DEPARTMENT_HEAD ? 'APPROVED' : 'SUBMITTED';
}

export async function listCompanyCapacities(
  companyId: string,
  query: CompanyCapacityListQueryDTO
): Promise<CompanyCapacityListResultDTO> {
  const exists = await prisma.company.findUnique({
    where: { id: companyId },
    select: { id: true },
  });
  if (!exists) {
    throw new AppError('Company not found.', 404, 'NOT_FOUND');
  }

  const where = {
    companyId,
    ...(query.academicYear ? { academicYear: query.academicYear } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.search
      ? { title: { contains: query.search, mode: 'insensitive' as const } }
      : {}),
  };
  const [records, totalItems] = await prisma.$transaction([
    prisma.companyCapacity.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.companyCapacity.count({ where }),
  ]);
  const totalPages = Math.max(1, Math.ceil(totalItems / query.limit));
  const criteriaMap = await getDepartmentHeadCriteriaSummariesByCapacityIds(
    records.map((record) => record.id)
  );

  return {
    items: records.map((record) => ({
      ...mapCapacity(record),
      ...(criteriaMap.has(record.id)
        ? { selectionCriteria: criteriaMap.get(record.id) }
        : {}),
    })),
    pagination: {
      page: query.page,
      limit: query.limit,
      totalItems,
      totalPages,
      hasNextPage: query.page < totalPages,
      hasPrevPage: query.page > 1,
    },
  };
}

export async function getCompanyCapacity(
  companyId: string,
  capacityId: string
): Promise<CompanyCapacityDTO> {
  const capacity = await prisma.companyCapacity.findFirst({
    where: { id: capacityId, companyId },
  });
  if (!capacity) {
    throw new AppError('Internship opportunity not found for this company.', 404, 'NOT_FOUND');
  }
  const criteriaMap = await getDepartmentHeadCriteriaSummariesByCapacityIds([
    capacity.id,
  ]);
  return {
    ...mapCapacity(capacity),
    ...(criteriaMap.has(capacity.id)
      ? { selectionCriteria: criteriaMap.get(capacity.id) }
      : {}),
  };
}

export async function createCompanyCapacity(
  companyId: string,
  user: AuthenticatedUser,
  dto: CreateCompanyCapacityDTO
): Promise<CompanyCapacityDTO> {
  await ensureCompanyCanReceiveCapacity(companyId, user);

  const status = getInitialStatus(dto.action, user);
  const isPublished = dto.action === 'PUBLISH';
  const capacity = await prisma.companyCapacity.create({
    data: {
      companyId,
      title: dto.title,
      description: dto.description,
      specialization:
        dto.specialization ?? dto.availablePositions.join(', '),
      internshipType: dto.internshipType,
      availablePositions: dto.availablePositions,
      academicYear: dto.academicYear,
      totalSlots: dto.capacity,
      remainingSlots: dto.capacity,
      maleCapacity: dto.maleCapacity ?? null,
      femaleCapacity: dto.femaleCapacity ?? null,
      minimumGpa: dto.minimumGpa ?? null,
      requiredSkills: dto.requiredSkills,
      criteria: dto.description,
      applicationDeadline: new Date(`${dto.applicationDeadline}T00:00:00.000Z`),
      duration: dto.duration,
      location: dto.location,
      status,
      createdById: user.id,
      publishedById: isPublished ? user.id : null,
      approvedById: status === 'APPROVED' ? user.id : null,
      approvedAt: status === 'APPROVED' ? new Date() : null,
    },
  });

  return mapCapacity(capacity);
}

export async function updateCompanyCapacity(
  companyId: string,
  capacityId: string,
  dto: UpdateCompanyCapacityDTO
): Promise<CompanyCapacityDTO> {
  const current = await prisma.companyCapacity.findFirst({
    where: { id: capacityId, companyId },
    select: {
      id: true,
      totalSlots: true,
      remainingSlots: true,
      maleCapacity: true,
      femaleCapacity: true,
    },
  });
  if (!current) {
    throw new AppError('Internship opportunity not found for this company.', 404, 'NOT_FOUND');
  }

  const reservedSlots = current.totalSlots - current.remainingSlots;
  if (reservedSlots < 0 || dto.capacity < reservedSlots) {
    throw new AppError(
      'Capacity cannot be lower than the number of already allocated slots.',
      409,
      'CONFLICT'
    );
  }

  const updated = await prisma.companyCapacity.updateMany({
    where: {
      id: capacityId,
      companyId,
      totalSlots: current.totalSlots,
      remainingSlots: current.remainingSlots,
    },
    data: {
      title: dto.title,
      description: dto.description,
      ...(dto.specialization !== undefined
        ? { specialization: dto.specialization }
        : {}),
      ...(dto.internshipType !== undefined
        ? { internshipType: dto.internshipType }
        : {}),
      ...(dto.availablePositions !== undefined
        ? { availablePositions: dto.availablePositions }
        : {}),
      academicYear: dto.academicYear,
      totalSlots: dto.capacity,
      remainingSlots: dto.capacity - reservedSlots,
      ...(dto.maleCapacity !== undefined
        ? { maleCapacity: dto.maleCapacity }
        : {}),
      ...(dto.femaleCapacity !== undefined
        ? { femaleCapacity: dto.femaleCapacity }
        : {}),
      ...(dto.minimumGpa !== undefined ? { minimumGpa: dto.minimumGpa } : {}),
      ...(dto.requiredSkills !== undefined
        ? { requiredSkills: dto.requiredSkills }
        : {}),
      criteria: dto.description,
      applicationDeadline: new Date(`${dto.applicationDeadline}T00:00:00.000Z`),
      duration: dto.duration,
      location: dto.location,
    },
  });
  if (updated.count !== 1) {
    throw new AppError(
      'The opportunity changed before this update could be saved. Reload and try again.',
      409,
      'CONFLICT'
    );
  }

  return getCompanyCapacity(companyId, capacityId);
}

export async function updateCompanyCapacityStatus(
  companyId: string,
  capacityId: string,
  userId: string,
  dto: UpdateCapacityStatusDTO
): Promise<CompanyCapacityDTO> {
  const current = await prisma.companyCapacity.findFirst({
    where: { id: capacityId, companyId },
    select: { id: true, status: true },
  });
  if (!current) {
    throw new AppError('Internship opportunity not found for this company.', 404, 'NOT_FOUND');
  }

  const updated = await prisma.companyCapacity.updateMany({
    where: { id: capacityId, companyId, status: current.status },
    data: {
      status: dto.status,
      ...(dto.status === 'APPROVED'
        ? { approvedById: userId, approvedAt: new Date() }
        : {}),
    },
  });
  if (updated.count !== 1) {
    throw new AppError(
      'The opportunity status changed before this update could be saved.',
      409,
      'CONFLICT'
    );
  }

  return getCompanyCapacity(companyId, capacityId);
}
