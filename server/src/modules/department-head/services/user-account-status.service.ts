import { prisma } from '../../../config/prisma';
import { PORTAL_TYPES, ROLES, USER_STATUSES } from '../../../shared/constants/roles';
import { AppError } from '../../../shared/utils/AppError';
import type { UpdateUserAccountStatusDTO } from '../validations/department-head.validation';

export interface UserAccountStatusUpdateResult {
  id: string;
  status: UpdateUserAccountStatusDTO['status'];
}

async function updateAccountStatus(
  userId: string,
  role: typeof ROLES.STUDENT | typeof ROLES.MENTOR,
  status: UpdateUserAccountStatusDTO['status']
): Promise<UserAccountStatusUpdateResult> {
  const user = await prisma.user.findFirst({
    where: {
      id: userId,
      role,
      portalType: PORTAL_TYPES.INSIDER,
    },
    select: { id: true, status: true },
  });
  if (!user) {
    throw new AppError(
      role === ROLES.STUDENT ? 'Student not found.' : 'Academic mentor not found.',
      404,
      'NOT_FOUND'
    );
  }
  if (
    user.status !== USER_STATUSES.ACTIVE &&
    user.status !== USER_STATUSES.INACTIVE
  ) {
    throw new AppError(
      'Accounts pending their initial password change cannot be activated or deactivated.',
      409,
      'CONFLICT'
    );
  }

  if (user.status !== status) {
    const updated = await prisma.user.updateMany({
      where: {
        id: user.id,
        role,
        portalType: PORTAL_TYPES.INSIDER,
        status: user.status,
      },
      data: { status },
    });
    if (updated.count !== 1) {
      throw new AppError(
        'The account status changed before the update was saved. Reload and retry.',
        409,
        'CONFLICT'
      );
    }
  }

  return { id: user.id, status };
}

export async function updateStudentAccountStatus(
  studentId: string,
  input: UpdateUserAccountStatusDTO
): Promise<UserAccountStatusUpdateResult> {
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
    select: { userId: true },
  });
  if (!student) {
    throw new AppError('Student not found.', 404, 'NOT_FOUND');
  }

  return updateAccountStatus(student.userId, ROLES.STUDENT, input.status);
}

export async function updateMentorAccountStatus(
  mentorId: string,
  input: UpdateUserAccountStatusDTO
): Promise<UserAccountStatusUpdateResult> {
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

  return updateAccountStatus(mentor.id, ROLES.MENTOR, input.status);
}
