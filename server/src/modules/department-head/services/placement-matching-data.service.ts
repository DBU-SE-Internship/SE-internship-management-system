import { Prisma, type PrismaClient } from '@prisma/client';
import { prisma } from '../../../config/prisma';
import { PORTAL_TYPES, ROLES } from '../../../shared/constants/roles';
import { GLOBAL_APPLICATION_CYCLE_SETTING_ID } from '../../../shared/utils/internship-application-cycle';
import { AppError } from '../../../shared/utils/AppError';
import type {
  PlacementMatchingApplicationInput,
  PlacementMatchingInput,
  PlacementMatchingOpportunityInput,
  PlacementMatchingStudentInput,
} from './placement-matching.types';

const matchingApplicationInclude = {
  student: {
    select: {
      id: true,
      name: true,
      email: true,
      identifier: true,
      updatedAt: true,
      role: true,
      portalType: true,
      status: true,
      studentProfile: {
        select: {
          studentId: true,
          firstName: true,
          middleName: true,
          lastName: true,
          gender: true,
          enrollmentStatus: true,
          cgpa: true,
          department: true,
          program: true,
          batch: true,
          updatedAt: true,
        },
      },
    },
  },
  capacity: {
    select: {
      id: true,
      title: true,
      companyId: true,
      academicYear: true,
      status: true,
      totalSlots: true,
      remainingSlots: true,
      maleCapacity: true,
      femaleCapacity: true,
      minimumGpa: true,
      requiredSkills: true,
      applicationDeadline: true,
      location: true,
      updatedAt: true,
      company: {
        select: {
          name: true,
          partnershipStatus: true,
          updatedAt: true,
        },
      },
    },
  },
} satisfies Prisma.InternshipApplicationInclude;

const matchingCapacityInclude = {
  company: {
    select: {
      name: true,
      partnershipStatus: true,
      updatedAt: true,
    },
  },
} satisfies Prisma.CompanyCapacityInclude;

type PlacementMatchingClient = PrismaClient | Prisma.TransactionClient;

export function assertPlacementApplicationPersistenceEnabled(): void {
  if (process.env.PLACEMENT_APPLICATIONS_PERSISTED === 'false') {
    throw new AppError(
      'Automated matching is disabled until student application persistence is integrated and the shared migration is coordinated and applied.',
      503,
      'SERVICE_UNAVAILABLE'
    );
  }
}

function mapStudent(
  user: Prisma.InternshipApplicationGetPayload<{
    include: typeof matchingApplicationInclude;
  }>['student']
): PlacementMatchingStudentInput {
  const profile = user.studentProfile;
  return {
    userId: user.id,
    userUpdatedAt: user.updatedAt.toISOString(),
    studentId: profile?.studentId ?? null,
    fullName: profile
      ? [profile.firstName, profile.middleName, profile.lastName]
          .filter((name): name is string => Boolean(name))
          .join(' ')
      : user.name,
    email: user.email,
    role: user.role,
    portalType: user.portalType,
    accountStatus: user.status,
    profileAvailable: profile !== null,
    profileUpdatedAt: profile?.updatedAt.toISOString() ?? null,
    gender: profile?.gender ?? null,
    enrollmentStatus: profile?.enrollmentStatus ?? null,
    cgpa: profile?.cgpa ?? null,
    department: profile?.department ?? null,
    program: profile?.program ?? null,
    batch: profile?.batch ?? null,
  };
}

function hasGenderCapacity(opportunity: {
  maleCapacity: number | null;
  femaleCapacity: number | null;
}): boolean {
  return opportunity.maleCapacity !== null || opportunity.femaleCapacity !== null;
}

