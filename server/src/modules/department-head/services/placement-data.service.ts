import { Prisma } from '@prisma/client';
import { prisma } from '../../../config/prisma';
import { PORTAL_TYPES, ROLES } from '../../../shared/constants/roles';
import { GLOBAL_APPLICATION_CYCLE_SETTING_ID } from '../../../shared/utils/internship-application-cycle';
import { AppError } from '../../../shared/utils/AppError';
import type {
  PaginatedResult,
  PlacementApplicationDTO,
  PlacementApplicationStudentGroupDTO,
  PlacementApplicationSummaryDTO,
  PlacementOpportunityListItem,
  PlacementRecordDTO,
  PlacementStudentListItem,
} from '../types/placement-management.types';
import type {
  PlacementApplicationListQueryDTO,
  PlacementApplicationStudentGroupsQueryDTO,
  PlacementApplicationSummaryQueryDTO,
  PlacementListQueryDTO,
  PlacementOpportunityListQueryDTO,
  PlacementStudentListQueryDTO,
} from '../validations/placement-management.validation';

function paginationMeta(page: number, limit: number, totalItems: number) {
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

function fullName(person: {
  firstName: string;
  middleName: string | null;
  lastName: string;
}): string {
  return [person.firstName, person.middleName, person.lastName]
    .filter((name): name is string => Boolean(name))
    .join(' ');
}

const placementStudentSelect = {
  userId: true,
  studentId: true,
  firstName: true,
  middleName: true,
  lastName: true,
  gender: true,
  department: true,
  program: true,
  batch: true,
  enrollmentStatus: true,
  cgpa: true,
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      status: true,
      identifier: true,
    },
  },
} satisfies Prisma.StudentProfileSelect;

type PlacementStudentRecord = Prisma.StudentProfileGetPayload<{
  select: typeof placementStudentSelect;
}>;

function mapStudent(
  student: PlacementStudentRecord
): PlacementStudentListItem {
  return {
    userId: student.user.id,
    studentId: student.studentId,
    fullName: fullName(student),
    email: student.user.email,
    accountStatus: student.user.status,
    gender: student.gender,
    department: student.department,
    program: student.program,
    batch: student.batch,
    enrollmentStatus: student.enrollmentStatus,
    cgpa: student.cgpa,
  };
}

function buildStudentWhere(
  query: PlacementStudentListQueryDTO
): Prisma.StudentProfileWhereInput {
  const search = query.search?.trim();
  return {
    user: {
      is: {
        role: ROLES.STUDENT,
        portalType: PORTAL_TYPES.INSIDER,
      },
    },
    ...(query.enrollmentStatus
      ? { enrollmentStatus: query.enrollmentStatus }
      : {}),
    ...(search
      ? {
          OR: [
            { studentId: { contains: search, mode: 'insensitive' } },
            { firstName: { contains: search, mode: 'insensitive' } },
            { middleName: { contains: search, mode: 'insensitive' } },
            { lastName: { contains: search, mode: 'insensitive' } },
            {
              user: {
                is: {
                  OR: [
                    { identifier: { contains: search, mode: 'insensitive' } },
                    { name: { contains: search, mode: 'insensitive' } },
                    { email: { contains: search, mode: 'insensitive' } },
                  ],
                },
              },
            },
          ],
        }
      : {}),
  };
}

