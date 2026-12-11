import 'dotenv/config';
import express, { type Application } from 'express';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import { toNodeHandler } from 'better-auth/node';
import { prisma } from '../../../config/prisma';
import { auth } from '../../../lib/auth';
import { PORTAL_TYPES, ROLES, USER_STATUSES } from '../../../shared/constants/roles';
import { errorHandler, notFoundHandler } from '../../../shared/middleware/errorHandler';
import { authRoutes } from '../../auth';
import { loadPlacementMatchingInput } from '../../department-head/services/placement-matching-data.service';
import studentRoutes from '../student.routes';
import { resetStudentStoreForTests } from '../services/student-store';

function createStudentTestApp(): Application {
  const testApp = express();
  testApp.all('/api/auth/*splat', toNodeHandler(auth));
  testApp.use(express.json());
  testApp.use(express.urlencoded({ extended: true }));
  testApp.use('/api/portal-auth', authRoutes);
  testApp.use('/api/student', studentRoutes);
  testApp.use(notFoundHandler);
  testApp.use(errorHandler);
  return testApp;
}

let server: Server;
let baseUrl = '';

const TEST_PASSWORD = 'StudentTest@12345';

const EMAILS = {
  studentA: 'test.student.a@dbu.edu.et',
  studentB: 'test.student.b@dbu.edu.et',
  studentPending: 'test.student.pending@dbu.edu.et',
  studentInactive: 'test.student.inactive@dbu.edu.et',
  deptHead: 'test.dh.student.suite@dbu.edu.et',
  companyRep: 'test.rep.student.suite@example.com',
} as const;

const TEST_COMPANY_NAMES = [
  'Test Ethio Telecom IT & Cloud',
  'Test Commercial Bank FinTech Hub',
  'Test Chapa Financial Technologies',
  'Test Suspended Systems PLC',
] as const;

const IDS = {
  studentA: '',
  studentB: '',
  studentPending: '',
  deptHead: '',
  companyEthio: '',
  companyCbe: '',
  companyChapa: '',
  companySuspended: '',
  capEthio: '',
  capCbe: '',
  capChapa: '',
  capPending: '',
  capFull: '',
  capSuspended: '',
  capExpired: '',
};

const COOKIES = {
  studentA: '',
  studentB: '',
  studentPending: '',
  studentInactive: '',
  deptHead: '',
  companyRep: '',
};

let previousApplicationCycle: {
  isOpen: boolean;
  eligibleBatches: string[];
} | null = null;

function extractSessionCookie(setCookieHeaders: string[]): string {
  const tokenCookie = setCookieHeaders.find((c) =>
    c.startsWith('better-auth.session_token=')
  );
  assert.ok(tokenCookie, 'Expected better-auth.session_token cookie in Set-Cookie');
  return tokenCookie.split(';')[0];
}

async function cleanupTestData(): Promise<void> {
  const users = await prisma.user.findMany({
    where: { email: { in: Object.values(EMAILS) } },
    select: { id: true },
  });
  const userIds = users.map((user) => user.id);

  if (userIds.length > 0) {
    await prisma.placement.deleteMany({
      where: {
        OR: [{ studentId: { in: userIds } }, { assignedById: { in: userIds } }],
      },
    });
    await prisma.placementRun.deleteMany({
      where: { createdById: { in: userIds } },
    });
  }

  await prisma.internshipApplication.deleteMany({
    where: {
      OR: [
        ...(userIds.length > 0 ? [{ studentId: { in: userIds } }] : []),
        {
          capacity: {
            is: {
              company: {
                is: { name: { in: [...TEST_COMPANY_NAMES] } },
              },
            },
          },
        },
      ],
    },
  });

  await prisma.companyCapacity.deleteMany({
    where: {
      company: {
        is: { name: { in: [...TEST_COMPANY_NAMES] } },
      },
    },
  });

  await prisma.company.deleteMany({
    where: { name: { in: [...TEST_COMPANY_NAMES] } },
  });

  if (userIds.length > 0) {
    await prisma.studentProfile.deleteMany({
      where: { userId: { in: userIds } },
    });
  }

  await prisma.user.deleteMany({
    where: { email: { in: Object.values(EMAILS) } },
  });
}

async function createProvisionedUser(input: {
  name: string;
  email: string;
  identifier: string;
  role: (typeof ROLES)[keyof typeof ROLES];
  portalType: (typeof PORTAL_TYPES)[keyof typeof PORTAL_TYPES];
  status: (typeof USER_STATUSES)[keyof typeof USER_STATUSES];
}): Promise<string> {
  const created = await auth.api.signUpEmail({
    body: {
      name: input.name,
      email: input.email,
      password: TEST_PASSWORD,
      identifier: input.identifier,
      role: input.role,
      portalType: input.portalType,
      status: input.status,
    },
  });

  assert.ok(created?.user, `Failed to provision test user ${input.email}`);

  await prisma.user.update({
    where: { id: created.user.id },
    data: {
      emailVerified: true,
      status: input.status,
    },
  });

  return created.user.id;
}

