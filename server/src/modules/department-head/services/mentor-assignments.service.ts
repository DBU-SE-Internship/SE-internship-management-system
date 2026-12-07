import { Prisma } from '@prisma/client';
import { prisma } from '../../../config/prisma';
import { PORTAL_TYPES, ROLES, USER_STATUSES } from '../../../shared/constants/roles';
import { AppError } from '../../../shared/utils/AppError';
import type {
  CreateStudentMentorAssignmentDTO,
  StudentMentorAssignmentDTO,
} from '../types/department-head.types';
import {
  countCurrentAssignedStudents,
  toMentorAvailability,
} from './mentor-workload.service';

const assignmentSelect = {
  id: true,
  status: true,
  assignedAt: true,
  student: {
    select: {
      id: true,
      studentProfile: {
        select: {
          studentId: true,
          firstName: true,
          middleName: true,
          lastName: true,
        },
      },
    },
  },
  mentor: {
    select: {
      id: true,
      identifier: true,
      mentorProfile: {
        select: {
          firstName: true,
          middleName: true,
          lastName: true,
        },
      },
    },
  },
  assignedBy: {
    select: {
      id: true,
      name: true,
    },
  },
} satisfies Prisma.StudentMentorAssignmentSelect;

type AssignmentRecord = Prisma.StudentMentorAssignmentGetPayload<{
  select: typeof assignmentSelect;
}>;

type AssignmentTarget = {
  studentUserId: string;
  mentor: {
    capacityEnabled: boolean;
    maximumStudents: number | null;
    user: {
      id: string;
      status: string;
    };
  };
};

function fullName(person: {
  firstName: string;
  middleName: string | null;
  lastName: string;
}): string {
  return [person.firstName, person.middleName, person.lastName]
    .filter((name): name is string => Boolean(name))
    .join(' ');
}

function mapAssignment(
  assignment: AssignmentRecord,
  currentlyAssignedStudents: number
): StudentMentorAssignmentDTO {
  const studentProfile = assignment.student.studentProfile;
  const mentorProfile = assignment.mentor.mentorProfile;
  if (!studentProfile || !mentorProfile) {
    throw new AppError(
      'The assignment references a user without the required student or mentor profile.',
      500,
      'INTERNAL_SERVER_ERROR'
    );
  }

  return {
    id: assignment.id,
    student: {
      userId: assignment.student.id,
      studentId: studentProfile.studentId,
      fullName: fullName(studentProfile),
    },
    mentor: {
      id: assignment.mentor.id,
      staffId: assignment.mentor.identifier,
      fullName: fullName(mentorProfile),
    },
    assignedBy: assignment.assignedBy,
    status: assignment.status,
    assignedAt: assignment.assignedAt.toISOString(),
    currentlyAssignedStudents,
  };
}

function isAssignmentConcurrencyConflict(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    (error.code === 'P2002' || error.code === 'P2034')
  );
}

async function findAssignmentTarget(
  transaction: Prisma.TransactionClient,
  studentId: string,
  mentorId: string
): Promise<AssignmentTarget> {
  const [student, mentor] = await Promise.all([
    transaction.studentProfile.findFirst({
      where: {
        studentId,
        user: {
          is: {
            role: ROLES.STUDENT,
            portalType: PORTAL_TYPES.INSIDER,
          },
        },
      },
      select: {
        userId: true,
      },
    }),
    transaction.mentorProfile.findFirst({
      where: {
        userId: mentorId,
        user: {
          is: {
            role: ROLES.MENTOR,
            portalType: PORTAL_TYPES.INSIDER,
          },
        },
      },
      select: {
        capacityEnabled: true,
        maximumStudents: true,
        user: {
          select: {
            id: true,
            status: true,
          },
        },
      },
    }),
  ]);

  if (!student) {
    throw new AppError('Student profile not found.', 404, 'NOT_FOUND');
  }
  if (!mentor) {
    throw new AppError('Academic mentor not found.', 404, 'NOT_FOUND');
  }
  if (mentor.user.status !== USER_STATUSES.ACTIVE) {
    throw new AppError(
      'The selected mentor is not active.',
      409,
      'CONFLICT'
    );
  }

  return { studentUserId: student.userId, mentor };
}

