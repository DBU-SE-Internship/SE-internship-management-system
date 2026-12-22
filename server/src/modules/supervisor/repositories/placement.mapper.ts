import type { Prisma } from '@prisma/client';
import type {
  SupervisorPlacementRecord,
  SupervisorTaskRecord,
} from '../types/supervisor.records';

const DEPARTMENT_LABELS: Record<string, string> = {
  SE: 'Software Engineering',
  CS: 'Computer Science',
  DS: 'Data Science',
  IS: 'Information Systems',
  IT: 'Information Technology',
};

const DEFAULT_UNIVERSITY_NAME = 'Debre Berhan University';

export const PLACEMENT_WITH_RELATIONS_INCLUDE = {
  student: {
    select: {
      id: true,
      name: true,
      identifier: true,
      email: true,
      phoneNumber: true,
      studentProfile: {
        select: {
          firstName: true,
          middleName: true,
          lastName: true,
          gender: true,
          department: true,
          batch: true,
          studentId: true,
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
    },
  },
  mentor: {
    select: {
      id: true,
      name: true,
      identifier: true,
      email: true,
      phoneNumber: true,
      mentorProfile: {
        select: {
          title: true,
          firstName: true,
          middleName: true,
          lastName: true,
        },
      },
    },
  },
  supervisor: {
    select: {
      name: true,
      identifier: true,
      email: true,
      phoneNumber: true,
    },
  },
} satisfies Prisma.PlacementInclude;

type PlacementWithRelations = Prisma.PlacementGetPayload<{
  include: typeof PLACEMENT_WITH_RELATIONS_INCLUDE;
}>;

function formatDepartmentDisplay(departmentCode: string | undefined): string {
  if (!departmentCode) {
    return DEPARTMENT_LABELS.SE;
  }
  return DEPARTMENT_LABELS[departmentCode] ?? departmentCode;
}

export function formatStudentDisplayName(
  student: PlacementWithRelations['student']
): string {
  const profile = student.studentProfile;
  if (!profile) {
    return student.name;
  }
  return [profile.firstName, profile.middleName, profile.lastName]
    .filter(Boolean)
    .join(' ');
}

export function formatMentorDisplayName(
  mentor: NonNullable<PlacementWithRelations['mentor']>
): string {
  const profile = mentor.mentorProfile;
  if (!profile) {
    return mentor.name;
  }
  return [profile.title, profile.firstName, profile.middleName, profile.lastName]
    .filter(Boolean)
    .join(' ');
}

export function mapPrismaPlacementRecord(
  placement: PlacementWithRelations
): SupervisorPlacementRecord {
  const profile = placement.student.studentProfile;
  const mentor = placement.mentor;

  return {
    id: placement.id,
    supervisorId: placement.supervisorId ?? '',
    studentId: placement.studentId,
    studentName: formatStudentDisplayName(placement.student),
    studentIdentifier: profile?.studentId ?? placement.student.identifier,
    studentEmail: placement.student.email,
    studentPhoneNumber: placement.student.phoneNumber,
    studentSex: profile?.gender ?? null,
    studentUniversity: DEFAULT_UNIVERSITY_NAME,
    studentDepartment: formatDepartmentDisplay(profile?.department),
    academicYear: placement.academicYear,
    batch: profile?.batch ?? 'N/A',
    companyId: placement.companyId,
    companyName: placement.company.name,
    companySector: placement.company.industrySector,
    companyAddress: placement.company.address,
    advisorId: mentor?.id ?? null,
    advisorName: mentor ? formatMentorDisplayName(mentor) : null,
    advisorIdentifier: mentor?.identifier ?? null,
    advisorEmail: mentor?.email ?? null,
    advisorPhoneNumber: mentor?.phoneNumber ?? null,
    supervisorIdentifier: placement.supervisor?.identifier ?? null,
    supervisorEmail: placement.supervisor?.email ?? null,
    supervisorPhoneNumber: placement.supervisor?.phoneNumber ?? null,
    startDate: placement.startDate.toISOString(),
    endDate: placement.endDate.toISOString(),
    status: placement.status,
  };
}

export const TASK_WITH_RELATIONS_INCLUDE = {
  student: {
    select: {
      name: true,
      identifier: true,
      studentProfile: {
        select: {
          firstName: true,
          middleName: true,
          lastName: true,
          studentId: true,
        },
      },
    },
  },
  evaluation: {
    select: {
      awardedScore: true,
    },
  },
} satisfies Prisma.SupervisorTaskInclude;

type SupervisorTaskWithRelations = Prisma.SupervisorTaskGetPayload<{
  include: typeof TASK_WITH_RELATIONS_INCLUDE;
}>;

export function mapPrismaTaskRecord(
  task: SupervisorTaskWithRelations
): SupervisorTaskRecord {
  const profile = task.student.studentProfile;
  const studentName = profile
    ? [profile.firstName, profile.middleName, profile.lastName]
        .filter(Boolean)
        .join(' ')
    : task.student.name;

  return {
    id: task.id,
    placementId: task.placementId,
    supervisorId: task.supervisorId,
    studentId: task.studentId,
    studentName,
    studentIdentifier: profile?.studentId ?? task.student.identifier,
    taskType: task.taskType,
    projectName: task.projectName,
    title: task.title,
    instructions: task.instructions,
    maxScore: task.maxScore,
    awardedScore: task.evaluation?.awardedScore ?? null,
    dueDate: task.dueDate ? task.dueDate.toISOString() : null,
    attachmentName: task.attachmentName,
    attachmentUrl: task.attachmentUrl,
    attachmentMimeType: task.attachmentMimeType,
    attachmentSizeBytes: task.attachmentSizeBytes,
    status: task.status,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
    cancelledAt: task.cancelledAt ? task.cancelledAt.toISOString() : null,
    cancelReason: task.cancelReason,
  };
}