async function signInAndGetCookie(email: string): Promise<string> {
  const response = await fetch(`${baseUrl}/api/portal-auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: TEST_PASSWORD }),
  });

  assert.equal(
    response.status,
    200,
    `Expected 200 login for ${email}, got ${response.status}`
  );
  return extractSessionCookie(response.headers.getSetCookie());
}

async function createDirectBetterAuthCookie(email: string): Promise<string> {
  const response = await auth.api.signInEmail({
    body: { email, password: TEST_PASSWORD },
    asResponse: true,
  });

  assert.equal(response.status, 200);
  return extractSessionCookie(response.headers.getSetCookie());
}

describe('Student Company Browsing, Applications & Authorization (#26-#33)', () => {
  before(async () => {
    resetStudentStoreForTests();
    previousApplicationCycle =
      await prisma.internshipApplicationCycleSetting.findUnique({
        where: { id: 'global' },
        select: { isOpen: true, eligibleBatches: true },
      });
    await cleanupTestData();

    IDS.studentA = await createProvisionedUser({
      name: 'Student One Test',
      email: EMAILS.studentA,
      identifier: 'UGR/9001/15',
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
      status: USER_STATUSES.ACTIVE,
    });

    IDS.studentB = await createProvisionedUser({
      name: 'Student Two Test',
      email: EMAILS.studentB,
      identifier: 'UGR/9002/15',
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
      status: USER_STATUSES.ACTIVE,
    });

    IDS.studentPending = await createProvisionedUser({
      name: 'Student Pending Password',
      email: EMAILS.studentPending,
      identifier: 'UGR/9003/15',
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
      status: USER_STATUSES.PENDING_PASSWORD_CHANGE,
    });

    await createProvisionedUser({
      name: 'Student Inactive Test',
      email: EMAILS.studentInactive,
      identifier: 'UGR/9004/15',
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
      status: USER_STATUSES.ACTIVE,
    });

    IDS.deptHead = await createProvisionedUser({
      name: 'Dept Head Test',
      email: EMAILS.deptHead,
      identifier: 'STAFF/9005/15',
      role: ROLES.DEPARTMENT_HEAD,
      portalType: PORTAL_TYPES.INSIDER,
      status: USER_STATUSES.ACTIVE,
    });

    await createProvisionedUser({
      name: 'Company Rep Test',
      email: EMAILS.companyRep,
      identifier: 'CORP/9006/15',
      role: ROLES.COMPANY_REP,
      portalType: PORTAL_TYPES.OUTSIDER,
      status: USER_STATUSES.ACTIVE,
    });

    await prisma.studentProfile.createMany({
      data: [
        {
          userId: IDS.studentA,
          studentId: 'UGR/9001/15',
          firstName: 'Student',
          middleName: null,
          lastName: 'One',
          gender: 'MALE',
          department: 'SE',
          program: 'REGULAR',
          batch: '2015',
          enrollmentStatus: 'ACTIVE',
          cgpa: 3.45,
        },
        {
          userId: IDS.studentB,
          studentId: 'UGR/9002/15',
          firstName: 'Student',
          middleName: null,
          lastName: 'Two',
          gender: 'FEMALE',
          department: 'SE',
          program: 'REGULAR',
          batch: '2015',
          enrollmentStatus: 'ACTIVE',
          cgpa: 3.3,
        },
      ],
    });
    await prisma.internshipApplicationCycleSetting.upsert({
      where: { id: 'global' },
      create: {
        id: 'global',
        isOpen: true,
        eligibleBatches: ['2015'],
      },
      update: {
        isOpen: true,
        eligibleBatches: ['2015'],
      },
    });

    const ethioCompany = await prisma.company.create({
      data: {
        name: TEST_COMPANY_NAMES[0],
        industrySector: 'Telecommunications & Cloud',
        address: 'Churchill Avenue, Addis Ababa',
        website: 'https://www.ethiotelecom.et',
        contactEmail: 'internships@ethiotelecom.et',
        contactPhone: '+251-11-550-0100',
        partnershipStatus: 'ACTIVE',
        registeredById: IDS.deptHead,
      },
    });
    const cbeCompany = await prisma.company.create({
      data: {
        name: TEST_COMPANY_NAMES[1],
        industrySector: 'FinTech & Banking',
        address: 'Ras Desta Damtew St, Addis Ababa',
        website: 'https://www.combanketh.et',
        contactEmail: 'talent@cbe.com.et',
        contactPhone: '+251-11-551-5000',
        partnershipStatus: 'ACTIVE',
        registeredById: IDS.deptHead,
      },
    });
    const chapaCompany = await prisma.company.create({
      data: {
        name: TEST_COMPANY_NAMES[2],
        industrySector: 'FinTech & Banking',
        address: 'Bole Medhanialem, Addis Ababa',
        website: 'https://chapa.co',
        contactEmail: 'careers@chapa.co',
        contactPhone: '+251-11-667-8899',
        partnershipStatus: 'ACTIVE',
        registeredById: IDS.deptHead,
      },
    });
    const suspendedCompany = await prisma.company.create({
      data: {
        name: TEST_COMPANY_NAMES[3],
        industrySector: 'Enterprise IT',
        address: 'Piassa, Addis Ababa',
        contactEmail: 'info@suspended.et',
        partnershipStatus: 'SUSPENDED',
        registeredById: IDS.deptHead,
      },
    });

    IDS.companyEthio = ethioCompany.id;
    IDS.companyCbe = cbeCompany.id;
    IDS.companyChapa = chapaCompany.id;
    IDS.companySuspended = suspendedCompany.id;

    const futureDeadline = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const pastDeadline = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
    const approvedAt = new Date();

    const [capEthio, capCbe, capChapa, capPending, capFull, capSuspended, capExpired] =
      await Promise.all([
        prisma.companyCapacity.create({
          data: {
            companyId: IDS.companyEthio,
            title: 'Cloud & Full-Stack Internship',
            description: 'Build cloud-native enterprise software.',
            specialization: 'Full-Stack Web',
            internshipType: 'PAID',
            availablePositions: [
              'Full-Stack Software Intern',
              'Cloud Infrastructure Intern',
            ],
            academicYear: '2026/27',
            totalSlots: 10,
            remainingSlots: 6,
            minimumGpa: 2.75,
            requiredSkills: ['TypeScript', 'React', 'PostgreSQL'],
            criteria: 'Minimum CGPA 2.75 with TypeScript and REST API skills.',
            applicationDeadline: futureDeadline,
            duration: '3 months',
            location: 'Addis Ababa',
            status: 'APPROVED',
            createdById: IDS.deptHead,
            approvedById: IDS.deptHead,
            approvedAt,
          },
        }),
        prisma.companyCapacity.create({
          data: {
            companyId: IDS.companyCbe,
            title: 'Core Banking FinTech Internship',
            description: 'Support core banking and digital payment channels.',
            specialization: 'Backend Systems',
            internshipType: 'PAID',
            availablePositions: ['Core Banking Backend Intern', 'QA Automation Intern'],
            academicYear: '2026/27',
            totalSlots: 8,
            remainingSlots: 4,
            minimumGpa: 3.0,
            requiredSkills: ['TypeScript', 'SQL'],
            criteria: 'Minimum CGPA 3.00 and SQL/Git proficiency.',
            applicationDeadline: futureDeadline,
            duration: '4 months',
            location: 'Addis Ababa',
            status: 'APPROVED',
            createdById: IDS.deptHead,
            approvedById: IDS.deptHead,
            approvedAt,
          },
        }),
        prisma.companyCapacity.create({
          data: {
            companyId: IDS.companyChapa,
            title: 'Payment Gateway SDK Internship',
            description: 'Integrate developer-facing FinTech APIs.',
            specialization: 'API Engineering',
            internshipType: 'PAID',
            availablePositions: ['Payment Gateway SDK Intern'],
            academicYear: '2026/27',
            totalSlots: 5,
            remainingSlots: 2,
            minimumGpa: 2.8,
            requiredSkills: ['Node.js', 'Next.js'],
            criteria: 'Minimum CGPA 2.80 with payment API integration interest.',
            applicationDeadline: futureDeadline,
            duration: '3 months',
            location: 'Addis Ababa',
            status: 'APPROVED',
            createdById: IDS.deptHead,
            approvedById: IDS.deptHead,
            approvedAt,
          },
        }),
        prisma.companyCapacity.create({
          data: {
            companyId: IDS.companyEthio,
            title: 'Pending Approval Capacity',
            description: 'Not yet approved by department head.',
            specialization: 'General SE',
            internshipType: 'ACADEMIC',
            availablePositions: ['Software Intern'],
            academicYear: '2026/27',
            totalSlots: 5,
            remainingSlots: 5,
            criteria: 'Pending Department Head approval.',
            applicationDeadline: futureDeadline,
            duration: '3 months',
            location: 'Addis Ababa',
            status: 'SUBMITTED',
            createdById: IDS.deptHead,
          },
        }),
        prisma.companyCapacity.create({
          data: {
            companyId: IDS.companyChapa,
            title: 'Full Slots Capacity',
            description: 'No open slots remain.',
            specialization: 'Backend',
            internshipType: 'PAID',
            availablePositions: ['Backend Intern'],
            academicYear: '2025/26',
            totalSlots: 3,
            remainingSlots: 0,
            criteria: 'Full capacity.',
            applicationDeadline: futureDeadline,
            duration: '3 months',
            location: 'Addis Ababa',
            status: 'APPROVED',
            createdById: IDS.deptHead,
            approvedById: IDS.deptHead,
            approvedAt,
          },
        }),
        prisma.companyCapacity.create({
          data: {
            companyId: IDS.companySuspended,
            title: 'Suspended Company Capacity',
            description: 'Suspended company.',
            specialization: 'Systems',
            internshipType: 'ACADEMIC',
            availablePositions: ['Systems Intern'],
            academicYear: '2026/27',
            totalSlots: 4,
            remainingSlots: 4,
            criteria: 'Suspended partnership.',
            applicationDeadline: futureDeadline,
            duration: '3 months',
            location: 'Addis Ababa',
            status: 'APPROVED',
            createdById: IDS.deptHead,
            approvedById: IDS.deptHead,
            approvedAt,
          },
        }),
        prisma.companyCapacity.create({
          data: {
            companyId: IDS.companyEthio,
            title: 'Expired Deadline Capacity',
            description: 'Past deadline.',
            specialization: 'QA',
            internshipType: 'ACADEMIC',
            availablePositions: ['QA Intern'],
            academicYear: '2026/27',
            totalSlots: 3,
            remainingSlots: 3,
            criteria: 'Expired.',
            applicationDeadline: pastDeadline,
            duration: '3 months',
            location: 'Addis Ababa',
            status: 'APPROVED',
            createdById: IDS.deptHead,
            approvedById: IDS.deptHead,
            approvedAt,
          },
        }),
      ]);

    IDS.capEthio = capEthio.id;
    IDS.capCbe = capCbe.id;
    IDS.capChapa = capChapa.id;
    IDS.capPending = capPending.id;
    IDS.capFull = capFull.id;
    IDS.capSuspended = capSuspended.id;
    IDS.capExpired = capExpired.id;

    await new Promise<void>((resolve) => {
      const testApp = createStudentTestApp();
      server = testApp.listen(0, () => {
        const address = server.address();
        if (address && typeof address === 'object') {
          baseUrl = `http://127.0.0.1:${address.port}`;
        }
        resolve();
      });
    });

    COOKIES.studentA = await signInAndGetCookie(EMAILS.studentA);
    COOKIES.studentB = await signInAndGetCookie(EMAILS.studentB);
    COOKIES.studentPending = await signInAndGetCookie(EMAILS.studentPending);
    COOKIES.deptHead = await signInAndGetCookie(EMAILS.deptHead);
    COOKIES.companyRep = await signInAndGetCookie(EMAILS.companyRep);

    COOKIES.studentInactive = await createDirectBetterAuthCookie(EMAILS.studentInactive);
    await prisma.user.update({
      where: { email: EMAILS.studentInactive },
      data: { status: USER_STATUSES.INACTIVE },
    });
  });

  after(async () => {
    resetStudentStoreForTests();
    await cleanupTestData();
    if (previousApplicationCycle) {
      await prisma.internshipApplicationCycleSetting.upsert({
        where: { id: 'global' },
        create: {
          id: 'global',
          ...previousApplicationCycle,
        },
        update: previousApplicationCycle,
      });
    } else {
      await prisma.internshipApplicationCycleSetting.deleteMany({
        where: { id: 'global' },
      });
    }
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }
    await prisma.$disconnect();
  });

  it('rejects unauthenticated requests and enforces STUDENT + INSIDER RBAC (#33)', async () => {
    const unauthRes = await fetch(`${baseUrl}/api/student/companies`);
    assert.equal(unauthRes.status, 401);

    const dhRes = await fetch(`${baseUrl}/api/student/companies`, {
      headers: { Cookie: COOKIES.deptHead },
    });
    assert.equal(dhRes.status, 403);

    const repRes = await fetch(`${baseUrl}/api/student/companies`, {
      headers: { Cookie: COOKIES.companyRep },
    });
    assert.equal(repRes.status, 403);
  });

  it('blocks INACTIVE and PENDING_PASSWORD_CHANGE students from restricted actions (#23, #29)', async () => {
    const inactiveRes = await fetch(`${baseUrl}/api/student/companies`, {
      headers: { Cookie: COOKIES.studentInactive },
    });
    assert.equal(inactiveRes.status, 403);

    const pendingEligibility = await fetch(`${baseUrl}/api/student/eligibility`, {
      headers: { Cookie: COOKIES.studentPending },
    });
    assert.equal(pendingEligibility.status, 403);

    const pendingCompanies = await fetch(`${baseUrl}/api/student/companies`, {
      headers: { Cookie: COOKIES.studentPending },
    });
    assert.equal(pendingCompanies.status, 403);

    const pendingSubmit = await fetch(`${baseUrl}/api/student/applications`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: COOKIES.studentPending,
      },
      body: JSON.stringify({ capacityId: IDS.capEthio }),
    });
    assert.equal(pendingSubmit.status, 403);
  });

  it('lists only ACTIVE DB companies with APPROVED capacities and open slots (#26, #27)', async () => {
    const res = await fetch(
      `${baseUrl}/api/student/companies?industrySector=FinTech%20%26%20Banking&sortBy=companyName&order=asc`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(res.status, 200);

    const body = (await res.json()) as {
      success: boolean;
      data: Array<{
        capacityId: string;
        companyName: string;
        partnershipStatus: string;
        status: string;
        remainingSlots: number;
      }>;
      pagination: { totalItems: number };
    };

    assert.equal(body.success, true);
    assert.ok(body.pagination.totalItems >= 2);
    const finTechIds = body.data.map((item) => item.capacityId);
    assert.ok(finTechIds.includes(IDS.capChapa));
    assert.ok(finTechIds.includes(IDS.capCbe));
    assert.ok(!finTechIds.includes(IDS.capFull));
    assert.ok(
      body.data.every(
        (item) =>
          item.partnershipStatus === 'ACTIVE' &&
          item.status === 'APPROVED' &&
          item.remainingSlots > 0
      )
    );

    const filtersRes = await fetch(`${baseUrl}/api/student/companies/filters`, {
      headers: { Cookie: COOKIES.studentA },
    });
    assert.equal(filtersRes.status, 200);
    const filtersBody = (await filtersRes.json()) as {
      data: { sectors: string[]; academicYears: string[] };
    };
    assert.ok(filtersBody.data.sectors.includes('FinTech & Banking'));
    assert.ok(filtersBody.data.academicYears.includes('2026/27'));

    const unapprovedRes = await fetch(
      `${baseUrl}/api/student/companies/${IDS.capPending}`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(unapprovedRes.status, 404);

    const suspendedRes = await fetch(
      `${baseUrl}/api/student/companies/${IDS.capSuspended}`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(suspendedRes.status, 404);

    const invalidQueryRes = await fetch(
      `${baseUrl}/api/student/companies?limit=999`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(invalidQueryRes.status, 422);
  });

  it('persists applications in Prisma, enforces rules & ownership, supports withdrawal/resubmit, and loads into matching (#29-#33)', async () => {
    // 1. Validation error on empty capacityId and expired deadline
    const invalidSubmit = await fetch(`${baseUrl}/api/student/applications`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: COOKIES.studentA,
      },
      body: JSON.stringify({ capacityId: '' }),
    });
    assert.equal(invalidSubmit.status, 422);

    const expiredSubmit = await fetch(`${baseUrl}/api/student/applications`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: COOKIES.studentA,
      },
      body: JSON.stringify({ capacityId: IDS.capExpired }),
    });
    assert.equal(expiredSubmit.status, 400);

    // 2. Upload optional PDF resume & certificate (and verify invalid file / cross-student isolation)
    const badTypeRes = await fetch(`${baseUrl}/api/student/resumes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/octet-stream',
        'X-File-Name': 'malware.exe',
        Cookie: COOKIES.studentA,
      },
      body: Buffer.from('MZ-fake-exe'),
    });
    assert.equal(badTypeRes.status, 400);

    const oversizedRes = await fetch(`${baseUrl}/api/student/resumes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/pdf',
        'X-File-Name': 'large.pdf',
        Cookie: COOKIES.studentA,
      },
      body: Buffer.alloc(5 * 1024 * 1024 + 10, 0x25),
    });
    assert.equal(oversizedRes.status, 413);

    const uploadRes = await fetch(`${baseUrl}/api/student/resumes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/pdf',
        'X-File-Name': 'shambel_cv.pdf',
        Cookie: COOKIES.studentA,
      },
      body: Buffer.from('%PDF-1.4 sample resume'),
    });
    assert.equal(uploadRes.status, 201);
    const uploadBody = (await uploadRes.json()) as {
      data: { fileUrl: string; originalName: string };
    };

    const otherDownloadRes = await fetch(`${baseUrl}${uploadBody.data.fileUrl}`, {
      headers: { Cookie: COOKIES.studentB },
    });
    assert.equal(otherDownloadRes.status, 403);

    const certUploadRes = await fetch(`${baseUrl}/api/student/documents`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/pdf',
        'X-File-Name': 'internship_certificate.pdf',
        Cookie: COOKIES.studentA,
      },
      body: Buffer.from('%PDF-1.4 internship certificate'),
    });
    assert.equal(certUploadRes.status, 201);
    const certUploadBody = (await certUploadRes.json()) as {
      data: { fileUrl: string; originalName: string };
    };

    // 3. Successful application submission persisted in PostgreSQL
    const submitRes = await fetch(`${baseUrl}/api/student/applications`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: COOKIES.studentA,
      },
      body: JSON.stringify({
        capacityId: IDS.capEthio,
        priority: 1,
        preferredPosition: 'Full-Stack Software Intern',
        preferredLocation: 'Addis Ababa',
        skills: ['TypeScript', 'React', 'PostgreSQL'],
        resumeUrl: uploadBody.data.fileUrl,
        resumeFileName: uploadBody.data.originalName,
        previousExperience: '3-month summer web development internship at DBU IT Center.',
        certificateUrl: certUploadBody.data.fileUrl,
        certificateFileName: certUploadBody.data.originalName,
        coverNote: 'Full-stack TypeScript and React experience.',
      }),
    });
    assert.equal(submitRes.status, 201);
    const submitBody = (await submitRes.json()) as {
      success: boolean;
      data: {
        id: string;
        status: string;
        studentId: string;
        capacityId: string;
        opportunityTitle: string;
        companyName: string;
        priority: number;
        preferredLocation: string;
        skills: string[];
        cgpaSnapshot: number | null;
        resumeUrl: string | null;
        previousExperience: string | null;
        certificateUrl: string | null;
        certificateFileName: string | null;
      };
    };
    assert.equal(submitBody.data.status, 'PENDING');
    assert.equal(submitBody.data.studentId, IDS.studentA);
    assert.equal(submitBody.data.capacityId, IDS.capEthio);
    assert.equal(submitBody.data.opportunityTitle, 'Cloud & Full-Stack Internship');
    assert.equal(submitBody.data.companyName, TEST_COMPANY_NAMES[0]);
    assert.equal(submitBody.data.priority, 1);
    assert.equal(submitBody.data.cgpaSnapshot, 3.45);
    assert.deepEqual(submitBody.data.skills, ['TypeScript', 'React', 'PostgreSQL']);
    const applicationId = submitBody.data.id;

    // 4. Verify persistence in DB and reload via GET endpoints
    const dbRow = await prisma.internshipApplication.findUnique({
      where: { id: applicationId },
    });
    assert.ok(dbRow, 'Application must exist in PostgreSQL internship_applications table');
    assert.equal(dbRow.status, 'PENDING');
    assert.equal(dbRow.priority, 1);

    const getByIdRes = await fetch(
      `${baseUrl}/api/student/applications/${applicationId}`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(getByIdRes.status, 200);
    const getByIdBody = (await getByIdRes.json()) as {
      data: { id: string; status: string; capacityId: string };
    };
    assert.equal(getByIdBody.data.id, applicationId);
    assert.equal(getByIdBody.data.status, 'PENDING');

    const companyDetailRes = await fetch(
      `${baseUrl}/api/student/companies/${IDS.capEthio}`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(companyDetailRes.status, 200);
    const companyDetailBody = (await companyDetailRes.json()) as {
      data: {
        title: string;
        description: string;
        specialization: string;
        location: string;
        minimumGpa: number | null;
        requiredSkills: string[];
        hasApplied: boolean;
        applicationStatus: string | null;
      };
    };
    assert.equal(companyDetailBody.data.title, 'Cloud & Full-Stack Internship');
    assert.equal(companyDetailBody.data.location, 'Addis Ababa');
    assert.equal(companyDetailBody.data.minimumGpa, 2.75);
    assert.deepEqual(companyDetailBody.data.requiredSkills, ['TypeScript', 'React', 'PostgreSQL']);
    assert.equal(companyDetailBody.data.hasApplied, true);
    assert.equal(companyDetailBody.data.applicationStatus, 'PENDING');

    // 5. Duplicate priority #1 on another company capacity rejected with 409 Conflict
    const dupPriorityRes = await fetch(`${baseUrl}/api/student/applications`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: COOKIES.studentA,
      },
      body: JSON.stringify({
        capacityId: IDS.capCbe,
        priority: 1,
        preferredLocation: 'Addis Ababa',
        skills: ['TypeScript'],
      }),
    });
    assert.equal(dupPriorityRes.status, 409);

    // 6. Duplicate active application on same capacity rejected with 409 Conflict
    const duplicateRes = await fetch(`${baseUrl}/api/student/applications`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: COOKIES.studentA,
      },
      body: JSON.stringify({
        capacityId: IDS.capEthio,
        priority: 2,
      }),
    });
    assert.equal(duplicateRes.status, 409);

    // 7. Student B ownership & access isolation
    const listBRes = await fetch(`${baseUrl}/api/student/applications`, {
      headers: { Cookie: COOKIES.studentB },
    });
    assert.equal(listBRes.status, 200);
    const listBBody = (await listBRes.json()) as { data: unknown[] };
    assert.equal(listBBody.data.length, 0);

    const getOtherRes = await fetch(
      `${baseUrl}/api/student/applications/${applicationId}`,
      { headers: { Cookie: COOKIES.studentB } }
    );
    assert.equal(getOtherRes.status, 403);

    const withdrawOtherRes = await fetch(
      `${baseUrl}/api/student/applications/${applicationId}/withdraw`,
      {
        method: 'PATCH',
        headers: { Cookie: COOKIES.studentB },
      }
    );
    assert.equal(withdrawOtherRes.status, 403);

    // 8. Student A withdraws their PENDING application
    const withdrawRes = await fetch(
      `${baseUrl}/api/student/applications/${applicationId}/withdraw`,
      {
        method: 'PATCH',
        headers: { Cookie: COOKIES.studentA },
      }
    );
    assert.equal(withdrawRes.status, 200);
    const withdrawBody = (await withdrawRes.json()) as {
      data: { status: string };
    };
    assert.equal(withdrawBody.data.status, 'WITHDRAWN');

    // 9. Withdrawing an already WITHDRAWN application returns 409 Conflict
    const reWithdrawRes = await fetch(
      `${baseUrl}/api/student/applications/${applicationId}/withdraw`,
      {
        method: 'PATCH',
        headers: { Cookie: COOKIES.studentA },
      }
    );
    assert.equal(reWithdrawRes.status, 409);

    // 10. Filtering tracked applications by status=WITHDRAWN returns the persisted withdrawn record
    const trackedRes = await fetch(
      `${baseUrl}/api/student/applications?status=WITHDRAWN`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(trackedRes.status, 200);
    const trackedBody = (await trackedRes.json()) as {
      data: Array<{ id: string; status: string }>;
    };
    assert.equal(trackedBody.data.length, 1);
    assert.equal(trackedBody.data[0].id, applicationId);

    // 11. Resubmission after withdrawal updates the existing record cleanly back to PENDING
    const resubmitRes = await fetch(`${baseUrl}/api/student/applications`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: COOKIES.studentA,
      },
      body: JSON.stringify({
        capacityId: IDS.capEthio,
        priority: 2,
        preferredPosition: 'Cloud Infrastructure Intern',
        preferredLocation: 'Debre Birhan',
        skills: ['TypeScript', 'Docker'],
        coverNote: 'Resubmitted with updated focus.',
      }),
    });
    assert.equal(resubmitRes.status, 201);
    const resubmitBody = (await resubmitRes.json()) as {
      data: {
        id: string;
        status: string;
        priority: number;
        preferredPosition: string | null;
        preferredLocation: string;
      };
    };
    assert.equal(resubmitBody.data.id, applicationId);
    assert.equal(resubmitBody.data.status, 'PENDING');
    assert.equal(resubmitBody.data.priority, 2);
    assert.equal(resubmitBody.data.preferredPosition, 'Cloud Infrastructure Intern');
    assert.equal(resubmitBody.data.preferredLocation, 'Debre Birhan');

    // 12. Withdrawal is rejected when status is non-PENDING (e.g. APPROVED)
    await prisma.internshipApplication.update({
      where: { id: applicationId },
      data: { status: 'APPROVED' },
    });
    const withdrawApprovedRes = await fetch(
      `${baseUrl}/api/student/applications/${applicationId}/withdraw`,
      {
        method: 'PATCH',
        headers: { Cookie: COOKIES.studentA },
      }
    );
    assert.equal(withdrawApprovedRes.status, 409);

    await prisma.internshipApplication.update({
      where: { id: applicationId },
      data: { status: 'PENDING' },
    });

    // 13. Confirm Department Head placement matching loader reads the persisted application
    const matchingRun = await prisma.placementRun.create({
      data: {
        academicYear: '2026/27',
        createdById: IDS.deptHead,
      },
    });

    const previousPersistenceFlag = process.env.PLACEMENT_APPLICATIONS_PERSISTED;
    try {
      process.env.PLACEMENT_APPLICATIONS_PERSISTED = 'true';
      const matchingInput = await loadPlacementMatchingInput(matchingRun.id);
      const loadedApp = matchingInput.applications.find(
        (appItem) => appItem.applicationId === applicationId
      );
      assert.ok(loadedApp, 'Department Head matching loader must see persisted student application');
      assert.equal(loadedApp.student.userId, IDS.studentA);
      assert.equal(loadedApp.capacityId, IDS.capEthio);
      assert.equal(loadedApp.preferenceRank, 2);
      assert.equal(loadedApp.status, 'PENDING');
      assert.equal(loadedApp.preferredLocation, 'Debre Birhan');
      assert.deepEqual(loadedApp.skills, ['TypeScript', 'Docker']);
    } finally {
      if (previousPersistenceFlag === undefined) {
        delete process.env.PLACEMENT_APPLICATIONS_PERSISTED;
      } else {
        process.env.PLACEMENT_APPLICATIONS_PERSISTED = previousPersistenceFlag;
      }
      await prisma.placementRun.delete({ where: { id: matchingRun.id } });
    }

    // 14. Minimum GPA gate blocks Student B (3.30 CGPA vs 3.80 required),
    // while unrecorded CGPA (null) is allowed for Department Head manual review
    await prisma.companyCapacity.update({
      where: { id: IDS.capCbe },
      data: { minimumGpa: 3.8 },
    });
    const belowMinGpaSubmit = await fetch(`${baseUrl}/api/student/applications`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: COOKIES.studentB,
      },
      body: JSON.stringify({ capacityId: IDS.capCbe }),
    });
    assert.equal(belowMinGpaSubmit.status, 403);

    await prisma.studentProfile.update({
      where: { userId: IDS.studentB },
      data: { cgpa: null },
    });
    const nullCgpaSubmit = await fetch(`${baseUrl}/api/student/applications`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: COOKIES.studentB,
      },
      body: JSON.stringify({ capacityId: IDS.capCbe }),
    });
    assert.equal(nullCgpaSubmit.status, 201);
    const nullCgpaBody = (await nullCgpaSubmit.json()) as {
      data: { id: string; cgpaSnapshot: number | null };
    };
    assert.equal(nullCgpaBody.data.cgpaSnapshot, null);
    await prisma.internshipApplication.delete({ where: { id: nullCgpaBody.data.id } });
    await prisma.studentProfile.update({
      where: { userId: IDS.studentB },
      data: { cgpa: 3.3 },
    });
    await prisma.companyCapacity.update({
      where: { id: IDS.capCbe },
      data: { minimumGpa: 3.0 },
    });

    // 15. Ineligible student profile and active DB placement block submissions
    await prisma.studentProfile.update({
      where: { userId: IDS.studentB },
      data: { enrollmentStatus: 'SUSPENDED' },
    });

    const ineligibleSubmit = await fetch(`${baseUrl}/api/student/applications`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: COOKIES.studentB,
      },
      body: JSON.stringify({ capacityId: IDS.capCbe }),
    });
    assert.equal(ineligibleSubmit.status, 403);

    await prisma.placement.create({
      data: {
        studentId: IDS.studentA,
        companyId: IDS.companyCbe,
        academicYear: '2026/27',
        startDate: new Date('2026-11-01T00:00:00.000Z'),
        endDate: new Date('2027-02-01T00:00:00.000Z'),
        status: 'ACTIVE',
        assignedById: IDS.deptHead,
      },
    });

    const activePlacementSubmit = await fetch(
      `${baseUrl}/api/student/applications`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: COOKIES.studentA,
        },
        body: JSON.stringify({ capacityId: IDS.capCbe }),
      }
    );
    assert.equal(activePlacementSubmit.status, 409);
  });

  it('enforces the global application cycle and batch eligibility without hiding submitted applications', async () => {
    const priorApplication = await prisma.internshipApplication.findUnique({
      where: {
        studentId_capacityId: {
          studentId: IDS.studentA,
          capacityId: IDS.capFull,
        },
      },
      select: { id: true },
    });
    const application =
      priorApplication ??
      (await prisma.internshipApplication.create({
        data: {
          studentId: IDS.studentA,
          capacityId: IDS.capFull,
          priority: 5,
          preferredLocation: 'Addis Ababa',
        },
        select: { id: true },
      }));

    try {
      await prisma.internshipApplicationCycleSetting.upsert({
        where: { id: 'global' },
        create: {
          id: 'global',
          isOpen: false,
          eligibleBatches: ['2015'],
        },
        update: {
          isOpen: false,
          eligibleBatches: ['2015'],
        },
      });

      for (const path of [
        '/api/student/companies',
        '/api/student/companies/filters',
        `/api/student/companies/${IDS.capEthio}`,
        '/api/companies/approved-capacities',
        `/api/companies/approved-capacities/${IDS.capEthio}/criteria`,
      ]) {
        const response = await fetch(`${baseUrl}${path}`, {
          headers: { Cookie: COOKIES.studentA },
        });
        assert.equal(response.status, 403, `${path} must be blocked while closed`);
      }

      const closedSubmit = await fetch(`${baseUrl}/api/student/applications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: COOKIES.studentA,
        },
        body: JSON.stringify({ capacityId: IDS.capChapa }),
      });
      assert.equal(closedSubmit.status, 403);

      const applicationsWhileClosed = await fetch(
        `${baseUrl}/api/student/applications`,
        { headers: { Cookie: COOKIES.studentA } }
      );
      assert.equal(applicationsWhileClosed.status, 200);
      const closedApplicationsBody = (await applicationsWhileClosed.json()) as {
        data: Array<{ id: string }>;
      };
      assert.ok(
        closedApplicationsBody.data.some(({ id }) => id === application.id),
        'Previously submitted applications remain visible while the cycle is closed'
      );

      await prisma.internshipApplicationCycleSetting.update({
        where: { id: 'global' },
        data: { isOpen: true, eligibleBatches: ['2016'] },
      });
      const ineligibleCompanies = await fetch(
        `${baseUrl}/api/student/companies`,
        { headers: { Cookie: COOKIES.studentA } }
      );
      assert.equal(ineligibleCompanies.status, 403);
      const ineligibleApprovedCapacities = await fetch(
        `${baseUrl}/api/companies/approved-capacities`,
        { headers: { Cookie: COOKIES.studentA } }
      );
      assert.equal(ineligibleApprovedCapacities.status, 403);
      const applicationsAfterEligibilityChange = await fetch(
        `${baseUrl}/api/student/applications`,
        { headers: { Cookie: COOKIES.studentA } }
      );
      assert.equal(applicationsAfterEligibilityChange.status, 200);
      const changedEligibilityBody =
        (await applicationsAfterEligibilityChange.json()) as {
          data: Array<{ id: string }>;
        };
      assert.ok(
        changedEligibilityBody.data.some(({ id }) => id === application.id),
        'Changing eligible batches must not delete existing applications'
      );

      await prisma.internshipApplicationCycleSetting.update({
        where: { id: 'global' },
        data: { eligibleBatches: ['2015'] },
      });
      const eligibleCompanies = await fetch(
        `${baseUrl}/api/student/companies`,
        { headers: { Cookie: COOKIES.studentA } }
      );
      assert.equal(eligibleCompanies.status, 200);
      const eligibleApprovedCapacities = await fetch(
        `${baseUrl}/api/companies/approved-capacities`,
        { headers: { Cookie: COOKIES.studentA } }
      );
      assert.equal(eligibleApprovedCapacities.status, 200);
    } finally {
      if (!priorApplication) {
        await prisma.internshipApplication.delete({
          where: { id: application.id },
        });
      }
      await prisma.internshipApplicationCycleSetting.upsert({
        where: { id: 'global' },
        create: {
          id: 'global',
          isOpen: true,
          eligibleBatches: ['2015'],
        },
        update: {
          isOpen: true,
          eligibleBatches: ['2015'],
        },
      });
    }
  });
});
