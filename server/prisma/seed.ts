import 'dotenv/config';
import { hashPassword } from 'better-auth/crypto';
import { prisma } from '../src/config/prisma';
import {
  PORTAL_TYPES,
  ROLES,
  USER_STATUSES,
  type PortalType,
  type Role,
} from '../src/shared/constants/roles';

interface AccountSpec {
  id: string;
  role: Role;
  email: string;
  password: string;
  identifier: string;
  name: string;
  portalType: PortalType;
  phoneNumber?: string;
}

const ACADEMIC_YEAR = '2026';

const COMPANY_SPECS = [
  {
    id: 'cmp-01',
    name: 'SEIMS Demo Company',
    sector: 'Software Engineering',
    city: 'Addis Ababa',
    region: 'Addis Ababa',
    address: 'Bole Sub-City, Woreda 03, Addis Ababa',
    tin: 'DBU-TIN-000101',
    website: 'https://demo-company.example.com',
    email: 'contact@demo-company.example',
    phone: '+251911100101',
    title: 'Full-Stack Software Engineering Internship',
    specialization: 'Full-Stack Web Development',
    positions: ['Full-Stack Software Intern', 'Backend Engineering Intern', 'QA & DevOps Intern'],
    skills: ['TypeScript', 'React', 'Node.js', 'PostgreSQL'],
    minGpa: 2.75,
    internshipType: 'PAID' as const,
  },
  {
    id: 'cmp-02',
    name: 'Ethio Telecom IT Division',
    sector: 'Telecommunications & Software',
    city: 'Addis Ababa',
    region: 'Addis Ababa',
    address: 'Churchill Road, Lideta, Addis Ababa',
    tin: 'DBU-TIN-000102',
    website: 'https://www.ethiotelecom.et',
    email: 'internships@ethiotelecom.et',
    phone: '+251911100102',
    title: 'Enterprise Systems Engineering Intern',
    specialization: 'Enterprise Backend Systems',
    positions: ['Backend Engineering Intern', 'Database Reliability Intern'],
    skills: ['Java', 'PostgreSQL', 'Docker', 'REST APIs'],
    minGpa: 3.0,
    internshipType: 'PAID' as const,
  },
  {
    id: 'cmp-03',
    name: 'Commercial Bank of Ethiopia Tech Hub',
    sector: 'FinTech & Banking',
    city: 'Addis Ababa',
    region: 'Addis Ababa',
    address: 'Ras Abebe Aregay Street, Addis Ababa',
    tin: 'DBU-TIN-000103',
    website: 'https://www.combanketh.et',
    email: 'techhub@cbe.example.et',
    phone: '+251911100103',
    title: 'Core Banking & FinTech Intern',
    specialization: 'FinTech & Distributed Systems',
    positions: ['FinTech Software Intern', 'API Integration Intern', 'Mobile Banking Intern'],
    skills: ['TypeScript', 'Node.js', 'SQL', 'Security'],
    minGpa: 3.1,
    internshipType: 'PAID' as const,
  },
  {
    id: 'cmp-04',
    name: 'INSA Software Engineering Center',
    sector: 'Cybersecurity & Systems',
    city: 'Addis Ababa',
    region: 'Addis Ababa',
    address: 'Wollo Sefer, Bole, Addis Ababa',
    tin: 'DBU-TIN-000104',
    website: 'https://www.insa.gov.et',
    email: 'training@insa.example.et',
    phone: '+251911100104',
    title: 'Secure Systems & Network Engineering Intern',
    specialization: 'Cybersecurity & Systems Engineering',
    positions: ['Security Engineering Intern', 'Systems Developer Intern'],
    skills: ['Python', 'Linux', 'Network Security', 'C++'],
    minGpa: 3.0,
    internshipType: 'ACADEMIC' as const,
  },
  {
    id: 'cmp-05',
    name: 'Chapa Financial Technologies',
    sector: 'Payment Infrastructure',
    city: 'Addis Ababa',
    region: 'Addis Ababa',
    address: 'Kazanchis Business District, Addis Ababa',
    tin: 'DBU-TIN-000105',
    website: 'https://chapa.co',
    email: 'careers@chapa.example.co',
    phone: '+251911100105',
    title: 'Payment Gateway & Frontend Intern',
    specialization: 'Web & Payment APIs',
    positions: ['Frontend React Intern', 'Payment Backend Intern'],
    skills: ['TypeScript', 'React', 'Next.js', 'PostgreSQL'],
    minGpa: 2.8,
    internshipType: 'PAID' as const,
  },
  {
    id: 'cmp-06',
    name: 'ArifPay Technologies',
    sector: 'Digital Payments',
    city: 'Addis Ababa',
    region: 'Addis Ababa',
    address: 'Bole Medhanialem, Addis Ababa',
    tin: 'DBU-TIN-000106',
    website: 'https://arifpay.net',
    email: 'internships@arifpay.example.net',
    phone: '+251911100106',
    title: 'Mobile & Microservices Engineering Intern',
    specialization: 'Mobile & Microservices',
    positions: ['Flutter Mobile Intern', 'Microservices Backend Intern'],
    skills: ['Flutter', 'Go', 'PostgreSQL', 'Git'],
    minGpa: 2.75,
    internshipType: 'PAID' as const,
  },
  {
    id: 'cmp-07',
    name: 'iCog Labs Software',
    sector: 'Artificial Intelligence & Robotics',
    city: 'Addis Ababa',
    region: 'Addis Ababa',
    address: 'Mexico Square, Addis Ababa',
    tin: 'DBU-TIN-000107',
    website: 'https://icog-labs.com',
    email: 'research@icog.example.com',
    phone: '+251911100107',
    title: 'AI & Data Engineering Intern',
    specialization: 'Applied AI & Machine Learning',
    positions: ['ML Engineering Intern', 'Python Data Intern'],
    skills: ['Python', 'PyTorch', 'SQL', 'FastAPI'],
    minGpa: 3.2,
    internshipType: 'ACADEMIC' as const,
  },
  {
    id: 'cmp-08',
    name: 'Kifiya Financial Technology',
    sector: 'FinTech & Data Intelligence',
    city: 'Addis Ababa',
    region: 'Addis Ababa',
    address: '22 Mazoria, Addis Ababa',
    tin: 'DBU-TIN-000108',
    website: 'https://kifiya.com',
    email: 'talent@kifiya.example.com',
    phone: '+251911100108',
    title: 'Cloud & Credit Scoring Platform Intern',
    specialization: 'Cloud & Data Platforms',
    positions: ['Cloud Platform Intern', 'Data Pipeline Intern'],
    skills: ['TypeScript', 'AWS', 'PostgreSQL', 'Python'],
    minGpa: 2.85,
    internshipType: 'PAID' as const,
  },
  {
    id: 'cmp-09',
    name: 'Gebeya Talent Cloud',
    sector: 'Software Outsourcing & EdTech',
    city: 'Addis Ababa',
    region: 'Addis Ababa',
    address: 'CMC Michael, Addis Ababa',
    tin: 'DBU-TIN-000109',
    website: 'https://gebeya.com',
    email: 'academy@gebeya.example.com',
    phone: '+251911100109',
    title: 'Full-Stack Product Engineering Intern',
    specialization: 'SaaS Product Engineering',
    positions: ['Product Frontend Intern', 'Node.js API Intern'],
    skills: ['React', 'TypeScript', 'Node.js', 'Tailwind CSS'],
    minGpa: 2.6,
    internshipType: 'ACADEMIC' as const,
  },
  {
    id: 'cmp-10',
    name: 'Debre Birhan Tech Solutions',
    sector: 'Civic & Regional Software',
    city: 'Debre Birhan',
    region: 'Amhara',
    address: 'Kebele 04, Debre Birhan',
    tin: 'DBU-TIN-000110',
    website: 'https://dbtech.example.et',
    email: 'hello@dbtech.example.et',
    phone: '+251911100110',
    title: 'Regional Digital Services Software Intern',
    specialization: 'Web & Mobile Information Systems',
    positions: ['Full-Stack Developer Intern', 'UI/UX & Frontend Intern'],
    skills: ['TypeScript', 'Next.js', 'Prisma', 'PostgreSQL'],
    minGpa: 2.5,
    internshipType: 'ACADEMIC' as const,
  },
] as const;