async function createAssignment(
  transaction: Prisma.TransactionClient,
  studentUserId: string,
  mentor: AssignmentTarget['mentor'],
  assignedById: string
): Promise<StudentMentorAssignmentDTO> {
  const currentlyAssignedStudents = await countCurrentAssignedStudents(
    mentor.user.id,
    transaction
  );
  const availability = toMentorAvailability(
    mentor.capacityEnabled,
    mentor.maximumStudents,
    currentlyAssignedStudents
  );
  if (!availability.canAcceptAdditionalStudents) {
    throw new AppError(
      'The selected mentor has reached their supervision capacity.',
      409,
      'CONFLICT'
    );
  }

  const assignment = await transaction.studentMentorAssignment.create({
    data: {
      studentId: studentUserId,
      mentorId: mentor.user.id,
      assignedById,
      status: 'ACTIVE',
    },
    select: assignmentSelect,
  });

  return mapAssignment(assignment, currentlyAssignedStudents + 1);
}

export async function createStudentMentorAssignment(
  studentId: string,
  input: CreateStudentMentorAssignmentDTO,
  assignedById: string
): Promise<StudentMentorAssignmentDTO> {
  try {
    return await prisma.$transaction(
      async (transaction) => {
        const { studentUserId, mentor } = await findAssignmentTarget(
          transaction,
          studentId,
          input.mentorId
        );

        const existingAssignment =
          await transaction.studentMentorAssignment.findFirst({
            where: {
              studentId: studentUserId,
              status: 'ACTIVE',
            },
            select: { id: true },
          });
        if (existingAssignment) {
          throw new AppError(
            'The student already has an active mentor assignment.',
            409,
            'CONFLICT'
          );
        }

        return createAssignment(
          transaction,
          studentUserId,
          mentor,
          assignedById
        );
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
  } catch (error) {
    if (isAssignmentConcurrencyConflict(error)) {
      throw new AppError(
        'The assignment conflicts with a concurrent update. Refresh the workload and try again.',
        409,
        'CONFLICT'
      );
    }
    throw error;
  }
}

export async function reassignStudentMentorAssignment(
  studentId: string,
  input: CreateStudentMentorAssignmentDTO,
  assignedById: string
): Promise<StudentMentorAssignmentDTO> {
  try {
    return await prisma.$transaction(
      async (transaction) => {
        const { studentUserId, mentor } = await findAssignmentTarget(
          transaction,
          studentId,
          input.mentorId
        );
        const existingAssignment =
          await transaction.studentMentorAssignment.findFirst({
            where: {
              studentId: studentUserId,
              status: 'ACTIVE',
            },
            select: { id: true, mentorId: true },
          });

        if (!existingAssignment) {
          throw new AppError(
            'The student does not have an active mentor assignment to change.',
            409,
            'CONFLICT'
          );
        }
        if (existingAssignment.mentorId === mentor.user.id) {
          throw new AppError(
            'Select a different mentor to change the assignment.',
            409,
            'CONFLICT'
          );
        }

        await transaction.studentMentorAssignment.update({
          where: { id: existingAssignment.id },
          data: {
            status: 'ENDED',
            endedAt: new Date(),
          },
        });

        return createAssignment(
          transaction,
          studentUserId,
          mentor,
          assignedById
        );
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
  } catch (error) {
    if (isAssignmentConcurrencyConflict(error)) {
      throw new AppError(
        'The assignment conflicts with a concurrent update. Refresh the workload and try again.',
        409,
        'CONFLICT'
      );
    }
    throw error;
  }
}
