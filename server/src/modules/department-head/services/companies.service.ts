import { Prisma } from '@prisma/client';
import { prisma } from '../../../config/prisma';
import { AppError } from '../../../shared/utils/AppError';
import { getDepartmentHeadCriteriaSummariesByCapacityIds } from '../../companies';
import type {
  CompanyDetailsDTO,
  CompanyListItemDTO,
  CompanyListQueryDTO,
  CompanyListResultDTO,
  UpdateCompanyProfileDTO,
  UpdateCompanyStatusDTO,
} from '../types/department-head.types';

function mapCompanySummary(company: {
  id: string;
  name: string;
  industrySector: string;
  tinNumber: string | null;
  city: string | null;
  region: string | null;
  address: string;
  website: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  partnershipStatus: CompanyListItemDTO['partnershipStatus'];
  createdAt: Date;
  members: Array<{ name: string; email: string; phoneNumber: string | null }>;
  _count: { capacities: number };
}): CompanyListItemDTO {
  const representative = company.members[0];
  return {
    id: company.id,
    name: company.name,
    industrySector: company.industrySector,
    tinNumber: company.tinNumber,
    city: company.city,
    region: company.region,
    address: company.address,
    website: company.website,
    contactEmail: company.contactEmail ?? representative?.email ?? null,
    contactPhone: company.contactPhone ?? representative?.phoneNumber ?? null,
    contactPerson: representative?.name ?? null,
    partnershipStatus: company.partnershipStatus,
    opportunityCount: company._count.capacities,
    createdAt: company.createdAt.toISOString(),
  };
}

function companyInclude() {
  return {
    members: {
      where: { role: 'COMPANY_REP' as const },
      orderBy: { createdAt: 'asc' as const },
      take: 1,
      select: { name: true, email: true, phoneNumber: true },
    },
    _count: { select: { capacities: true } },
  };
}

export async function listManagedCompanies(
  query: CompanyListQueryDTO
): Promise<CompanyListResultDTO> {
  const where = {
    ...(query.status ? { partnershipStatus: query.status } : {}),
    ...(query.search
      ? { name: { contains: query.search, mode: 'insensitive' as const } }
      : {}),
  };

  const [records, totalItems] = await prisma.$transaction([
    prisma.company.findMany({
      where,
      include: companyInclude(),
      orderBy: { name: 'asc' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.company.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalItems / query.limit));
  return {
    items: records.map(mapCompanySummary),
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

export async function getManagedCompany(companyId: string): Promise<CompanyDetailsDTO> {
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    include: {
      ...companyInclude(),
      capacities: { orderBy: { createdAt: 'desc' } },
    },
  });

  if (!company) {
    throw new AppError('Company not found.', 404, 'NOT_FOUND');
  }

  const criteriaMap = await getDepartmentHeadCriteriaSummariesByCapacityIds(
    company.capacities.map((capacity) => capacity.id)
  );

  return {
    ...mapCompanySummary(company),
    representativeEmail: company.members[0]?.email ?? null,
    opportunities: company.capacities.map((capacity) => ({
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
      ...(criteriaMap.has(capacity.id)
        ? { selectionCriteria: criteriaMap.get(capacity.id) }
        : {}),
      createdAt: capacity.createdAt.toISOString(),
      updatedAt: capacity.updatedAt.toISOString(),
    })),
  };
}

export async function updateManagedCompanyProfile(
  companyId: string,
  dto: UpdateCompanyProfileDTO
): Promise<CompanyDetailsDTO> {
  const existing = await prisma.company.findUnique({
    where: { id: companyId },
    select: { id: true },
  });
  if (!existing) {
    throw new AppError('Company not found.', 404, 'NOT_FOUND');
  }

  try {
    await prisma.company.update({
      where: { id: companyId },
      data: dto,
    });
  } catch (error: unknown) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new AppError(
        'The company name or TIN is already registered to another company.',
        409,
        'CONFLICT'
      );
    }
    throw error;
  }

  return getManagedCompany(companyId);
}

export async function updateManagedCompanyStatus(
  companyId: string,
  dto: UpdateCompanyStatusDTO
): Promise<CompanyDetailsDTO> {
  const existing = await prisma.company.findUnique({
    where: { id: companyId },
    select: { id: true },
  });
  if (!existing) {
    throw new AppError('Company not found.', 404, 'NOT_FOUND');
  }

  await prisma.company.update({
    where: { id: companyId },
    data: { partnershipStatus: dto.status },
  });

  return getManagedCompany(companyId);
}