const MENTOR_SPECS = [
  { firstName: 'Demo', middleName: 'Tadesse', lastName: 'Mentor', title: 'Mr' as const },
  { firstName: 'Samuel', middleName: 'Abera', lastName: 'Mekonnen', title: 'Prof' as const },
  { firstName: 'Almaz', middleName: 'Bekele', lastName: 'Girma', title: 'Dr' as const },
  { firstName: 'Tewodros', middleName: 'Kebede', lastName: 'Assefa', title: 'Mr' as const },
  { firstName: 'Mekdes', middleName: 'Hailu', lastName: 'Tesfaye', title: 'Ms' as const },
  { firstName: 'Getachew', middleName: 'Wolde', lastName: 'Mariam', title: 'Dr' as const },
  { firstName: 'Selamawit', middleName: 'Desta', lastName: 'Alemu', title: 'Mrs' as const },
  { firstName: 'Fikadu', middleName: 'Abebe', lastName: 'Negash', title: 'Mr' as const },
  { firstName: 'Birtukan', middleName: 'Mulugeta', lastName: 'Tilahun', title: 'Ms' as const },
  { firstName: 'Habtamu', middleName: 'Gashaw', lastName: 'Demissie', title: 'Dr' as const },
] as const;

const REP_SPECS = [
  { firstName: 'Demo', lastName: 'Representative', jobTitle: 'Internship Coordinator', dept: 'Engineering' },
  { firstName: 'Hanna', lastName: 'Tesfaye', jobTitle: 'HR Partner', dept: 'Talent Acquisition' },
  { firstName: 'Bereket', lastName: 'Molla', jobTitle: 'Tech Hub Lead', dept: 'Digital Banking' },
  { firstName: 'Rahel', lastName: 'Worku', jobTitle: 'Training Manager', dept: 'Cybersecurity' },
  { firstName: 'Yohannes', lastName: 'Kassa', jobTitle: 'People Operations', dept: 'Engineering' },
  { firstName: 'Eden', lastName: 'Tsegaye', jobTitle: 'Engineering Manager', dept: 'Payments' },
  { firstName: 'Nahom', lastName: 'Fekadu', jobTitle: 'Research Coordinator', dept: 'AI Research' },
  { firstName: 'Meron', lastName: 'Asfaw', jobTitle: 'Platform Director', dept: 'Data & Cloud' },
  { firstName: 'Solomon', lastName: 'Belay', jobTitle: 'Talent Lead', dept: 'Product' },
  { firstName: 'Tsion', lastName: 'Lemma', jobTitle: 'Operations Lead', dept: 'Software Delivery' },
] as const;

const SUPERVISOR_SPECS = [
  { firstName: 'Demo', lastName: 'Industry Supervisor', position: 'Senior Software Engineer', dept: 'Engineering' },
  { firstName: 'Dawit', lastName: 'Tadesse', position: 'Principal Backend Architect', dept: 'Core IT' },
  { firstName: 'Tigist', lastName: 'Hailu', position: 'FinTech Engineering Lead', dept: 'Digital Channels' },
  { firstName: 'Bereket', lastName: 'Tesfaye', position: 'Security Systems Lead', dept: 'AppSec' },
  { firstName: 'Kaleb', lastName: 'Alemayehu', position: 'Staff Frontend Engineer', dept: 'Checkout UI' },
  { firstName: 'Saron', lastName: 'Getnet', position: 'Mobile Tech Lead', dept: 'Mobile Engineering' },
  { firstName: 'Abel', lastName: 'Zewdu', position: 'Senior ML Engineer', dept: 'AI Labs' },
  { firstName: 'Lidya', lastName: 'Tefera', position: 'Cloud Infrastructure Lead', dept: 'Platform' },
  { firstName: 'Natnael', lastName: 'Sisay', position: 'Product Tech Lead', dept: 'Marketplace' },
  { firstName: 'Mahlet', lastName: 'Adane', position: 'Full-Stack Team Lead', dept: 'Civic Systems' },
] as const;

