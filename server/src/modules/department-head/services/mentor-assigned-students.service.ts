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
  academicYear: true,
  status: true,
  startDate: true,
  endDate: true,
  assignmentLetterUrl: true,
  createdAt: true,
  updatedAt: true,
  assignedBy: {
    select: {
      id: true,
      name: true,
    },
  },
  company: {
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
} satisfies Prisma.PlacementSelect;

type AssignedStudentRecord = Prisma.PlacementGetPayload<{
  select: typeof assignedStudentSelect;
}>;

function mapAssignedStudent(
  placement: AssignedStudentRecord
): MentorAssignedStudentDTO {
  const profile = placement.student.studentProfile;
  if (!profile) {
    throw new AppError(
      'An assignment references a student without a student profile.',
      500,
      'INTERNAL_SERVER_ERROR'
    );
  }

  return {
    placementId: placement.id,
    student: {
      id: placement.student.id,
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
      academicYear: placement.academicYear,
      status: placement.status,
      startDate: placement.startDate.toISOString(),
      endDate: placement.endDate.toISOString(),
      assignmentLetterUrl: placement.assignmentLetterUrl,
      createdAt: placement.createdAt.toISOString(),
      updatedAt: placement.updatedAt.toISOString(),
      assignedBy: placement.assignedBy,
    },
    company: placement.company,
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
  const where: Prisma.PlacementWhereInput = {
    mentorId,
    ...(query.status
      ? { status: query.status }
      : query.currentOnly
        ? { status: { in: ['ASSIGNED', 'ACTIVE'] } }
        : {}),
    ...(query.academicYear ? { academicYear: query.academicYear } : {}),
    student: {
      is: {
        role: ROLES.STUDENT,
        portalType: PORTAL_TYPES.INSIDER,
        studentProfile: { isNot: null },
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { identifier: { contains: search, mode: 'insensitive' } },
                {
                  studentProfile: {
                    is: {
                      OR: [
                        { firstName: { contains: search, mode: 'insensitive' } },
                        { middleName: { contains: search, mode: 'insensitive' } },
                        { lastName: { contains: search, mode: 'insensitive' } },
                        { studentId: { contains: search, mode: 'insensitive' } },
                      ],
                    },
                  },
                },
              ],
            }
          : {}),
      },
    },
  };

  const [records, totalItems] = await prisma.$transaction([
    prisma.placement.findMany({
      where,
      select: assignedStudentSelect,
      orderBy: { createdAt: 'desc' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.placement.count({ where }),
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
