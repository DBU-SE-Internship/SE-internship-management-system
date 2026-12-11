import 'dotenv/config';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import app from '../../app';
import { prisma } from '../../config/prisma';
import { configureUniversityCriteriaPolicy } from './criteria.service';

let server: Server;
let baseUrl = '';
let dhCookie = '';
let unverifiedRepCookie = '';
let repACookie = '';
let repBCookie = '';
let studentCookie = '';
let previousApplicationCycle: {
  isOpen: boolean;
  eligibleBatches: string[];
} | null = null;

const UNVERIFIED_COMP = 'Criteria Unverified PLC';
const UNVERIFIED_TIN = 'CRIT-TIN-UNV-389';
const UNVERIFIED_REP_EMAIL = 'rep.unverified@criteria389.et';

const COMP_A_NAME = 'Criteria Test Alpha PLC';
const COMP_A_TIN = 'CRIT-TIN-ALPHA-389';
const REP_A_EMAIL = 'rep.alpha@criteria389.et';

const COMP_B_NAME = 'Criteria Test Beta PLC';
const COMP_B_TIN = 'CRIT-TIN-BETA-389';
const REP_B_EMAIL = 'rep.beta@criteria389.et';

const STUDENT_EMAIL = 'student.criteria389@dbu.edu.et';
const STUDENT_ID = 'DBU9900389';

let compAId = '';
let capacityId = '';
let skillIdToEdit = '';
let certIdToEdit = '';
let courseIdToEdit = '';

function extractSessionCookie(setCookieHeaders: string[]): string {
  const tokenCookie = setCookieHeaders.find((c) =>
    c.startsWith('better-auth.session_token=')
  );
  assert.ok(tokenCookie, 'Expected better-auth.session_token in Set-Cookie');
  return tokenCookie.split(';')[0];
}

async function cleanup(): Promise<void> {
  configureUniversityCriteriaPolicy(null);
  await prisma.company.deleteMany({
    where: {
      name: { in: [UNVERIFIED_COMP, COMP_A_NAME, COMP_B_NAME] },
    },
  });
  await prisma.user.deleteMany({
    where: {
      email: {
        in: [UNVERIFIED_REP_EMAIL, REP_A_EMAIL, REP_B_EMAIL, STUDENT_EMAIL],
      },
    },
  });
}

async function provisionActivateAndComplete(
  companyName: string,
  tinNumber: string,
  repEmail: string,
  verifyNow: boolean
): Promise<{ companyId: string; repCookie: string }> {
  const regRes = await fetch(`${baseUrl}/api/users/companies`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
    body: JSON.stringify({
      companyName,
      industrySector: 'Software Engineering',
      tinNumber,
      city: 'Addis Ababa',
      region: 'Addis Ababa',
      specificAddress: 'Bole Road',
      repFirstName: 'Criteria',
      repLastName: 'Rep',
      repEmail,
    }),
  });
  assert.equal(regRes.status, 201);
  const regBody = (await regRes.json()) as {
    data: { company: { id: string } };
  };
  const companyId = regBody.data.company.id;

  const loginRes = await fetch(`${baseUrl}/api/portal-auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: repEmail, password: 'Company@1234' }),
  });
  assert.equal(loginRes.status, 200);
  let repCookie = extractSessionCookie(loginRes.headers.getSetCookie());

  const pwRes = await fetch(`${baseUrl}/api/portal-auth/change-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: repCookie },
    body: JSON.stringify({
      currentPassword: 'Company@1234',
      newPassword: 'StrongPassword123',
      confirmPassword: 'StrongPassword123',
    }),
  });
  assert.equal(pwRes.status, 200);
  repCookie = extractSessionCookie(pwRes.headers.getSetCookie());

  const compRes = await fetch(`${baseUrl}/api/companies/me/complete-profile`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: repCookie },
    body: JSON.stringify({
      name: companyName,
      tinNumber,
      industrySector: 'Software Engineering',
      city: 'Addis Ababa',
      region: 'Addis Ababa',
      address: 'Bole Road',
      website: 'https://criteria389.et',
      contactEmail: repEmail,
      contactPhone: '+251911223355',
    }),
  });
  assert.equal(compRes.status, 200);

  if (verifyNow) {
    const verifyRes = await fetch(
      `${baseUrl}/api/companies/${companyId}/partnership`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
        body: JSON.stringify({
          partnershipStatus: 'ACTIVE',
          verificationStatus: 'VERIFIED',
        }),
      }
    );
    assert.equal(verifyRes.status, 200);
  }

  return { companyId, repCookie };
}

