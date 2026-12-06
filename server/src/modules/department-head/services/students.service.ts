import { Prisma } from '@prisma/client';
import { prisma } from '../../../config/prisma';
import { PORTAL_TYPES, ROLES } from '../../../shared/constants/roles';
import { AppError } from '../../../shared/utils/AppError';
import type {
  DepartmentHeadStudentListItemDTO,
  DepartmentHeadStudentListResultDTO,
  DepartmentHeadStudentProfileDTO,
  StudentListQueryDTO,
} from '../types/department-head.types';

const currentMentorAssignmentWhere = {
  status: { in: ['ASSIGNED', 'ACTIVE'] },
  mentorId: { not: null },
  mentor: {
    is: {
      role: ROLES.MENTOR,
      portalType: PORTAL_TYPES.INSIDER,
      mentorProfile: { isNot: null },
    },
  },
} satisfies Prisma.PlacementWhereInput;

const studentListSelect = {
  id: true,
  studentId: true,
  firstName: true,
  middleName: true,
  lastName: true,
  gender: true,
  department: true,
  program: true,
  batch: true,
  enrollmentStatus: true,
  user: {
    select: {
      id: true,
      name: true,
      status: true,
      studentPlacements: {
        where: currentMentorAssignmentWhere,
        select: {
          createdAt: true,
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
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 1,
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
  const mentor = student.user.studentPlacements[0]?.mentor;
  if (!mentor) return null;

  const profileName = mentor.mentorProfile
    ? getFullName(mentor.mentorProfile)
    : '';

  return {
    id: mentor.id,
    name: profileName || mentor.name,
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
    // StudentProfile has no persisted cumulative GPA field yet.
    cgpa: null,
    // The registered student record stores its cohort in `batch`.
    academicYear: student.batch,
    studentStatus: student.enrollmentStatus,
    accountStatus: student.user.status,
    mentorAssignmentStatus: assignedMentor ? 'ASSIGNED' : 'NOT_ASSIGNED',
    assignedMentor,
  };
}

function buildStudentWhere(
  query: StudentListQueryDTO
): Prisma.StudentProfileWhereInput {
  const search = query.search?.trim();
  const studentUserWhere: Prisma.UserWhereInput = {
    role: ROLES.STUDENT,
    portalType: PORTAL_TYPES.INSIDER,
    ...(query.mentorAssignmentStatus === 'ASSIGNED'
      ? { studentPlacements: { some: currentMentorAssignmentWhere } }
      : query.mentorAssignmentStatus === 'NOT_ASSIGNED'
        ? { studentPlacements: { none: currentMentorAssignmentWhere } }
        : {}),
  };

  return {
    user: { is: studentUserWhere },
    ...(query.academicYear ? { batch: query.academicYear } : {}),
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
                    { name: { contains: search, mode: 'insensitive' } },
                    { identifier: { contains: search, mode: 'insensitive' } },
                  ],
                },
              },
            },
          ],
        }
      : {}),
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

