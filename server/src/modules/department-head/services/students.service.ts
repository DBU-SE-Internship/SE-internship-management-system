import { Prisma } from '@prisma/client';
import { prisma } from '../../../config/prisma';
import { PORTAL_TYPES, ROLES } from '../../../shared/constants/roles';
import { AppError } from '../../../shared/utils/AppError';
import type {
  DepartmentHeadStudentListItemDTO,
  DepartmentHeadStudentListResultDTO,
  DepartmentHeadStudentPlacementDTO,
  DepartmentHeadStudentProfileDTO,
  StudentListQueryDTO,
} from '../types/department-head.types';

const currentMentorAssignmentWhere = {
  status: 'ACTIVE',
} satisfies Prisma.StudentMentorAssignmentWhereInput;

const studentPlacementSelect = {
  id: true,
  capacityId: true,
  companyId: true,
  academicYear: true,
  status: true,
  startDate: true,
  endDate: true,
  updatedAt: true,
  company: { select: { name: true } },
  capacity: { select: { title: true } },
  application: {
    select: {
      capacity: { select: { id: true, title: true } },
    },
  },
} satisfies Prisma.PlacementSelect;

const studentListSelect = {
  id: true,
  studentId: true,
  firstName: true,
  middleName: true,
  lastName: true,
  gender: true,
  cgpa: true,
  department: true,
  program: true,
  batch: true,
  enrollmentStatus: true,
  user: {
    select: {
      id: true,
      name: true,
      status: true,
      studentMentorAssignments: {
        where: currentMentorAssignmentWhere,
        select: {
          mentor: {
            select: {
              id: true,
              name: true,
              mentorProfile: {
                select: {
                  firstName: true,
                  middleName: true,
                  lastName: true,
                },
              },
            },
          },
        },
        orderBy: [{ assignedAt: 'desc' }, { id: 'desc' }],
        take: 1,
      },
      studentPlacements: {
        where: { status: { in: ['ASSIGNED', 'ACTIVE', 'TERMINATED'] } },
        select: studentPlacementSelect,
        orderBy: [{ updatedAt: 'desc' }],
      },
    },
  },
} satisfies Prisma.StudentProfileSelect;

const studentDetailsSelect = {
  ...studentListSelect,
  user: {
    ...studentListSelect.user,
    select: {
      ...studentListSelect.user.select,
      email: true,
      phoneNumber: true,
    },
  },
} satisfies Prisma.StudentProfileSelect;

type StudentListRecord = Prisma.StudentProfileGetPayload<{
  select: typeof studentListSelect;
}>;
type StudentDetailsRecord = Prisma.StudentProfileGetPayload<{
  select: typeof studentDetailsSelect;
}>;

function getFullName(student: {
  firstName: string;
  middleName: string | null;
  lastName: string;
}): string {
  return [student.firstName, student.middleName, student.lastName]
    .filter((name): name is string => Boolean(name))
    .join(' ');
}

function mapAssignedMentor(
  student: StudentListRecord
): DepartmentHeadStudentListItemDTO['assignedMentor'] {
  const mentor = student.user.studentMentorAssignments[0]?.mentor;
  if (!mentor) return null;

  const profileName = mentor.mentorProfile
    ? getFullName(mentor.mentorProfile)
    : '';

  return {
    id: mentor.id,
    name: profileName || mentor.name,
  };
}

function mapStudentPlacement(
  student: StudentListRecord
): DepartmentHeadStudentPlacementDTO | null {
  const placements = student.user.studentPlacements;
  const placement =
    placements.find(
      (record) => record.status === 'ASSIGNED' || record.status === 'ACTIVE'
    ) ??
    placements.find((record) => record.status === 'COMPLETED');
  if (!placement) return null;

  return {
    placementId: placement.id,
    capacityId:
      placement.capacityId ?? placement.application?.capacity.id ?? null,
    companyId: placement.companyId,
    companyName: placement.company.name,
    internshipTitle:
      placement.capacity?.title ??
      placement.application?.capacity.title ??
      null,
    academicYear: placement.academicYear,
    status: placement.status,
    startDate: placement.startDate.toISOString(),
    endDate: placement.endDate.toISOString(),
  };
}

function mapStudentSummary(
  student: StudentListRecord
): DepartmentHeadStudentListItemDTO {
  const assignedMentor = mapAssignedMentor(student);

  return {
    id: student.user.id,
    studentId: student.studentId,
    fullName: getFullName(student),
    gender: student.gender,
    cgpa: student.cgpa,
    academicYear: student.batch,
    studentStatus: student.enrollmentStatus,
    accountStatus: student.user.status,
    mentorAssignmentStatus: assignedMentor ? 'ASSIGNED' : 'NOT_ASSIGNED',
    assignedMentor,
    placement: mapStudentPlacement(student),
  };
}

function buildStudentWhere(
  query: StudentListQueryDTO
): Prisma.StudentProfileWhereInput {
  const search = query.search?.trim();
  const filters: Prisma.StudentProfileWhereInput[] = [];
  if (query.academicYear) {
    filters.push({
      OR: [
        { batch: query.academicYear },
        { batch: { startsWith: `${query.academicYear} ` } },
      ],
    });
  }
  if (search) {
    filters.push({
      OR: [
        { studentId: { contains: search, mode: 'insensitive' } },
        { firstName: { contains: search, mode: 'insensitive' } },
        { middleName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        {
          user: {
            is: {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { identifier: { contains: search, mode: 'insensitive' } },
              ],
            },
          },
        },
      ],
    });
  }
  const studentUserWhere: Prisma.UserWhereInput = {
    role: ROLES.STUDENT,
    portalType: PORTAL_TYPES.INSIDER,
    ...(query.mentorAssignmentStatus === 'ASSIGNED'
      ? { studentMentorAssignments: { some: currentMentorAssignmentWhere } }
      : query.mentorAssignmentStatus === 'NOT_ASSIGNED'
        ? { studentMentorAssignments: { none: currentMentorAssignmentWhere } }
        : {}),
  };

  return {
    user: { is: studentUserWhere },
    ...(filters.length > 0 ? { AND: filters } : {}),
  };
}

export async function listDepartmentHeadStudents(
  query: StudentListQueryDTO
): Promise<DepartmentHeadStudentListResultDTO> {
  const where = buildStudentWhere(query);
  const [records, totalItems] = await prisma.$transaction([
    prisma.studentProfile.findMany({
      where,
      select: studentListSelect,
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }, { studentId: 'asc' }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.studentProfile.count({ where }),
  ]);
  const totalPages = Math.max(1, Math.ceil(totalItems / query.limit));

  return {
    items: records.map(mapStudentSummary),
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

export async function getDepartmentHeadStudentProfile(
  studentId: string
): Promise<DepartmentHeadStudentProfileDTO> {
  const student = await prisma.studentProfile.findFirst({
    where: {
      studentId,
      user: {
        is: {
          role: ROLES.STUDENT,
          portalType: PORTAL_TYPES.INSIDER,
        },
      },
    },
    select: studentDetailsSelect,
  });

  if (!student) {
    throw new AppError('Student profile not found.', 404, 'NOT_FOUND');
  }

  return {
    ...mapStudentSummary(student),
    profileId: student.id,
    email: student.user.email,
    phoneNumber: student.user.phoneNumber,
    department: student.department,
    program: student.program,
  };
}

