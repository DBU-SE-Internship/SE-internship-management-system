import { Prisma } from '@prisma/client';
import { prisma } from '../../../config/prisma';
import { PORTAL_TYPES, ROLES } from '../../../shared/constants/roles';
import { AppError } from '../../../shared/utils/AppError';
import type {
  MentorDetailsDTO,
  MentorListItemDTO,
  MentorListQueryDTO,
  MentorListResultDTO,
} from '../types/department-head.types';

const mentorListSelect = {
  id: true,
  title: true,
  firstName: true,
  middleName: true,
  lastName: true,
  createdAt: true,
  user: {
    select: {
      id: true,
      name: true,
      identifier: true,
      email: true,
      phoneNumber: true,
      status: true,
    },
  },
} satisfies Prisma.MentorProfileSelect;

const mentorDetailsSelect = {
  ...mentorListSelect,
  updatedAt: true,
  user: {
    select: {
      id: true,
      name: true,
      identifier: true,
      email: true,
      phoneNumber: true,
      status: true,
      role: true,
      portalType: true,
      createdAt: true,
      updatedAt: true,
      creator: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  },
} satisfies Prisma.MentorProfileSelect;

type MentorListRecord = Prisma.MentorProfileGetPayload<{
  select: typeof mentorListSelect;
}>;
type MentorDetailsRecord = Prisma.MentorProfileGetPayload<{
  select: typeof mentorDetailsSelect;
}>;

function mapMentorSummary(mentor: MentorListRecord): MentorListItemDTO {
  return {
    id: mentor.user.id,
    profileId: mentor.id,
    staffId: mentor.user.identifier,
    name: mentor.user.name,
    title: mentor.title,
    firstName: mentor.firstName,
    middleName: mentor.middleName,
    lastName: mentor.lastName,
    email: mentor.user.email,
    phoneNumber: mentor.user.phoneNumber,
    status: mentor.user.status,
    createdAt: mentor.createdAt.toISOString(),
  };
}

export async function listAcademicMentors(
  query: MentorListQueryDTO
): Promise<MentorListResultDTO> {
  const search = query.search?.trim();
  const where: Prisma.MentorProfileWhereInput = {
    user: {
      is: {
        role: ROLES.MENTOR,
        portalType: PORTAL_TYPES.INSIDER,
        ...(query.status ? { status: query.status } : {}),
      },
    },
    ...(search
      ? {
          OR: [
            { firstName: { contains: search, mode: 'insensitive' } },
            { middleName: { contains: search, mode: 'insensitive' } },
            { lastName: { contains: search, mode: 'insensitive' } },
            {
              user: {
                is: {
                  name: { contains: search, mode: 'insensitive' },
                },
              },
            },
            {
              user: {
                is: {
                  identifier: { contains: search, mode: 'insensitive' },
                },
              },
            },
          ],
        }
      : {}),
  };

  const [records, totalItems] = await prisma.$transaction([
    prisma.mentorProfile.findMany({
      where,
      select: mentorListSelect,
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.mentorProfile.count({ where }),
  ]);
  const totalPages = Math.max(1, Math.ceil(totalItems / query.limit));

  return {
    items: records.map(mapMentorSummary),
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

export async function getAcademicMentor(
  mentorId: string
): Promise<MentorDetailsDTO> {
  const mentor = await prisma.mentorProfile.findFirst({
    where: {
      userId: mentorId,
      user: {
        is: {
          role: ROLES.MENTOR,
          portalType: PORTAL_TYPES.INSIDER,
        },
      },
    },
    select: mentorDetailsSelect,
  });

  if (!mentor) {
    throw new AppError('Academic mentor not found.', 404, 'NOT_FOUND');
  }

  return {
    ...mapMentorSummary(mentor),
    account: {
      role: 'MENTOR',
      portalType: 'INSIDER',
      createdAt: mentor.user.createdAt.toISOString(),
      updatedAt: mentor.user.updatedAt.toISOString(),
      provisionedBy: mentor.user.creator,
    },
    profile: {
      id: mentor.id,
      title: mentor.title,
      firstName: mentor.firstName,
      middleName: mentor.middleName,
      lastName: mentor.lastName,
      createdAt: mentor.createdAt.toISOString(),
      updatedAt: mentor.updatedAt.toISOString(),
    },
  };
}