const PLACED_STUDENT_SPECS = [
  { firstName: 'Abebe', middleName: 'Kebede', lastName: 'Bikila', gender: 'MALE' as const, cgpa: 3.84 },
  { firstName: 'Hana', middleName: 'Tesfaye', lastName: 'Bekele', gender: 'FEMALE' as const, cgpa: 3.72 },
  { firstName: 'Yonas', middleName: 'Mekonnen', lastName: 'Alemu', gender: 'MALE' as const, cgpa: 3.45 },
  { firstName: 'Mekdes', middleName: 'Abebe', lastName: 'Tadesse', gender: 'FEMALE' as const, cgpa: 3.91 },
  { firstName: 'Dawit', middleName: 'Girma', lastName: 'Desta', gender: 'MALE' as const, cgpa: 3.28 },
  { firstName: 'Rahel', middleName: 'Haile', lastName: 'Worku', gender: 'FEMALE' as const, cgpa: 3.63 },
  { firstName: 'Biruk', middleName: 'Tadesse', lastName: 'Kassa', gender: 'MALE' as const, cgpa: 3.18 },
  { firstName: 'Liya', middleName: 'Kebede', lastName: 'Negash', gender: 'FEMALE' as const, cgpa: 3.55 },
  { firstName: 'Samuel', middleName: 'Desta', lastName: 'Girma', gender: 'MALE' as const, cgpa: 3.39 },
  { firstName: 'Selam', middleName: 'Mulugeta', lastName: 'Abate', gender: 'FEMALE' as const, cgpa: 3.67 },
] as const;

async function ensureAccount(
  spec: AccountSpec,
  createdById: string | null,
  companyId: string | null = null
) {
  const passwordHash = await hashPassword(spec.password);

  return prisma.$transaction(
    async (tx) => {
      const user = await tx.user.upsert({
        where: { email: spec.email },
        create: {
          id: spec.id,
          name: spec.name,
          email: spec.email,
          identifier: spec.identifier,
          role: spec.role,
          portalType: spec.portalType,
          status: USER_STATUSES.ACTIVE,
          emailVerified: true,
          phoneNumber: spec.phoneNumber ?? null,
          createdById,
          companyId,
        },
        update: {
          name: spec.name,
          identifier: spec.identifier,
          role: spec.role,
          portalType: spec.portalType,
          status: USER_STATUSES.ACTIVE,
          emailVerified: true,
          phoneNumber: spec.phoneNumber ?? null,
          createdById,
          companyId,
        },
      });

      const credential = await tx.account.findFirst({
        where: { userId: user.id, providerId: 'credential' },
      });

      if (credential) {
        await tx.account.update({
          where: { id: credential.id },
          data: { password: passwordHash, accountId: user.id },
        });
      } else {
        await tx.account.create({
          data: {
            accountId: user.id,
            providerId: 'credential',
            userId: user.id,
            password: passwordHash,
          },
        });
      }

      return user;
    },
    { timeout: 30_000 }
  );
}

