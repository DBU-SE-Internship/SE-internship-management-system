import type { Prisma } from '@prisma/client';
import { prisma } from '../../../config/prisma';
import type {
  ListVisitsQueryInput,
  VisitDecision,
  VisitPersistenceRecord,
} from '../types/visits.types';
import {
  formatMentorDisplayName,
  formatStudentDisplayName,
} from './placement.mapper';

const VISIT_INCLUDE = {
  placement: {
    select: {
      supervisorId: true,
      company: {
        select: {
          name: true,
        },
      },
    },
  },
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
} satisfies Prisma.SupervisionVisitInclude;

type PrismaVisitWithRelations = Prisma.SupervisionVisitGetPayload<{
  include: typeof VISIT_INCLUDE;
}>;

function mapVisitRecord(visit: PrismaVisitWithRelations): VisitPersistenceRecord {
  return {
    id: visit.id,
    placementId: visit.placementId,
    placementSupervisorId: visit.placement.supervisorId,
    supervisorId: visit.supervisorId,
    studentId: visit.studentId,
    studentName: formatStudentDisplayName(visit.student),
    studentIdentifier:
      visit.student.studentProfile?.studentId ?? visit.student.identifier,
    advisorId: visit.mentor.id,
    advisorName: formatMentorDisplayName(visit.mentor),
    advisorEmail: visit.mentor.email,
    advisorPhoneNumber: visit.mentor.phoneNumber,
    companyName: visit.placement.company.name,
    scheduledAt: visit.scheduledAt.toISOString(),
    purpose: visit.purpose,
    location: visit.location,
    status: visit.status,
    supervisorNote: visit.supervisorNote,
    proposedRescheduleAt: visit.proposedRescheduleAt
      ? visit.proposedRescheduleAt.toISOString()
      : null,
    respondedAt: visit.respondedAt ? visit.respondedAt.toISOString() : null,
    observations: visit.observations,
    recommendations: visit.recommendations,
    createdAt: visit.createdAt.toISOString(),
    updatedAt: visit.updatedAt.toISOString(),
  };
}

export interface UpdateVisitResponseData {
  visitId: string;
  status: VisitDecision;
  supervisorNote: string | null;
  proposedRescheduleAt: Date | null;
  respondedAt: Date;
}

export interface ISupervisorVisitRepository {
  findVisitsBySupervisor(
    supervisorId: string,
    query: ListVisitsQueryInput
  ): Promise<{ items: VisitPersistenceRecord[]; totalItems: number }>;
  findVisitById(visitId: string): Promise<VisitPersistenceRecord | null>;
  updateVisitResponse(
    data: UpdateVisitResponseData
  ): Promise<VisitPersistenceRecord>;
}

class PrismaSupervisorVisitRepository implements ISupervisorVisitRepository {
  async findVisitsBySupervisor(
    supervisorId: string,
    query: ListVisitsQueryInput
  ): Promise<{ items: VisitPersistenceRecord[]; totalItems: number }> {
    const where: Prisma.SupervisionVisitWhereInput = {
      OR: [{ supervisorId }, { placement: { supervisorId } }],
      ...(query.status ? { status: query.status } : {}),
      ...(query.studentId ? { studentId: query.studentId } : {}),
    };

    const skip = (query.page - 1) * query.limit;

    const [totalItems, visits] = await prisma.$transaction([
      prisma.supervisionVisit.count({ where }),
      prisma.supervisionVisit.findMany({
        where,
        include: VISIT_INCLUDE,
        orderBy: [{ scheduledAt: 'asc' }, { createdAt: 'desc' }],
        skip,
        take: query.limit,
      }),
    ]);

    return {
      items: visits.map(mapVisitRecord),
      totalItems,
    };
  }

  async findVisitById(
    visitId: string
  ): Promise<VisitPersistenceRecord | null> {
    const visit = await prisma.supervisionVisit.findUnique({
      where: { id: visitId },
      include: VISIT_INCLUDE,
    });

    return visit ? mapVisitRecord(visit) : null;
  }

  async updateVisitResponse(
    data: UpdateVisitResponseData
  ): Promise<VisitPersistenceRecord> {
    const updated = await prisma.supervisionVisit.update({
      where: { id: data.visitId },
      data: {
        status: data.status,
        supervisorNote: data.supervisorNote,
        proposedRescheduleAt: data.proposedRescheduleAt,
        respondedAt: data.respondedAt,
      },
      include: VISIT_INCLUDE,
    });

    return mapVisitRecord(updated);
  }
}

export const supervisorVisitRepository: ISupervisorVisitRepository =
  new PrismaSupervisorVisitRepository();
