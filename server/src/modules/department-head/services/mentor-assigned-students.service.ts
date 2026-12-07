import { Prisma } from '@prisma/client';
import { prisma } from '../../../config/prisma';
import { PORTAL_TYPES, ROLES } from '../../../shared/constants/roles';
import { AppError } from '../../../shared/utils/AppError';
import type {
  MentorAssignedStudentDTO,
  MentorAssignedStudentsQueryDTO,
  MentorAssignedStudentsResultDTO,
} from '../types/department-head.types';

const assignedStudentSelect = {
  id: true,
  status: true,
  assignedAt: true,
  endedAt: true,
  assignedBy: {
    select: {
      id: true,
      name: true,
    },
  },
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
          program: true,
          batch: true,
        },
      },
    },
  },
} satisfies Prisma.StudentMentorAssignmentSelect;

type AssignedStudentRecord = Prisma.StudentMentorAssignmentGetPayload<{
  select: typeof assignedStudentSelect;
}>;

function mapAssignedStudent(
  assignment: AssignedStudentRecord
): MentorAssignedStudentDTO {
  const profile = assignment.student.studentProfile;
  if (!profile) {
    throw new AppError(
      'A mentor assignment references a student without a student profile.',
      500,
      'INTERNAL_SERVER_ERROR'
    );
  }

  return {
    assignmentId: assignment.id,
    student: {
      id: assignment.student.id,
      name: [profile.firstName, profile.middleName, profile.lastName]
        .filter((name): name is string => Boolean(name))
        .join(' '),
      studentId: profile.studentId,
      department: profile.department,
      program: profile.program,
      batch: profile.batch,
      cgpa: null,
    },
    assignment: {
      status: assignment.status,
      assignedAt: assignment.assignedAt.toISOString(),
      endedAt: assignment.endedAt?.toISOString() ?? null,
      assignedBy: assignment.assignedBy,
    },
  };
}

export async function listMentorAssignedStudents(
  mentorId: string,
  query: MentorAssignedStudentsQueryDTO
): Promise<MentorAssignedStudentsResultDTO> {
  const mentor = await prisma.user.findFirst({
    where: {
      id: mentorId,
      role: ROLES.MENTOR,
      portalType: PORTAL_TYPES.INSIDER,
      mentorProfile: { isNot: null },
    },
    select: { id: true },
  });

  if (!mentor) {
    throw new AppError('Academic mentor not found.', 404, 'NOT_FOUND');
  }

  const search = query.search?.trim();
  const profileSearchWhere: Prisma.StudentProfileWhereInput = {
    OR: [
      { firstName: { contains: search ?? '', mode: 'insensitive' } },
      { middleName: { contains: search ?? '', mode: 'insensitive' } },
      { lastName: { contains: search ?? '', mode: 'insensitive' } },
      { studentId: { contains: search ?? '', mode: 'insensitive' } },
    ],
  };
  const where: Prisma.StudentMentorAssignmentWhereInput = {
    mentorId,
    ...(query.status
      ? { status: query.status }
      : query.currentOnly
        ? { status: 'ACTIVE' }
        : {}),
    student: {
      is: {
        role: ROLES.STUDENT,
        portalType: PORTAL_TYPES.INSIDER,
        studentProfile: {
          is: {
            ...(query.academicYear ? { batch: query.academicYear } : {}),
          },
        },
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { identifier: { contains: search, mode: 'insensitive' } },
                { studentProfile: { is: profileSearchWhere } },
              ],
            }
          : {}),
      },
    },
  };

  const [records, totalItems] = await prisma.$transaction([
    prisma.studentMentorAssignment.findMany({
      where,
      select: assignedStudentSelect,
      orderBy: [{ assignedAt: 'desc' }, { id: 'desc' }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.studentMentorAssignment.count({ where }),
  ]);
  const totalPages = Math.max(1, Math.ceil(totalItems / query.limit));

  return {
    items: records.map(mapAssignedStudent),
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