export async function listPlacementStudents(
  query: PlacementStudentListQueryDTO
): Promise<PaginatedResult<PlacementStudentListItem>> {
  const where = buildStudentWhere(query);
  const [records, totalItems] = await prisma.$transaction([
    prisma.studentProfile.findMany({
      where,
      select: placementStudentSelect,
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }, { studentId: 'asc' }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.studentProfile.count({ where }),
  ]);
  return {
    items: records.map(mapStudent),
    pagination: paginationMeta(query.page, query.limit, totalItems),
  };
}

export async function getPlacementStudent(
  studentIdentifier: string
): Promise<PlacementStudentListItem> {
  const student = await prisma.studentProfile.findFirst({
    where: {
      OR: [{ userId: studentIdentifier }, { studentId: studentIdentifier }],
      user: {
        is: { role: ROLES.STUDENT, portalType: PORTAL_TYPES.INSIDER },
      },
    },
    select: placementStudentSelect,
  });
  if (!student) {
    throw new AppError('Student profile not found.', 404, 'NOT_FOUND');
  }
  return mapStudent(student);
}

const opportunityInclude = {
  company: {
    select: {
      id: true,
      name: true,
      industrySector: true,
      address: true,
      city: true,
      region: true,
      partnershipStatus: true,
    },
  },
} satisfies Prisma.CompanyCapacityInclude;

type OpportunityRecord = Prisma.CompanyCapacityGetPayload<{
  include: typeof opportunityInclude;
}>;

function mapOpportunity(
  opportunity: OpportunityRecord
): PlacementOpportunityListItem {
  return {
    capacityId: opportunity.id,
    company: opportunity.company,
    title: opportunity.title,
    description: opportunity.description,
    specialization: opportunity.specialization,
    internshipType: opportunity.internshipType,
    availablePositions: opportunity.availablePositions,
    academicYear: opportunity.academicYear,
    totalSlots: opportunity.totalSlots,
    remainingSlots: opportunity.remainingSlots,
    maleCapacity: opportunity.maleCapacity,
    femaleCapacity: opportunity.femaleCapacity,
    minimumGpa: opportunity.minimumGpa,
    requiredSkills: opportunity.requiredSkills,
    applicationDeadline: opportunity.applicationDeadline.toISOString(),
    duration: opportunity.duration,
    location: opportunity.location,
    status: opportunity.status,
  };
}

function buildOpportunityWhere(
  query: PlacementOpportunityListQueryDTO
): Prisma.CompanyCapacityWhereInput {
  const search = query.search?.trim();
  return {
    ...(query.academicYear ? { academicYear: query.academicYear } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(search
      ? {
          OR: [
            { title: { contains: search, mode: 'insensitive' } },
            { specialization: { contains: search, mode: 'insensitive' } },
            { company: { is: { name: { contains: search, mode: 'insensitive' } } } },
          ],
        }
      : {}),
  };
}

export async function listPlacementOpportunities(
  query: PlacementOpportunityListQueryDTO
): Promise<PaginatedResult<PlacementOpportunityListItem>> {
  const where = buildOpportunityWhere(query);
  const [records, totalItems] = await prisma.$transaction([
    prisma.companyCapacity.findMany({
      where,
      include: opportunityInclude,
      orderBy: [{ academicYear: 'desc' }, { createdAt: 'desc' }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.companyCapacity.count({ where }),
  ]);
  return {
    items: records.map(mapOpportunity),
    pagination: paginationMeta(query.page, query.limit, totalItems),
  };
}

export async function getPlacementOpportunity(
  capacityId: string
): Promise<PlacementOpportunityListItem> {
  const record = await prisma.companyCapacity.findUnique({
    where: { id: capacityId },
    include: opportunityInclude,
  });
  if (!record) {
    throw new AppError('Internship opportunity not found.', 404, 'NOT_FOUND');
  }
  return mapOpportunity(record);
}

const placementInclude = {
  student: {
    select: {
      id: true,
      name: true,
      identifier: true,
      email: true,
      studentProfile: {
        select: {
          studentId: true,
          firstName: true,
          middleName: true,
          lastName: true,
          gender: true,
          department: true,
          program: true,
          batch: true,
          cgpa: true,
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
  mentor: {
    select: {
      id: true,
      name: true,
      identifier: true,
      email: true,
      mentorProfile: {
        select: {
          firstName: true,
          middleName: true,
          lastName: true,
        },
      },
    },
  },
  supervisor: {
    select: {
      id: true,
      name: true,
      identifier: true,
      email: true,
    },
  },
  assignedBy: { select: { id: true, name: true } },
} satisfies Prisma.PlacementInclude;

type PlacementRecord = Prisma.PlacementGetPayload<{
  include: typeof placementInclude;
}>;

function mapPlacementPerson(
  person: {
    id: string;
    name: string;
    identifier: string;
    email: string;
  },
  profileName?: {
    firstName: string;
    middleName: string | null;
    lastName: string;
  } | null
) {
  return {
    id: person.id,
    fullName: profileName ? fullName(profileName) : person.name,
    identifier: person.identifier,
    email: person.email,
  };
}

function mapPlacement(placement: PlacementRecord): PlacementRecordDTO {
  const studentProfile = placement.student.studentProfile;
  return {
    id: placement.id,
    student: {
      ...mapPlacementPerson(placement.student, studentProfile),
      studentId: studentProfile?.studentId ?? null,
      gender: studentProfile?.gender ?? null,
      department: studentProfile?.department ?? null,
      program: studentProfile?.program ?? null,
      batch: studentProfile?.batch ?? null,
      cgpa: studentProfile?.cgpa ?? null,
    },
    company: placement.company,
    mentor: placement.mentor
      ? mapPlacementPerson(placement.mentor, placement.mentor.mentorProfile)
      : null,
    supervisor: placement.supervisor
      ? mapPlacementPerson(placement.supervisor)
      : null,
    applicationId: placement.applicationId,
    academicYear: placement.academicYear,
    startDate: placement.startDate.toISOString(),
    endDate: placement.endDate.toISOString(),
    status: placement.status,
    assignmentLetterUrl: placement.assignmentLetterUrl,
    assignedBy: placement.assignedBy,
    createdAt: placement.createdAt.toISOString(),
    updatedAt: placement.updatedAt.toISOString(),
  };
}

export async function listPlacements(
  query: PlacementListQueryDTO
): Promise<PaginatedResult<PlacementRecordDTO>> {
  const where: Prisma.PlacementWhereInput = {
    ...(query.academicYear ? { academicYear: query.academicYear } : {}),
    ...(query.status ? { status: query.status } : {}),
  };
  const [records, totalItems] = await prisma.$transaction([
    prisma.placement.findMany({
      where,
      include: placementInclude,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.placement.count({ where }),
  ]);
  return {
    items: records.map(mapPlacement),
    pagination: paginationMeta(query.page, query.limit, totalItems),
  };
}

export async function getPlacement(
  placementId: string
): Promise<PlacementRecordDTO> {
  const placement = await prisma.placement.findUnique({
    where: { id: placementId },
    include: placementInclude,
  });
  if (!placement) {
    throw new AppError('Placement record not found.', 404, 'NOT_FOUND');
  }
  return mapPlacement(placement);
}

const applicationInclude = {
  student: {
    select: {
      id: true,
      email: true,
      name: true,
      studentProfile: {
        select: {
          studentId: true,
          firstName: true,
          middleName: true,
          lastName: true,
          gender: true,
          cgpa: true,
          department: true,
          program: true,
          batch: true,
        },
      },
    },
  },
  capacity: {
    select: {
      id: true,
      title: true,
      academicYear: true,
      totalSlots: true,
      remainingSlots: true,
      minimumGpa: true,
      requiredSkills: true,
      location: true,
      company: { select: { id: true, name: true } },
    },
  },
} satisfies Prisma.InternshipApplicationInclude;

type ApplicationRecord = Prisma.InternshipApplicationGetPayload<{
  include: typeof applicationInclude;
}>;

function mapApplication(application: ApplicationRecord): PlacementApplicationDTO {
  const studentProfile = application.student.studentProfile;
  return {
    id: application.id,
    student: {
      userId: application.student.id,
      studentId: studentProfile?.studentId ?? null,
      fullName: studentProfile
        ? fullName(studentProfile)
        : application.student.name,
      email: application.student.email,
      gender: studentProfile?.gender ?? null,
      cgpa: studentProfile?.cgpa ?? application.cgpaSnapshot,
      department: studentProfile?.department ?? '',
      program: studentProfile?.program ?? '',
      batch: studentProfile?.batch ?? '',
    },
    opportunity: {
      capacityId: application.capacity.id,
      title: application.capacity.title,
      companyId: application.capacity.company.id,
      companyName: application.capacity.company.name,
      academicYear: application.capacity.academicYear,
      totalSlots: application.capacity.totalSlots,
      remainingSlots: application.capacity.remainingSlots,
      minimumGpa: application.capacity.minimumGpa,
      requiredSkills: application.capacity.requiredSkills,
      location: application.capacity.location,
    },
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
    reviewedById: application.reviewedById,
    reviewNote: application.reviewNote,
    reviewedAt: application.reviewedAt?.toISOString() ?? null,
    createdAt: application.createdAt.toISOString(),
    updatedAt: application.updatedAt.toISOString(),
  };
}

function buildApplicationWhere(
  query: Pick<PlacementApplicationListQueryDTO, 'academicYear' | 'status'>
): Prisma.InternshipApplicationWhereInput {
  return {
    ...(query.status ? { status: query.status } : {}),
    ...(query.academicYear
      ? { capacity: { is: { academicYear: query.academicYear } } }
      : {}),
  };
}

async function getEligibleApplicationBatches(): Promise<string[]> {
  const setting = await prisma.internshipApplicationCycleSetting.findUnique({
    where: { id: GLOBAL_APPLICATION_CYCLE_SETTING_ID },
    select: { eligibleBatches: true },
  });
  return setting?.eligibleBatches ?? [];
}

export async function listPlacementAcademicYears(): Promise<string[]> {
  const capacities = await prisma.companyCapacity.findMany({
    distinct: ['academicYear'],
    orderBy: { academicYear: 'desc' },
    select: { academicYear: true },
  });
  return capacities.map(({ academicYear }) => academicYear);
}

export async function listPlacementApplications(
  query: PlacementApplicationListQueryDTO
): Promise<PaginatedResult<PlacementApplicationDTO>> {
  const where = buildApplicationWhere(query);
  try {
    const [records, totalItems] = await prisma.$transaction([
      prisma.internshipApplication.findMany({
        where,
        include: applicationInclude,
        orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.internshipApplication.count({ where }),
    ]);
    return {
      items: records.map(mapApplication),
      pagination: paginationMeta(query.page, query.limit, totalItems),
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2021'
    ) {
      throw new AppError(
        'Persistent application records are unavailable until the additive placement migration is applied.',
        503,
        'SERVICE_UNAVAILABLE'
      );
    }
    throw error;
  }
}

export async function listPlacementApplicationStudentGroups(
  query: PlacementApplicationStudentGroupsQueryDTO
): Promise<PaginatedResult<PlacementApplicationStudentGroupDTO>> {
  const eligibleBatches = await getEligibleApplicationBatches();
  const academicYearWhere = buildApplicationWhere({
    academicYear: query.academicYear,
  });
  const applicationsWhere = buildApplicationWhere(query);
  const activeStudentUserWhere: Prisma.UserWhereInput = {
    role: ROLES.STUDENT,
    portalType: PORTAL_TYPES.INSIDER,
    status: 'ACTIVE',
  };
  const studentWhere: Prisma.StudentProfileWhereInput = {
    enrollmentStatus: 'ACTIVE',
    batch: { in: eligibleBatches },
    user: {
      is: {
        ...activeStudentUserWhere,
        internshipApplications:
          query.participation === 'APPLIED'
            ? { some: applicationsWhere }
            : { none: academicYearWhere },
      },
    },
  };

  try {
    const [records, totalItems] = await prisma.$transaction([
      prisma.studentProfile.findMany({
        where: studentWhere,
        select: {
          ...placementStudentSelect,
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              status: true,
              identifier: true,
              internshipApplications: {
                where: applicationsWhere,
                include: applicationInclude,
                orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }],
              },
            },
          },
        },
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }, { studentId: 'asc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.studentProfile.count({ where: studentWhere }),
    ]);

    return {
      items: records.map((record) => {
        const student = mapStudent(record);
        return {
          student: {
            userId: student.userId,
            studentId: student.studentId,
            fullName: student.fullName,
            email: student.email,
            gender: student.gender,
            cgpa: student.cgpa,
            department: student.department,
            program: student.program,
            batch: student.batch,
          },
          applications: record.user.internshipApplications.map(mapApplication),
        };
      }),
      pagination: paginationMeta(query.page, query.limit, totalItems),
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2021'
    ) {
      throw new AppError(
        'Persistent application records are unavailable until the additive placement migration is applied.',
        503,
        'SERVICE_UNAVAILABLE'
      );
    }
    throw error;
  }
}

export async function getPlacementApplicationSummary(
  query: PlacementApplicationSummaryQueryDTO
): Promise<PlacementApplicationSummaryDTO> {
  const eligibleBatches = await getEligibleApplicationBatches();
  const activeUserWhere: Prisma.UserWhereInput = {
    role: ROLES.STUDENT,
    portalType: PORTAL_TYPES.INSIDER,
    status: 'ACTIVE',
  };
  const activeStudentsWhere: Prisma.StudentProfileWhereInput = {
    enrollmentStatus: 'ACTIVE',
    batch: { in: eligibleBatches },
    user: { is: activeUserWhere },
  };
  const studentsWithApplicationsWhere: Prisma.StudentProfileWhereInput = {
    enrollmentStatus: 'ACTIVE',
    batch: { in: eligibleBatches },
    user: {
      is: {
        ...activeUserWhere,
        internshipApplications: {
          some: buildApplicationWhere({ academicYear: query.academicYear }),
        },
      },
    },
  };

  try {
    const [totalActiveStudents, studentsWithApplications] =
      await prisma.$transaction([
        prisma.studentProfile.count({ where: activeStudentsWhere }),
        prisma.studentProfile.count({ where: studentsWithApplicationsWhere }),
      ]);

    return {
      academicYear: query.academicYear,
      eligibleBatches,
      totalActiveStudents,
      studentsWithApplications,
      studentsWithoutApplications:
        totalActiveStudents - studentsWithApplications,
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2021'
    ) {
      throw new AppError(
        'Persistent application records are unavailable until the additive placement migration is applied.',
        503,
        'SERVICE_UNAVAILABLE'
      );
    }
    throw error;
  }
}

export async function getPlacementApplication(
  applicationId: string
): Promise<PlacementApplicationDTO> {
  try {
    const application = await prisma.internshipApplication.findUnique({
      where: { id: applicationId },
      include: applicationInclude,
    });
    if (!application) {
      throw new AppError('Internship application not found.', 404, 'NOT_FOUND');
    }
    return mapApplication(application);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2021'
    ) {
      throw new AppError(
        'Persistent application records are unavailable until the additive placement migration is applied.',
        503,
        'SERVICE_UNAVAILABLE'
      );
    }
    throw error;
  }
}