function letterGradeFor(score: number): string {
  if (score >= 90) return 'A+';
  if (score >= 85) return 'A';
  if (score >= 80) return 'A-';
  if (score >= 75) return 'B+';
  if (score >= 70) return 'B';
  if (score >= 65) return 'B-';
  if (score >= 60) return 'C+';
  if (score >= 50) return 'C';
  if (score >= 45) return 'D';
  return 'F';
}

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Demo accounts must not be seeded in production.');
  }

  const now = new Date();
  const daysAgo = (days: number) =>
    new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  const daysFromNow = (days: number) =>
    new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

  // 1. Department Head & System Admin
  const departmentHead = await ensureAccount(
    {
      id: 'user-dh-01',
      role: ROLES.DEPARTMENT_HEAD,
      email: process.env.SEED_DH_EMAIL || 'head.se@example.com',
      password: process.env.SEED_DH_PASSWORD || 'Admin@12345',
      identifier: process.env.SEED_DH_IDENTIFIER || 'SEED-DEMO-DH-001',
      name: process.env.SEED_DH_NAME || 'Department Head (SE)',
      portalType: PORTAL_TYPES.INSIDER,
      phoneNumber: '+251911000001',
    },
    null
  );

  await ensureAccount(
    {
      id: 'user-sa-01',
      role: ROLES.SYSTEM_ADMIN,
      email: process.env.SEED_SA_EMAIL || 'sysadmin@example.com',
      password: process.env.SEED_SA_PASSWORD || 'Admin@12345',
      identifier: process.env.SEED_SA_IDENTIFIER || 'SEED-DEMO-SA-001',
      name: process.env.SEED_SA_NAME || 'System Administrator',
      portalType: PORTAL_TYPES.INSIDER,
      phoneNumber: '+251911000099',
    },
    null
  );

  // 2. Open Global Application Cycle for Batch 2016 & 2022
  await prisma.internshipApplicationCycleSetting.upsert({
    where: { id: 'global' },
    create: {
      id: 'global',
      isOpen: true,
      eligibleBatches: ['2016', '2022'],
    },
    update: {
      isOpen: true,
      eligibleBatches: ['2016', '2022'],
    },
  });

  // 3. 10 Companies, 10 Company Reps, 10 Capacities, 10 Supervisors
  const companies = [];
  const companyReps = [];
  const capacities = [];
  const supervisors = [];
  const supervisorProfiles = [];

  for (let i = 0; i < 10; i++) {
    const spec = COMPANY_SPECS[i];
    const num = String(i + 1).padStart(2, '0');

    const company = await prisma.company.create({
      data: {
        id: spec.id,
        name: spec.name,
        industrySector: spec.sector,
        address: spec.address,
        tinNumber: spec.tin,
        city: spec.city,
        region: spec.region,
        website: spec.website,
        contactEmail: spec.email,
        contactPhone: spec.phone,
        description: `${spec.name} software engineering internship partner for DBU SE students.`,
        companySize: i % 2 === 0 ? 'Large (250+)' : 'Medium (50-249)',
        partnershipStatus: 'ACTIVE',
        isProfileCompleted: true,
        profileCompletedAt: daysAgo(30),
        verificationStatus: 'VERIFIED',
        verifiedById: departmentHead.id,
        verifiedAt: daysAgo(29),
        mouReferenceNumber: `DBU-SE-MOU-2026-${num}`,
        mouStartDate: daysAgo(120),
        mouEndDate: daysFromNow(600),
        registeredById: departmentHead.id,
      },
    });
    companies.push(company);

    await prisma.companyAuditLog.create({
      data: {
        companyId: company.id,
        actorId: departmentHead.id,
        action: 'VERIFICATION_STATUS_CHANGED',
        changedFields: ['verificationStatus', 'partnershipStatus'],
        previousValues: { verificationStatus: 'UNVERIFIED' },
        newValues: { verificationStatus: 'VERIFIED', partnershipStatus: 'ACTIVE' },
        note: 'Verified and activated for 2026 internship cycle.',
      },
    });

    const repSpec = REP_SPECS[i];
    const repEmail =
      i === 0
        ? process.env.SEED_COMPANY_REP_EMAIL || 'company-rep@example.com'
        : `company-rep${num}@example.com`;
    const repPassword =
      process.env.SEED_COMPANY_REP_PASSWORD || 'Company@1234';
    const repIdentifier =
      i === 0 ? 'SEED-DEMO-COMPANY-REP-001' : `REP/DBU/${num}`;

    const repUser = await ensureAccount(
      {
        id: `user-rep-${num}`,
        role: ROLES.COMPANY_REP,
        email: repEmail,
        password: repPassword,
        identifier: repIdentifier,
        name:
          i === 0
            ? 'Demo Company Representative'
            : `${repSpec.firstName} ${repSpec.lastName}`,
        portalType: PORTAL_TYPES.OUTSIDER,
        phoneNumber: `+251911200${num}`,
      },
      departmentHead.id,
      company.id
    );
    companyReps.push(repUser);

    await prisma.companyRepProfile.create({
      data: {
        userId: repUser.id,
        firstName: repSpec.firstName,
        lastName: repSpec.lastName,
        jobTitle: repSpec.jobTitle,
        department: repSpec.dept,
        invitedAt: daysAgo(30),
        activatedAt: daysAgo(28),
      },
    });

    const capacity = await prisma.companyCapacity.create({
      data: {
        id: `cap-${num}`,
        companyId: company.id,
        title: spec.title,
        description: `Hands-on 16-week ${spec.specialization} track at ${spec.name}.`,
        specialization: spec.specialization,
        internshipType: spec.internshipType,
        availablePositions: [...spec.positions],
        academicYear: ACADEMIC_YEAR,
        semester: 'FIRST',
        totalSlots: 5,
        remainingSlots: 4,
        maleCapacity: 3,
        femaleCapacity: 2,
        minimumGpa: spec.minGpa,
        requiredSkills: [...spec.skills],
        criteria: `Active DBU SE student with minimum CGPA ${spec.minGpa.toFixed(2)}.`,
        applicationDeadline: daysFromNow(180),
        duration: '16 weeks',
        location: spec.city,
        status: 'APPROVED',
        createdById: repUser.id,
        submittedAt: daysAgo(25),
        publishedById: repUser.id,
        approvedById: departmentHead.id,
        approvedAt: daysAgo(24),
      },
    });
    capacities.push(capacity);

    await prisma.companyCapacityHistory.create({
      data: {
        capacityId: capacity.id,
        actorId: departmentHead.id,
        action: 'APPROVED',
        fromStatus: 'SUBMITTED',
        toStatus: 'APPROVED',
        totalCapacitySnapshot: capacity.totalSlots,
        feedback: 'Approved for student applications.',
      },
    });

    await prisma.companyCapacityCriteria.create({
      data: {
        capacityId: capacity.id,
        minimumCgpa: spec.minGpa,
        gradingScaleMax: 4.0,
        academicEligibilityNote: `Minimum CGPA ${spec.minGpa.toFixed(2)} required.`,
        workModality: i % 3 === 0 ? 'HYBRID' : 'ON_SITE',
        allocationPreferenceType: 'NONE',
      },
    });

    for (const skill of spec.skills) {
      await prisma.companyCapacitySkill.create({
        data: {
          capacityId: capacity.id,
          skillName: skill,
          category: 'Technical',
          requirementType: 'MANDATORY',
        },
      });
    }

    const supSpec = SUPERVISOR_SPECS[i];
    const supEmail =
      i === 0
        ? process.env.SEED_SUPERVISOR_EMAIL || 'supervisor@example.com'
        : `supervisor${num}@example.com`;
    const supPassword =
      process.env.SEED_SUPERVISOR_PASSWORD || 'Supervisor@1234';
    const supIdentifier =
      i === 0 ? 'SEED-DEMO-SUPERVISOR-001' : `SUP/DBU/${num}`;
    const supName =
      i === 0
        ? 'Demo Industry Supervisor'
        : `${supSpec.firstName} ${supSpec.lastName}`;

    const supUser = await ensureAccount(
      {
        id: `user-sup-${num}`,
        role: ROLES.SUPERVISOR,
        email: supEmail,
        password: supPassword,
        identifier: supIdentifier,
        name: supName,
        portalType: PORTAL_TYPES.OUTSIDER,
        phoneNumber: `+251911300${num}`,
      },
      repUser.id,
      company.id
    );
    supervisors.push(supUser);

    const supProfile = await prisma.industrySupervisorProfile.create({
      data: {
        userId: supUser.id,
        companyId: company.id,
        fullName: supName,
        corporateEmail: supEmail,
        technicalPosition: supSpec.position,
        department: supSpec.dept,
        serviceStatus: 'ACTIVE',
      },
    });
    supervisorProfiles.push(supProfile);
  }

  // 4. 10 Academic Mentors
  const mentors = [];
  for (let i = 0; i < 10; i++) {
    const spec = MENTOR_SPECS[i];
    const num = String(i + 1).padStart(2, '0');
    const mentorEmail =
      i === 0
        ? process.env.SEED_MENTOR_EMAIL || 'mentor@example.com'
        : `mentor${num}@example.com`;
    const mentorPassword = process.env.SEED_MENTOR_PASSWORD || 'Mentor@1234';
    const mentorIdentifier =
      i === 0 ? 'SEED-DEMO-MENTOR-001' : `STAFF/DBU/MN/${num}`;
    const mentorName =
      i === 0
        ? 'Mr. Demo Mentor'
        : `${spec.title}. ${spec.firstName} ${spec.lastName}`;

    const mentorUser = await ensureAccount(
      {
        id: `user-mentor-${num}`,
        role: ROLES.MENTOR,
        email: mentorEmail,
        password: mentorPassword,
        identifier: mentorIdentifier,
        name: mentorName,
        portalType: PORTAL_TYPES.INSIDER,
        phoneNumber: `+251911400${num}`,
      },
      departmentHead.id
    );
    mentors.push(mentorUser);

    await prisma.mentorProfile.create({
      data: {
        userId: mentorUser.id,
        title: spec.title,
        firstName: spec.firstName,
        middleName: spec.middleName,
        lastName: spec.lastName,
        capacityEnabled: true,
        maximumStudents: 5,
      },
    });
  }

  // 5. 10 Defense Committee Members
  const committeeMembers = [];
  for (let i = 0; i < 10; i++) {
    const num = String(i + 1).padStart(2, '0');
    const email =
      i === 0
        ? process.env.SEED_DEFENSE_COMMITTEE_EMAIL || 'defense-committee@example.com'
        : `defense-committee${num}@example.com`;
    const password =
      process.env.SEED_DEFENSE_COMMITTEE_PASSWORD || 'Committee@1234';
    const identifier =
      i === 0 ? 'SEED-DEMO-COMMITTEE-001' : `DC/DBU/${num}`;
    const name =
      i === 0
        ? 'Demo Defense Committee Member'
        : `Dr. Committee Evaluator ${num}`;

    const dcUser = await ensureAccount(
      {
        id: `user-dc-${num}`,
        role: ROLES.DEFENSE_COMMITTEE,
        email,
        password,
        identifier,
        name,
        portalType: PORTAL_TYPES.INSIDER,
        phoneNumber: `+251911500${num}`,
      },
      departmentHead.id
    );
    committeeMembers.push(dcUser);
  }

  // 6. Primary Demo Student (Unplaced applicant so student@example.com can test Submit Application)
  const demoApplicant = await ensureAccount(
    {
      id: 'user-student-01',
      role: ROLES.STUDENT,
      email: process.env.SEED_STUDENT_EMAIL || 'student@example.com',
      password: process.env.SEED_STUDENT_PASSWORD || 'Student@1234',
      identifier: 'SEED-DEMO-STUDENT-001',
      name: 'Demo Student',
      portalType: PORTAL_TYPES.INSIDER,
      phoneNumber: '+251911600001',
    },
    departmentHead.id
  );

  await prisma.studentProfile.create({
    data: {
      userId: demoApplicant.id,
      studentId: 'SEED-DEMO-STUDENT-001',
      firstName: 'Demo',
      middleName: 'Tesfaye',
      lastName: 'Student',
      gender: 'MALE',
      department: 'SE',
      program: 'REGULAR',
      batch: '2016',
      enrollmentStatus: 'ACTIVE',
      cgpa: 3.75,
    },
  });

  // 2 Pending applications for demoApplicant (leaving priorities 3, 4, 5 open to apply!)
  await prisma.internshipApplication.create({
    data: {
      studentId: demoApplicant.id,
      capacityId: capacities[0].id,
      priority: 1,
      preferredPosition: COMPANY_SPECS[0].positions[0],
      cgpaSnapshot: 3.75,
      status: 'PENDING',
    },
  });
  await prisma.internshipApplication.create({
    data: {
      studentId: demoApplicant.id,
      capacityId: capacities[1].id,
      priority: 2,
      preferredPosition: COMPANY_SPECS[1].positions[0],
      cgpaSnapshot: 3.75,
      status: 'PENDING',
    },
  });

  // 7. 10 Placed Students + 10 Approved Applications + 10 Placements + 10 Records for all operational modules
  const placedStudents = [];
  const placements = [];

  // Grading weights & Defense Rubric
  await prisma.gradingWeightConfig.create({
    data: {
      academicYear: null,
      mentorWeight: 25,
      defenseWeight: 25,
      supervisorWeight: 50,
      isActive: true,
      updatedById: departmentHead.id,
    },
  });

  const rubricCriteria = await Promise.all([
    prisma.defenseRubricCriterion.create({
      data: {
        name: 'System Architecture & Design',
        description: 'Quality of component boundaries, database schema, and modularity.',
        maxScore: 30,
        displayOrder: 1,
        isActive: true,
      },
    }),
    prisma.defenseRubricCriterion.create({
      data: {
        name: 'Implementation & Technical Depth',
        description: 'Working functionality, code quality, and real-world problem solving.',
        maxScore: 40,
        displayOrder: 2,
        isActive: true,
      },
    }),
    prisma.defenseRubricCriterion.create({
      data: {
        name: 'Presentation & Q&A Defense',
        description: 'Clarity of presentation, technical justification, and documentation.',
        maxScore: 30,
        displayOrder: 3,
        isActive: true,
      },
    }),
  ]);

  const samplePdfBytes = Buffer.from(
    '%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >> endobj\n4 0 obj << /Length 44 >> stream\nBT /F1 12 Tf 50 740 Td (SEIMS Demo Report) Tj ET\nendstream endobj\nxref\n0 5\ntrailer << /Size 5 /Root 1 0 R >>\nstartxref\n220\n%%EOF',
    'utf8'
  );

  for (let i = 0; i < 10; i++) {
    const num = String(i + 2).padStart(2, '0'); // student02 .. student11
    const stSpec = PLACED_STUDENT_SPECS[i];
    const studentIdCode = `DBU16013${num}`;
    const stEmail = `student${num}@example.com`;
    const stName = `${stSpec.firstName} ${stSpec.middleName} ${stSpec.lastName}`;

    const studentUser = await ensureAccount(
      {
        id: `user-student-${num}`,
        role: ROLES.STUDENT,
        email: stEmail,
        password: process.env.SEED_STUDENT_PASSWORD || 'Student@1234',
        identifier: studentIdCode,
        name: stName,
        portalType: PORTAL_TYPES.INSIDER,
        phoneNumber: `+251911600${num}`,
      },
      departmentHead.id
    );
    placedStudents.push(studentUser);

    await prisma.studentProfile.create({
      data: {
        userId: studentUser.id,
        studentId: studentIdCode,
        firstName: stSpec.firstName,
        middleName: stSpec.middleName,
        lastName: stSpec.lastName,
        gender: stSpec.gender,
        department: 'SE',
        program: i % 4 === 0 ? 'EXTENSION' : 'REGULAR',
        batch: '2016',
        enrollmentStatus: 'ACTIVE',
        cgpa: stSpec.cgpa,
      },
    });

    const company = companies[i];
    const capacity = capacities[i];
    const mentor = mentors[i];
    const supervisor = supervisors[i];
    const supervisorProfile = supervisorProfiles[i];
    const dcMember = committeeMembers[i];
    const chosenPosition = COMPANY_SPECS[i].positions[0];

    // Approved application linked to placement
    const application = await prisma.internshipApplication.create({
      data: {
        studentId: studentUser.id,
        capacityId: capacity.id,
        priority: 1,
        preferredPosition: chosenPosition,
        cgpaSnapshot: stSpec.cgpa,
        status: 'APPROVED',
        reviewedById: departmentHead.id,
        reviewedAt: daysAgo(20),
        reviewNote: 'Matched based on priority #1 and verified profile CGPA.',
      },
    });

    // Placement
    const placement = await prisma.placement.create({
      data: {
        studentId: studentUser.id,
        companyId: company.id,
        mentorId: mentor.id,
        supervisorId: supervisor.id,
        academicYear: ACADEMIC_YEAR,
        startDate: daysAgo(45),
        endDate: daysFromNow(65),
        status: 'ACTIVE',
        assignedById: departmentHead.id,
        capacityId: capacity.id,
        applicationId: application.id,
      },
    });
    placements.push(placement);

    await prisma.placementHistory.create({
      data: {
        placementId: placement.id,
        companyId: company.id,
        actorId: departmentHead.id,
        eventType: 'PLACEMENT_CREATED',
        previousStatus: null,
        newStatus: 'ACTIVE',
        assignedTechnicalArea: chosenPosition,
        note: 'Initial placement finalized.',
      },
    });

    await prisma.companyPlacementNotification.create({
      data: {
        companyId: company.id,
        placementId: placement.id,
        studentId: studentUser.id,
        title: `New Student Placed: ${stName}`,
        message: `${stName} (${studentIdCode}) has been placed for ${chosenPosition}.`,
        academicYear: ACADEMIC_YEAR,
        assignedTechnicalArea: chosenPosition,
        isRead: i % 2 === 0,
        readAt: i % 2 === 0 ? daysAgo(18) : null,
        readById: i % 2 === 0 ? companyReps[i].id : null,
      },
    });

    await prisma.studentMentorAssignment.create({
      data: {
        studentId: studentUser.id,
        mentorId: mentor.id,
        assignedById: departmentHead.id,
        status: 'ACTIVE',
        assignedAt: daysAgo(19),
      },
    });

    const supAssignment = await prisma.studentSupervisorAssignment.create({
      data: {
        placementId: placement.id,
        studentId: studentUser.id,
        supervisorId: supervisor.id,
        supervisorProfileId: supervisorProfile.id,
        companyId: company.id,
        assignedById: companyReps[i].id,
        academicYear: ACADEMIC_YEAR,
        technicalArea: chosenPosition,
        status: 'ACTIVE',
        assignedAt: daysAgo(18),
      },
    });

    await prisma.supervisorAssignmentNotification.create({
      data: {
        assignmentId: supAssignment.id,
        placementId: placement.id,
        companyId: company.id,
        supervisorId: supervisor.id,
        studentId: studentUser.id,
        eventType: 'STUDENT_ASSIGNED_TO_SUPERVISOR',
        title: `Assigned Intern: ${stName}`,
        message: `${stName} is now under your workplace supervision.`,
        isRead: false,
      },
    });

    // Supervisor Project, Task, Submission & Evaluation
    const supProject = await prisma.supervisorProject.create({
      data: {
        supervisorId: supervisor.id,
        title: `${COMPANY_SPECS[i].specialization} Capstone`,
        description: `Core workplace engineering project at ${company.name}.`,
      },
    });

    const supTask = await prisma.supervisorTask.create({
      data: {
        placementId: placement.id,
        supervisorId: supervisor.id,
        studentId: studentUser.id,
        taskType: 'TASK',
        projectName: supProject.title,
        title: `Implement Core API Module #${i + 1}`,
        instructions: 'Design REST endpoints, Zod validation, and integration tests.',
        maxScore: 100,
        dueDate: daysFromNow(7),
        status: 'REVIEWED',
      },
    });

    await prisma.taskSubmission.create({
      data: {
        taskId: supTask.id,
        studentId: studentUser.id,
        version: 1,
        submissionText: 'Implemented endpoints with unit tests and API documentation.',
        repositoryUrl: `https://github.com/dbu-seims/intern-project-${i + 1}`,
        status: 'APPROVED',
        supervisorFeedback: 'Clean architecture and good test coverage.',
        reviewedById: supervisor.id,
        reviewedAt: daysAgo(3),
      },
    });

    await prisma.taskEvaluation.create({
      data: {
        taskId: supTask.id,
        placementId: placement.id,
        supervisorId: supervisor.id,
        studentId: studentUser.id,
        awardedScore: 84 + (i % 12),
        feedback: 'Solid delivery and timely communication.',
      },
    });

    // Unified Student Task (Mentor/Supervisor)
    await prisma.task.create({
      data: {
        placementId: placement.id,
        studentId: studentUser.id,
        assignedById: i % 2 === 0 ? mentor.id : supervisor.id,
        taskType: i % 2 === 0 ? 'ACADEMIC_REVIEW' : 'WORKPLACE',
        title:
          i % 2 === 0
            ? `Academic Progress Check #${i + 1}`
            : `Sprint Deliverable #${i + 1}`,
        description: 'Prepare progress summary and code walkthrough.',
        dueDate: daysFromNow(5),
        status: i % 3 === 0 ? 'COMPLETED' : 'IN_PROGRESS',
      },
    });

    // Student Weekly Report + Version + Comment + File
    const reportFile = await prisma.reportFile.create({
      data: {
        studentId: studentUser.id,
        originalName: `week1_report_${studentIdCode}.pdf`,
        mimeType: 'application/pdf',
        sizeBytes: samplePdfBytes.length,
        content: samplePdfBytes,
      },
    });

    const report = await prisma.report.create({
      data: {
        placementId: placement.id,
        studentId: studentUser.id,
        reportType: i % 2 === 0 ? 'WEEKLY' : 'FINAL',
        weekNumber: i % 2 === 0 ? 1 : null,
        title:
          i % 2 === 0
            ? `Week 1 Logbook — ${stSpec.firstName}`
            : `Final Internship Report — ${stSpec.firstName}`,
        summary: 'Completed onboarding, environment setup, and initial feature sprint.',
        fileUrl: `/api/student/report-files/${reportFile.id}`,
        fileName: reportFile.originalName,
        mimeType: reportFile.mimeType,
        sizeBytes: reportFile.sizeBytes,
        mondayActivity: 'Repository onboarding and architecture review.',
        tuesdayActivity: 'Database schema review and local setup.',
        wednesdayActivity: 'Implemented initial service layer.',
        thursdayActivity: 'Wrote unit tests and fixed edge cases.',
        fridayActivity: 'Sprint demo with supervisor.',
        status: i % 3 === 0 ? 'APPROVED' : 'SUBMITTED',
        currentVersion: 1,
        submittedAt: daysAgo(4),
      },
    });

    await prisma.reportVersion.create({
      data: {
        reportId: report.id,
        versionNumber: 1,
        title: report.title,
        summary: report.summary,
        fileUrl: report.fileUrl,
        fileName: report.fileName,
        mimeType: report.mimeType,
        sizeBytes: report.sizeBytes,
        submittedAt: report.submittedAt,
      },
    });

    await prisma.reportComment.create({
      data: {
        reportId: report.id,
        authorId: mentor.id,
        comment: 'Good structured breakdown of daily engineering tasks.',
      },
    });

    // Attendance Record
    await prisma.attendance.create({
      data: {
        placementId: placement.id,
        supervisorId: supervisor.id,
        studentId: studentUser.id,
        date: daysAgo(1),
        status: i === 9 ? 'ABSENT' : i === 8 ? 'LATE' : 'PRESENT',
        remark: i === 9 ? 'Unexcused absence noted.' : 'On-time workplace attendance.',
      },
    });

    // Supervisor Evaluation, Monthly Report & Final Report
    const supAwarded = 82 + (i % 15);
    await prisma.supervisorEvaluation.create({
      data: {
        placementId: placement.id,
        supervisorId: supervisor.id,
        studentId: studentUser.id,
        finalProjectScore: 42 + (i % 7),
        dailyContributionsScore: 32 + (i % 6),
        attendanceScore: 9,
        totalMaxScore: 100,
        totalAwardedScore: supAwarded,
        percentage: supAwarded,
        comment: 'Demonstrated strong software engineering discipline.',
        status: 'SUBMITTED',
        submittedAt: daysAgo(2),
      },
    });

    await prisma.supervisorMonthlyReport.create({
      data: {
        placementId: placement.id,
        supervisorId: supervisor.id,
        studentId: studentUser.id,
        monthNumber: 1,
        monthLabel: 'Month 1',
        status: 'SUBMITTED',
        scores: { punctuality: 9, teamwork: 9, technical: 18 },
        generalSubtotal: 22,
        personalSubtotal: 22,
        professionalSubtotal: 42,
        totalPercentage: 86,
        remark: 'Consistent month 1 performance.',
        submittedToHead: true,
        submittedAt: daysAgo(5),
      },
    });

    await prisma.supervisorFinalReport.create({
      data: {
        placementId: placement.id,
        supervisorId: supervisor.id,
        studentId: studentUser.id,
        completionSummary: `${stName} successfully completed assigned workplace modules at ${company.name}.`,
        tasksOverview: 'Delivered REST APIs, tests, and documentation.',
        attendanceOverview: 'Maintained reliable attendance.',
        strengths: 'Problem solving and TypeScript fluency.',
        areasForImprovement: 'More proactive estimation during sprint planning.',
        recommendation: 'Recommended for honors distinction.',
        status: 'SUBMITTED',
        submittedAt: daysAgo(1),
      },
    });

    // Supervision Visit
    await prisma.supervisionVisit.create({
      data: {
        placementId: placement.id,
        studentId: studentUser.id,
        mentorId: mentor.id,
        supervisorId: supervisor.id,
        scheduledAt: daysFromNow(i + 2),
        purpose: 'Mid-internship workplace progress & environment review',
        location: company.address,
        status: i % 2 === 0 ? 'CONFIRMED' : 'SCHEDULED',
        supervisorNote: i % 2 === 0 ? 'Confirmed meeting room.' : null,
        respondedAt: i % 2 === 0 ? daysAgo(1) : null,
      },
    });

    // Direct Messaging between Mentor and Supervisor
    const conversation = await prisma.conversation.create({
      data: {
        placementId: placement.id,
        participantOneId: mentor.id,
        participantTwoId: supervisor.id,
        lastMessageAt: daysAgo(1),
      },
    });

    await prisma.directMessage.create({
      data: {
        conversationId: conversation.id,
        senderId: mentor.id,
        content: `Hello, checking in on ${stSpec.firstName}'s sprint progress this week.`,
        isRead: true,
        readAt: daysAgo(1),
      },
    });

    // Defense Room, Panel Member, Schedule & Evaluation
    const defenseDate = daysFromNow(14 + i);
    const defenseRoom = await prisma.defenseRoom.create({
      data: {
        name: `SE Defense Room ${i + 1}`,
        buildingLocation: `ICT Building, Room 30${i}`,
        date: defenseDate,
        sessionWindow: i % 2 === 0 ? 'Morning 08:30 - 12:30' : 'Afternoon 13:30 - 17:30',
        createdById: departmentHead.id,
      },
    });

    await prisma.defensePanelMember.createMany({
      data: [
        {
          roomId: defenseRoom.id,
          userId: dcMember.id,
          panelRole: 'CHAIR',
        },
        {
          roomId: defenseRoom.id,
          userId: committeeMembers[(i + 1) % 10].id,
          panelRole: 'SECRETARY',
        },
        {
          roomId: defenseRoom.id,
          userId: committeeMembers[(i + 2) % 10].id,
          panelRole: 'MEMBER',
        },
      ],
    });

    const startTime = new Date(defenseDate);
    startTime.setHours(9, 0, 0, 0);
    const endTime = new Date(defenseDate);
    endTime.setHours(9, 45, 0, 0);

    const schedule = await prisma.defenseSchedule.create({
      data: {
        roomId: defenseRoom.id,
        studentId: studentUser.id,
        projectTitle: `${COMPANY_SPECS[i].specialization} Internship Project`,
        scheduledStartTime: startTime,
        scheduledEndTime: endTime,
        status: 'EVALUATED',
      },
    });

    const criterionValues = [25 + (i % 5), 33 + (i % 6), 24 + (i % 5)];
    const defenseTotal = criterionValues.reduce((a, b) => a + b, 0);

    const defenseEval = await prisma.defenseEvaluation.create({
      data: {
        scheduleId: schedule.id,
        evaluatorId: dcMember.id,
        totalScore: defenseTotal,
        remarks: 'Strong technical defense and clear architecture walkthrough.',
        isFinalized: true,
        submittedAt: daysAgo(1),
      },
    });

    for (let c = 0; c < rubricCriteria.length; c++) {
      await prisma.defenseEvaluationScore.create({
        data: {
          evaluationId: defenseEval.id,
          criterionId: rubricCriteria[c].id,
          score: criterionValues[c],
        },
      });
    }

    // Mentor Evaluation & Departmental Grade
    const mentorAwarded = 84 + (i % 12);
    await prisma.mentorEvaluation.create({
      data: {
        placementId: placement.id,
        mentorId: mentor.id,
        studentId: studentUser.id,
        awardedScore: mentorAwarded,
        maxScore: 100,
        comment: 'Consistent weekly logbooks and solid final report.',
        status: 'SUBMITTED',
        submittedAt: daysAgo(1),
      },
    });

    const supComponent = Number(((supAwarded / 100) * 50).toFixed(2));
    const mentorComponent = Number(((mentorAwarded / 100) * 25).toFixed(2));
    const defenseComponent = Number(((defenseTotal / 100) * 25).toFixed(2));
    const totalScore = Number(
      (supComponent + mentorComponent + defenseComponent).toFixed(2)
    );

    await prisma.departmentalGrade.create({
      data: {
        placementId: placement.id,
        studentId: studentUser.id,
        supervisorScore: supComponent,
        supervisorMaxScore: 50,
        mentorScore: mentorComponent,
        mentorMaxScore: 25,
        defenseScore: defenseComponent,
        defenseMaxScore: 25,
        totalScore,
        totalMaxScore: 100,
        letterGrade: letterGradeFor(totalScore),
        remarks: 'Consolidated from Supervisor (50%), Mentor (25%), Defense (25%).',
        isPublished: i < 5,
        publishedAt: i < 5 ? daysAgo(1) : null,
        publishedById: i < 5 ? departmentHead.id : null,
      },
    });

    // Appeal
    await prisma.appeal.create({
      data: {
        studentId: studentUser.id,
        category: i % 2 === 0 ? 'EVALUATION' : 'PLACEMENT',
        subject: `Inquiry #${i + 1} regarding internship record`,
        description: `Requesting clarification on ${i % 2 === 0 ? 'evaluation rubric weight' : 'placement start date'} for ${studentIdCode}.`,
        status: i < 4 ? 'OPEN' : i < 7 ? 'UNDER_REVIEW' : 'RESOLVED',
        resolutionNote: i >= 7 ? 'Reviewed and resolved by Department Head.' : null,
        reviewedById: i >= 7 ? departmentHead.id : null,
        resolvedAt: i >= 7 ? daysAgo(2) : null,
      },
    });

    // Notifications for Student, Mentor, Supervisor, and Department Head
    await prisma.notification.createMany({
      data: [
        {
          recipientId: studentUser.id,
          title: 'Placement Active',
          message: `Your internship placement at ${company.name} is active.`,
          type: 'PLACEMENT',
          entityType: 'PLACEMENT',
          entityId: placement.id,
          isRead: false,
        },
        {
          recipientId: mentor.id,
          title: 'Weekly Report Submitted',
          message: `${stName} submitted a report for review.`,
          type: 'REPORT',
          entityType: 'REPORT',
          entityId: report.id,
          isRead: false,
        },
        {
          recipientId: supervisor.id,
          title: 'Task Submission Received',
          message: `${stName} submitted ${supTask.title}.`,
          type: 'TASK',
          entityType: 'SUPERVISOR_TASK',
          entityId: supTask.id,
          isRead: false,
        },
        {
          recipientId: departmentHead.id,
          title: 'Supervisor Final Report Ready',
          message: `${supervisor.name} submitted final report for ${stName}.`,
          type: 'REPORT',
          entityType: 'SUPERVISOR_FINAL_REPORT',
          entityId: placement.id,
          isRead: false,
        },
      ],
    });
  }

  // Defense Room, Panel Members & Upcoming Schedule for demoApplicant (student@example.com)
  const demoDefenseDate = daysFromNow(7);
  const demoDefenseRoom = await prisma.defenseRoom.create({
    data: {
      name: 'SE Demo Defense Hall',
      buildingLocation: 'ICT Building, Room 204',
      date: demoDefenseDate,
      sessionWindow: 'Morning 08:30 - 12:30',
      createdById: departmentHead.id,
    },
  });

  await prisma.defensePanelMember.createMany({
    data: [
      {
        roomId: demoDefenseRoom.id,
        userId: committeeMembers[0].id,
        panelRole: 'CHAIR',
      },
      {
        roomId: demoDefenseRoom.id,
        userId: committeeMembers[1].id,
        panelRole: 'SECRETARY',
      },
      {
        roomId: demoDefenseRoom.id,
        userId: committeeMembers[2].id,
        panelRole: 'MEMBER',
      },
    ],
  });

  const demoStartTime = new Date(demoDefenseDate);
  demoStartTime.setHours(9, 0, 0, 0);
  const demoEndTime = new Date(demoDefenseDate);
  demoEndTime.setHours(9, 45, 0, 0);

  const demoSchedule = await prisma.defenseSchedule.create({
    data: {
      roomId: demoDefenseRoom.id,
      studentId: demoApplicant.id,
      projectTitle: 'Full-Stack Software Engineering Internship Defense',
      scheduledStartTime: demoStartTime,
      scheduledEndTime: demoEndTime,
      status: 'SCHEDULED',
    },
  });

  // Notifications for demoApplicant & primary Defense Committee member
  await prisma.notification.createMany({
    data: [
      {
        recipientId: demoApplicant.id,
        title: 'Application Cycle Open',
        message: 'The 2026 internship application cycle is open. You can submit remaining preferences.',
        type: 'PLACEMENT',
        entityType: 'APPLICATION_CYCLE',
        entityId: 'global',
        isRead: false,
      },
      {
        recipientId: demoApplicant.id,
        title: 'Defense Schedule Assigned',
        message: 'Your internship defense has been scheduled in SE Demo Defense Hall (ICT Building, Room 204).',
        type: 'DEFENSE',
        entityType: 'DEFENSE_SCHEDULE',
        entityId: demoSchedule.id,
        isRead: false,
      },
      {
        recipientId: committeeMembers[0].id,
        title: 'Defense Panel Assignment',
        message: 'You are assigned as Chair for Demo Student in SE Demo Defense Hall.',
        type: 'DEFENSE',
        entityType: 'DEFENSE_SCHEDULE',
        entityId: demoSchedule.id,
        isRead: false,
      },
    ],
  });

  console.log(
    '[Seed] Reset and seeded 10 Companies, 10 Company Reps, 10 Capacities, 10 Mentors, 10 Supervisors, 10 Defense Committee members, 10 Placed Students + 1 Demo Applicant (12 Applications, Demo Defense Schedule), 10 Placements, Tasks, Reports, Attendance, Visits, Defense Evaluations, Grades, Appeals, and Notifications.'
  );
}

main()
  .catch((error) => {
    console.error('[Seed Error]:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