describe('Student Selection Criteria Management (#376–#385, #389)', () => {
  before(async () => {
    previousApplicationCycle =
      await prisma.internshipApplicationCycleSetting.findUnique({
        where: { id: 'global' },
        select: { isOpen: true, eligibleBatches: true },
      });
    await cleanup();

    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });

    const dhLogin = await fetch(`${baseUrl}/api/portal-auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: process.env.SEED_DH_EMAIL || 'head.se@dbu.edu.et',
        password: process.env.SEED_DH_PASSWORD || 'Admin@12345',
      }),
    });
    assert.equal(dhLogin.status, 200);
    dhCookie = extractSessionCookie(dhLogin.headers.getSetCookie());

    const unverified = await provisionActivateAndComplete(
      UNVERIFIED_COMP,
      UNVERIFIED_TIN,
      UNVERIFIED_REP_EMAIL,
      false
    );
    unverifiedRepCookie = unverified.repCookie;

    const alpha = await provisionActivateAndComplete(
      COMP_A_NAME,
      COMP_A_TIN,
      REP_A_EMAIL,
      true
    );
    compAId = alpha.companyId;
    repACookie = alpha.repCookie;

    const beta = await provisionActivateAndComplete(
      COMP_B_NAME,
      COMP_B_TIN,
      REP_B_EMAIL,
      true
    );
    repBCookie = beta.repCookie;

    const studRegRes = await fetch(`${baseUrl}/api/users/students`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
      body: JSON.stringify({
        studentId: STUDENT_ID,
        firstName: 'Criteria',
        middleName: 'Test',
        lastName: 'Student',
        gender: 'FEMALE',
        email: STUDENT_EMAIL,
        department: 'SE',
        program: 'REGULAR',
        batch: '2023',
        enrollmentStatus: 'ACTIVE',
        cgpa: 3.65,
      }),
    });
    assert.equal(studRegRes.status, 201);
    await prisma.internshipApplicationCycleSetting.upsert({
      where: { id: 'global' },
      create: {
        id: 'global',
        isOpen: true,
        eligibleBatches: ['2023'],
      },
      update: {
        isOpen: true,
        eligibleBatches: ['2023'],
      },
    });

    const studLoginRes = await fetch(`${baseUrl}/api/portal-auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: STUDENT_EMAIL,
        password: 'Student@1234',
      }),
    });
    assert.equal(studLoginRes.status, 200);
    studentCookie = extractSessionCookie(studLoginRes.headers.getSetCookie());

    const studPwRes = await fetch(`${baseUrl}/api/portal-auth/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({
        currentPassword: 'Student@1234',
        newPassword: 'StrongStudent123',
        confirmPassword: 'StrongStudent123',
      }),
    });
    assert.equal(studPwRes.status, 200);
    studentCookie = extractSessionCookie(studPwRes.headers.getSetCookie());

    const capRes = await fetch(`${baseUrl}/api/companies/me/capacities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: repACookie },
      body: JSON.stringify({
        academicYear: '2026',
        semester: 'FIRST',
        totalCapacity: 5,
        status: 'DRAFT',
      }),
    });
    assert.equal(capRes.status, 201);
    const capBody = (await capRes.json()) as { data: { id: string } };
    capacityId = capBody.data.id;
  });

  after(async () => {
    await cleanup();
    if (previousApplicationCycle) {
      await prisma.internshipApplicationCycleSetting.upsert({
        where: { id: 'global' },
        create: { id: 'global', ...previousApplicationCycle },
        update: previousApplicationCycle,
      });
    } else {
      await prisma.internshipApplicationCycleSetting.deleteMany({
        where: { id: 'global' },
      });
    }
    await prisma.$disconnect();
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('enforces authentication, verified company access, and cross-company isolation (#382, #389)', async () => {
    const unauth = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria`
    );
    assert.equal(unauth.status, 401);

    const unverifiedRes = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria`,
      { headers: { Cookie: unverifiedRepCookie } }
    );
    assert.equal(unverifiedRes.status, 403);

    const wrongRole = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria`,
      { headers: { Cookie: studentCookie } }
    );
    assert.equal(wrongRole.status, 403);

    const crossCompanyRead = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria`,
      { headers: { Cookie: repBCookie } }
    );
    assert.equal(crossCompanyRead.status, 403);

    const crossCompanyWrite = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/academic`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: repBCookie },
        body: JSON.stringify({ minimumCgpa: 3.0 }),
      }
    );
    assert.equal(crossCompanyWrite.status, 403);
  });

  it('validates CGPA against university grading scale, saves, and clears minimum CGPA (#376)', async () => {
    const tooHigh = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/academic`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({ minimumCgpa: 4.5 }),
      }
    );
    assert.equal(tooHigh.status, 422);

    const negative = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/academic`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({ minimumCgpa: -0.25 }),
      }
    );
    assert.equal(negative.status, 422);

    const validSet = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/academic`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          minimumCgpa: 3.25,
          academicEligibilityNote: 'Strong academic standing preferred.',
        }),
      }
    );
    assert.equal(validSet.status, 200);
    const setBody = (await validSet.json()) as {
      data: {
        academicEligibility: {
          minimumCgpa: number | null;
          gradingScaleMax: number;
          academicEligibilityNote: string | null;
        };
      };
    };
    assert.equal(setBody.data.academicEligibility.minimumCgpa, 3.25);
    assert.equal(setBody.data.academicEligibility.gradingScaleMax, 4);

    // Allow clearing minimum CGPA back to unspecified (null), then set final value
    const cleared = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/academic`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({ minimumCgpa: null }),
      }
    );
    assert.equal(cleared.status, 200);
    const clearedBody = (await cleared.json()) as {
      data: { academicEligibility: { minimumCgpa: number | null } };
    };
    assert.equal(clearedBody.data.academicEligibility.minimumCgpa, null);

    const restored = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/academic`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({ minimumCgpa: 2.85 }),
      }
    );
    assert.equal(restored.status, 200);
  });

  it('adds, updates, removes, and rejects duplicate technical skills (#377)', async () => {
    const numericSkillRes = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/skills`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          skillName: 'React 18',
          category: 'Frontend 2',
          requirementType: 'MANDATORY',
        }),
      }
    );
    assert.equal(numericSkillRes.status, 422);

    const numericNoteRes = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/academic`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          minimumCgpa: 2.85,
          academicEligibilityNote: '123456',
        }),
      }
    );
    assert.equal(numericNoteRes.status, 422);

    const batchDup = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/skills`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          skills: [
            { skillName: 'TypeScript', requirementType: 'MANDATORY' },
            { skillName: 'typescript', requirementType: 'PREFERRED' },
          ],
        }),
      }
    );
    assert.equal(batchDup.status, 400);

    const addRes = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/skills`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          skills: [
            {
              skillName: 'TypeScript',
              category: 'Programming Language',
              requirementType: 'MANDATORY',
            },
            {
              skillName: 'Docker',
              category: 'Development Tool',
              requirementType: 'PREFERRED',
            },
          ],
        }),
      }
    );
    assert.equal(addRes.status, 201);
    const addBody = (await addRes.json()) as {
      data: {
        technicalSkills: Array<{
          id: string;
          skillName: string;
          requirementType: string;
        }>;
      };
    };
    assert.equal(addBody.data.technicalSkills.length, 2);
    skillIdToEdit = addBody.data.technicalSkills[1].id;

    // Duplicate against existing skill
    const dupRes = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/skills`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          skillName: 'typescript',
          requirementType: 'PREFERRED',
        }),
      }
    );
    assert.equal(dupRes.status, 409);

    // Update skill classification
    const updateRes = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/skills/${skillIdToEdit}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({ requirementType: 'MANDATORY' }),
      }
    );
    assert.equal(updateRes.status, 200);
    const updateBody = (await updateRes.json()) as {
      data: {
        technicalSkills: Array<{ id: string; requirementType: string }>;
      };
    };
    assert.equal(
      updateBody.data.technicalSkills.find((s) => s.id === skillIdToEdit)
        ?.requirementType,
      'MANDATORY'
    );

    // Remove skill
    const deleteRes = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/skills/${skillIdToEdit}`,
      {
        method: 'DELETE',
        headers: { Cookie: repACookie },
      }
    );
    assert.equal(deleteRes.status, 200);
    const deleteBody = (await deleteRes.json()) as {
      data: { technicalSkills: Array<{ id: string }> };
    };
    assert.equal(deleteBody.data.technicalSkills.length, 1);
  });

  it('adds, updates, and removes certifications and prerequisite courses (#378, #379)', async () => {
    const numericCertRes = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/certifications`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          certificationName: 'ISO 27001',
          issuingOrganization: 'Org 99',
          requirementType: 'PREFERRED',
        }),
      }
    );
    assert.equal(numericCertRes.status, 422);

    const numericCourseRes = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/courses`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          courseCode: 'SE-301',
          courseName: 'Software Engineering 2',
          requirementType: 'MANDATORY',
        }),
      }
    );
    assert.equal(numericCourseRes.status, 422);

    const certAdd = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/certifications`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          certifications: [
            {
              certificationName: 'AWS Cloud Practitioner',
              issuingOrganization: 'Amazon Web Services',
              requirementType: 'PREFERRED',
            },
            {
              certificationName: 'Git Fundamentals',
              requirementType: 'MANDATORY',
            },
          ],
        }),
      }
    );
    assert.equal(certAdd.status, 201);
    const certBody = (await certAdd.json()) as {
      data: { certifications: Array<{ id: string; requirementType: string }> };
    };
    assert.equal(certBody.data.certifications.length, 2);
    certIdToEdit = certBody.data.certifications[1].id;

    const certUpdate = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/certifications/${certIdToEdit}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({ requirementType: 'PREFERRED' }),
      }
    );
    assert.equal(certUpdate.status, 200);

    const certDelete = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/certifications/${certIdToEdit}`,
      { method: 'DELETE', headers: { Cookie: repACookie } }
    );
    assert.equal(certDelete.status, 200);

    const courseAdd = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/courses`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          courses: [
            {
              courseCode: 'SE-301',
              courseName: 'Software Engineering I',
              requirementType: 'MANDATORY',
            },
            {
              courseCode: 'CS-305',
              courseName: 'Database Systems',
              requirementType: 'PREFERRED',
            },
          ],
        }),
      }
    );
    assert.equal(courseAdd.status, 201);
    const courseBody = (await courseAdd.json()) as {
      data: { prerequisiteCourses: Array<{ id: string }> };
    };
    assert.equal(courseBody.data.prerequisiteCourses.length, 2);
    courseIdToEdit = courseBody.data.prerequisiteCourses[1].id;

    const courseUpdate = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/courses/${courseIdToEdit}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({ requirementType: 'MANDATORY' }),
      }
    );
    assert.equal(courseUpdate.status, 200);

    const courseDelete = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/courses/${courseIdToEdit}`,
      { method: 'DELETE', headers: { Cookie: repACookie } }
    );
    assert.equal(courseDelete.status, 200);
  });

  it('validates and configures work modality ON_SITE, HYBRID, and REMOTE (#380)', async () => {
    const invalidModality = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/work-modality`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({ workModality: 'FLEXIBLE_ANY' }),
      }
    );
    assert.equal(invalidModality.status, 422);

    const hybridRes = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/work-modality`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({ workModality: 'HYBRID' }),
      }
    );
    assert.equal(hybridRes.status, 200);
    const body = (await hybridRes.json()) as { data: { workModality: string } };
    assert.equal(body.data.workModality, 'HYBRID');
  });

  it('enforces university policy on gender-related allocation preferences and authorization (#381)', async () => {
    // Rejects arbitrary / discriminatory conditions via strict validation
    const invalidExtra = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/allocation-preference`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          allocationPreferenceType: 'NONE',
          maleOnly: true,
        }),
      }
    );
    assert.equal(invalidExtra.status, 422);

    // Rejects when university policy disables gender-related allocation
    configureUniversityCriteriaPolicy({
      allowGenderAllocationPreference: false,
    });
    const policyDisabled = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/allocation-preference`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          allocationPreferenceType: 'FEMALE_RESERVED_SLOTS',
          reservedSlotsCount: 2,
          allocationPolicyCode: 'DBU-AA-2026',
          allocationPolicyJustification:
            'Affirmative action seats aligned with university gender inclusion policy.',
        }),
      }
    );
    assert.equal(policyDisabled.status, 403);
    configureUniversityCriteriaPolicy(null);

    // Rejects reserved slots exceeding total capacity
    const exceedsTotal = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/allocation-preference`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          allocationPreferenceType: 'FEMALE_RESERVED_SLOTS',
          reservedSlotsCount: 99,
          allocationPolicyCode: 'DBU-AA-2026',
          allocationPolicyJustification:
            'Affirmative action seats aligned with university gender inclusion policy.',
        }),
      }
    );
    assert.equal(exceedsTotal.status, 400);

    // Valid request enters PENDING_APPROVAL until university authorization
    const requestRes = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/allocation-preference`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          allocationPreferenceType: 'FEMALE_RESERVED_SLOTS',
          reservedSlotsCount: 2,
          allocationPolicyCode: 'DBU-AA-2026',
          allocationPolicyJustification:
            'Affirmative action seats aligned with university gender inclusion policy.',
        }),
      }
    );
    assert.equal(requestRes.status, 200);
    const reqBody = (await requestRes.json()) as {
      data: {
        allocationPreference: {
          allocationAuthorizationStatus: string;
          reservedSlotsCount: number;
        };
      };
    };
    assert.equal(
      reqBody.data.allocationPreference.allocationAuthorizationStatus,
      'PENDING_APPROVAL'
    );
    assert.equal(reqBody.data.allocationPreference.reservedSlotsCount, 2);

    // Non-Department-Head cannot authorize university policy
    const repApproveAttempt = await fetch(
      `${baseUrl}/api/companies/capacities/${capacityId}/criteria/allocation-policy`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({ decision: 'APPROVED' }),
      }
    );
    assert.equal(repApproveAttempt.status, 403);
  });

  it('locks criteria in SUBMITTED status, blocks unapproved policy approval, allows edits in REVISION_REQUESTED, and preserves history on resubmit (#383, #384)', async () => {
    const submitRes = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/submit`,
      {
        method: 'POST',
        headers: { Cookie: repACookie },
      }
    );
    assert.equal(submitRes.status, 200);

    // Student cannot view criteria while capacity is only SUBMITTED
    const studentHidden = await fetch(
      `${baseUrl}/api/companies/approved-capacities/${capacityId}/criteria`,
      { headers: { Cookie: studentCookie } }
    );
    assert.equal(studentHidden.status, 404);

    // Criteria cannot be modified while SUBMITTED
    const blockedAcademic = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/academic`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({ minimumCgpa: 3.9 }),
      }
    );
    assert.equal(blockedAcademic.status, 403);

    const blockedSkillAdd = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/skills`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          skillName: 'GraphQL',
          requirementType: 'PREFERRED',
        }),
      }
    );
    assert.equal(blockedSkillAdd.status, 403);

    // Department Head sees criteria in review & company opportunity endpoints (#384)
    const dhReviewList = await fetch(
      `${baseUrl}/api/companies/capacities?companyId=${compAId}`,
      { headers: { Cookie: dhCookie } }
    );
    assert.equal(dhReviewList.status, 200);
    const dhReviewBody = (await dhReviewList.json()) as {
      data: Array<{
        id: string;
        selectionCriteria: {
          academicEligibility: { minimumCgpa: number | null };
          workModality: string | null;
          allocationPreference: { allocationAuthorizationStatus: string };
        };
      }>;
    };
    const matchedReview = dhReviewBody.data.find((i) => i.id === capacityId);
    assert.ok(matchedReview);
    assert.equal(matchedReview.selectionCriteria.academicEligibility.minimumCgpa, 2.85);
    assert.equal(matchedReview.selectionCriteria.workModality, 'HYBRID');
    assert.equal(
      matchedReview.selectionCriteria.allocationPreference
        .allocationAuthorizationStatus,
      'PENDING_APPROVAL'
    );

    const dhCriteriaDetail = await fetch(
      `${baseUrl}/api/companies/capacities/${capacityId}/criteria`,
      { headers: { Cookie: dhCookie } }
    );
    assert.equal(dhCriteriaDetail.status, 200);

    const dhOppDetail = await fetch(
      `${baseUrl}/api/companies/${compAId}/opportunities/${capacityId}`,
      { headers: { Cookie: dhCookie } }
    );
    assert.equal(dhOppDetail.status, 200);
    const dhOppBody = (await dhOppDetail.json()) as {
      data: {
        selectionCriteria?: { academicEligibility: { minimumCgpa: number | null } };
      };
    };
    assert.equal(
      dhOppBody.data.selectionCriteria?.academicEligibility.minimumCgpa,
      2.85
    );

    // Department Head cannot APPROVE capacity while reserved-slot policy is still PENDING_APPROVAL
    const prematureApprove = await fetch(
      `${baseUrl}/api/companies/capacities/${capacityId}/review`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
        body: JSON.stringify({ decision: 'APPROVED' }),
      }
    );
    assert.equal(prematureApprove.status, 409);

    // Department Head requests revision -> criteria becomes editable again (#383)
    const revReq = await fetch(
      `${baseUrl}/api/companies/capacities/${capacityId}/review`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
        body: JSON.stringify({
          decision: 'REVISION_REQUESTED',
          reviewFeedback: 'Please update work modality to REMOTE and clarify CGPA.',
        }),
      }
    );
    assert.equal(revReq.status, 200);

    const editModalityInRevision = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/work-modality`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({ workModality: 'REMOTE' }),
      }
    );
    assert.equal(editModalityInRevision.status, 200);

    // Resubmit preserves criteria history snapshot (#383)
    const resubmitRes = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/resubmit`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({
          note: 'Updated work modality to REMOTE as requested.',
        }),
      }
    );
    assert.equal(resubmitRes.status, 200);

    const criteriaAfterResubmit = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria`,
      { headers: { Cookie: repACookie } }
    );
    assert.equal(criteriaAfterResubmit.status, 200);
    const resubmitBody = (await criteriaAfterResubmit.json()) as {
      data: {
        workModality: string;
        histories: Array<{ action: string }>;
      };
    };
    assert.equal(resubmitBody.data.workModality, 'REMOTE');
    assert.ok(
      resubmitBody.data.histories.some(
        (entry) => entry.action === 'PRESERVED_ON_RESUBMIT'
      )
    );
  });

  it('authorizes policy, approves capacity, locks criteria edits, and exposes safe criteria to Students (#381, #383, #385)', async () => {
    const authRes = await fetch(
      `${baseUrl}/api/companies/capacities/${capacityId}/criteria/allocation-policy`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
        body: JSON.stringify({
          decision: 'APPROVED',
          note: 'Approved 2 affirmative-action seats under DBU-AA-2026.',
        }),
      }
    );
    assert.equal(authRes.status, 200);

    const approveRes = await fetch(
      `${baseUrl}/api/companies/capacities/${capacityId}/review`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: dhCookie },
        body: JSON.stringify({
          decision: 'APPROVED',
          reviewFeedback: 'Criteria and capacity verified and approved.',
        }),
      }
    );
    assert.equal(approveRes.status, 200);

    // Criteria must remain locked while APPROVED
    const lockedAfterApprove = await fetch(
      `${baseUrl}/api/companies/me/capacities/${capacityId}/criteria/work-modality`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: repACookie },
        body: JSON.stringify({ workModality: 'ON_SITE' }),
      }
    );
    assert.equal(lockedAfterApprove.status, 403);

    // Student sees approved selection criteria via approved-capacities (#385)
    const studentList = await fetch(
      `${baseUrl}/api/companies/approved-capacities?academicYear=2026`,
      { headers: { Cookie: studentCookie } }
    );
    assert.equal(studentList.status, 200);
    const listBody = (await studentList.json()) as {
      data: Array<{
        id: string;
        selectionCriteria: {
          minimumCgpa: number | null;
          workModality: string | null;
          approvedReservedFemaleSlots: number | null;
          technicalSkills: Array<{ skillName: string }>;
          certifications: Array<{ certificationName: string }>;
          prerequisiteCourses: Array<{ courseName: string }>;
        };
      }>;
    };
    const match = listBody.data.find((item) => item.id === capacityId);
    assert.ok(match);
    assert.equal(match.selectionCriteria.minimumCgpa, 2.85);
    assert.equal(match.selectionCriteria.workModality, 'REMOTE');
    assert.equal(match.selectionCriteria.approvedReservedFemaleSlots, 2);
    assert.equal(match.selectionCriteria.technicalSkills[0].skillName, 'TypeScript');

    // Direct approved-criteria endpoint returns public-safe shape without internal policy notes or history
    const studentDetail = await fetch(
      `${baseUrl}/api/companies/approved-capacities/${capacityId}/criteria`,
      { headers: { Cookie: studentCookie } }
    );
    assert.equal(studentDetail.status, 200);
    const detailBody = (await studentDetail.json()) as {
      data: Record<string, unknown>;
    };
    assert.equal(detailBody.data.workModality, 'REMOTE');
    assert.equal(detailBody.data.minimumCgpa, 2.85);
    assert.equal('histories' in detailBody.data, false);
    assert.equal('allocationPolicyJustification' in detailBody.data, false);

    // Student module direct endpoint (#385)
    const studentModuleCriteria = await fetch(
      `${baseUrl}/api/student/companies/${capacityId}/criteria`,
      { headers: { Cookie: studentCookie } }
    );
    assert.equal(studentModuleCriteria.status, 200);
  });
});