export async function loadPlacementMatchingInput(
  runId: string,
  client: PlacementMatchingClient = prisma
): Promise<PlacementMatchingInput> {
  assertPlacementApplicationPersistenceEnabled();

  try {
    const run = await client.placementRun.findUnique({
      where: { id: runId },
      select: { id: true, academicYear: true, status: true },
    });
    if (!run) {
      throw new AppError('Placement run not found.', 404, 'NOT_FOUND');
    }

    const cycleSetting =
      await client.internshipApplicationCycleSetting.findUnique({
        where: { id: GLOBAL_APPLICATION_CYCLE_SETTING_ID },
        select: { eligibleBatches: true },
      });
    const eligibleBatches = cycleSetting?.eligibleBatches ?? [];

    const [applications, capacities, placements] = await Promise.all([
      client.internshipApplication.findMany({
        where: {
          capacity: { is: { academicYear: run.academicYear } },
          student: {
            is: {
              role: ROLES.STUDENT,
              portalType: PORTAL_TYPES.INSIDER,
              status: 'ACTIVE',
              studentProfile: {
                is: {
                  enrollmentStatus: 'ACTIVE',
                  batch: { in: eligibleBatches },
                },
              },
            },
          },
        },
        include: matchingApplicationInclude,
        orderBy: [
          { studentId: 'asc' },
          { priority: 'asc' },
          { capacityId: 'asc' },
          { id: 'asc' },
        ],
      }),
      client.companyCapacity.findMany({
        where: { academicYear: run.academicYear },
        include: matchingCapacityInclude,
        orderBy: [{ id: 'asc' }],
      }),
      client.placement.findMany({
        where: {
          academicYear: run.academicYear,
          status: { not: 'TERMINATED' },
        },
        select: {
          studentId: true,
          companyId: true,
          applicationId: true,
          student: {
            select: { studentProfile: { select: { gender: true } } },
          },
          application: {
            select: {
              capacity: {
                select: { id: true, academicYear: true, companyId: true },
              },
            },
          },
        },
      }),
    ]);
    const activePlacements = await client.placement.findMany({
      where: { status: { in: ['ASSIGNED', 'ACTIVE'] } },
      select: { studentId: true },
    });
    const eligibleStudentProfiles = await client.studentProfile.findMany({
      where: {
        enrollmentStatus: 'ACTIVE',
        batch: { in: eligibleBatches },
        user: {
          is: {
            role: ROLES.STUDENT,
            portalType: PORTAL_TYPES.INSIDER,
            status: 'ACTIVE',
          },
        },
      },
      select: {
        studentId: true,
        firstName: true,
        middleName: true,
        lastName: true,
        gender: true,
        enrollmentStatus: true,
        cgpa: true,
        department: true,
        program: true,
        batch: true,
        updatedAt: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            identifier: true,
            updatedAt: true,
            role: true,
            portalType: true,
            status: true,
          },
        },
      },
    });

    const opportunities: PlacementMatchingOpportunityInput[] = capacities.map(
      (capacity) => ({
        capacityId: capacity.id,
        title: capacity.title,
        companyId: capacity.companyId,
        companyName: capacity.company.name,
        companyStatus: capacity.company.partnershipStatus,
        academicYear: capacity.academicYear,
        status: capacity.status,
        totalSlots: capacity.totalSlots,
        remainingSlots: capacity.remainingSlots,
        maleCapacity: capacity.maleCapacity,
        femaleCapacity: capacity.femaleCapacity,
        minimumGpa: capacity.minimumGpa,
        requiredSkills: capacity.requiredSkills,
        applicationDeadline: capacity.applicationDeadline.toISOString(),
        location: capacity.location,
        capacityUpdatedAt: capacity.updatedAt.toISOString(),
        companyUpdatedAt: capacity.company.updatedAt.toISOString(),
        genderUsage: {
          known: true,
          maleUsed: 0,
          femaleUsed: 0,
          reasons: [],
        },
      })
    );
    const opportunityById = new Map(
      opportunities.map((opportunity) => [opportunity.capacityId, opportunity])
    );
    const quotaOpportunitiesByCompany = new Map<string, string[]>();
    for (const capacity of capacities) {
      if (!hasGenderCapacity(capacity)) continue;
      const capacityIds =
        quotaOpportunitiesByCompany.get(capacity.companyId) ?? [];
      capacityIds.push(capacity.id);
      quotaOpportunitiesByCompany.set(capacity.companyId, capacityIds);
    }

    const existingPlacementStudentIds = new Set([
      ...placements.map((placement) => placement.studentId),
      ...activePlacements.map((placement) => placement.studentId),
    ]);
    for (const placement of placements) {
      if (!placement.applicationId) {
        const potentiallyAffectedCapacities =
          quotaOpportunitiesByCompany.get(placement.companyId) ?? [];
        for (const capacityId of potentiallyAffectedCapacities) {
          const opportunity = opportunityById.get(capacityId);
          if (!opportunity) continue;
          opportunity.genderUsage.known = false;
          opportunity.genderUsage.reasons.push(
            'A legacy placement for this company and academic year has no originating application, so gender quota usage cannot be attributed reliably.'
          );
        }
        continue;
      }

      const capacity = placement.application?.capacity;
      if (!capacity || capacity.academicYear !== run.academicYear) {
        const potentiallyAffectedCapacities =
          quotaOpportunitiesByCompany.get(placement.companyId) ?? [];
        for (const capacityId of potentiallyAffectedCapacities) {
          const opportunity = opportunityById.get(capacityId);
          if (!opportunity) continue;
          opportunity.genderUsage.known = false;
          opportunity.genderUsage.reasons.push(
            'An existing placement has no usable opportunity link for gender quota accounting.'
          );
        }
        continue;
      }

      const opportunity = opportunityById.get(capacity.id);
      if (placement.companyId !== capacity.companyId) {
        const affectedCompanyIds = new Set([
          placement.companyId,
          capacity.companyId,
        ]);
        for (const companyId of affectedCompanyIds) {
          const potentiallyAffectedCapacities =
            quotaOpportunitiesByCompany.get(companyId) ?? [];
          for (const capacityId of potentiallyAffectedCapacities) {
            const affectedOpportunity = opportunityById.get(capacityId);
            if (!affectedOpportunity) continue;
            affectedOpportunity.genderUsage.known = false;
            affectedOpportunity.genderUsage.reasons.push(
              'An existing placement company does not match its linked application opportunity, so gender quota usage cannot be attributed reliably.'
            );
          }
        }
      }
      if (!opportunity || !hasGenderCapacity(opportunity)) continue;
      const gender = placement.student.studentProfile?.gender;
      if (!gender) {
        opportunity.genderUsage.known = false;
        opportunity.genderUsage.reasons.push(
          'An existing placement has no recorded student gender for quota accounting.'
        );
      } else if (gender === 'MALE') {
        opportunity.genderUsage.maleUsed += 1;
      } else {
        opportunity.genderUsage.femaleUsed += 1;
      }
    }

    const matchingApplications: PlacementMatchingApplicationInput[] =
      applications.map((application) => ({
        candidateId: application.id,
        applicationId: application.id,
        student: mapStudent(application.student),
        capacityId: application.capacityId,
        preferenceRank: application.priority,
        preferredPosition: application.preferredPosition,
        preferredLocation: application.preferredLocation,
        skills: application.skills,
        status: application.status,
        createdAt: application.createdAt.toISOString(),
        updatedAt: application.updatedAt.toISOString(),
      }));
    const studentsWithApplications = new Set(
      applications.map((application) => application.studentId)
    );
    const generatedAt = new Date();
    const availableOpportunities = opportunities.filter(
      (opportunity) =>
        opportunity.status === 'APPROVED' &&
        opportunity.companyStatus === 'ACTIVE' &&
        opportunity.remainingSlots > 0 &&
        Date.parse(opportunity.applicationDeadline) >= generatedAt.getTime()
    );
    const nonApplicantApplications: PlacementMatchingApplicationInput[] = [];
    for (const profile of eligibleStudentProfiles) {
      if (studentsWithApplications.has(profile.user.id)) continue;
      const student: PlacementMatchingStudentInput = {
        userId: profile.user.id,
        userUpdatedAt: profile.user.updatedAt.toISOString(),
        studentId: profile.studentId,
        fullName: [profile.firstName, profile.middleName, profile.lastName]
          .filter((name): name is string => Boolean(name))
          .join(' '),
        email: profile.user.email,
        role: profile.user.role,
        portalType: profile.user.portalType,
        accountStatus: profile.user.status,
        profileAvailable: true,
        profileUpdatedAt: profile.updatedAt.toISOString(),
        gender: profile.gender,
        enrollmentStatus: profile.enrollmentStatus,
        cgpa: profile.cgpa,
        department: profile.department,
        program: profile.program,
        batch: profile.batch,
      };
      const candidateOpportunities =
        availableOpportunities.length > 0 ? availableOpportunities : [null];
      for (const opportunity of candidateOpportunities) {
        const capacityId = opportunity?.capacityId ?? '';
        nonApplicantApplications.push({
          candidateId: `non-applicant:${profile.user.id}:${capacityId || 'none'}`,
          applicationId: null,
          student,
          capacityId,
          preferenceRank: 5,
          preferredPosition: null,
          preferredLocation: '',
          skills: [],
          status: 'NOT_SUBMITTED',
          createdAt: profile.updatedAt.toISOString(),
          updatedAt: profile.updatedAt.toISOString(),
        });
      }
    }

    return {
      academicYear: run.academicYear,
      generatedAt: generatedAt.toISOString(),
      applications: [...matchingApplications, ...nonApplicantApplications],
      opportunities,
      existingPlacementStudentIds,
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2021'
    ) {
      throw new AppError(
        'Persisted placement application data is unavailable until the Phase 2 migration is applied.',
        503,
        'SERVICE_UNAVAILABLE'
      );
    }
    throw error;
  }
}
