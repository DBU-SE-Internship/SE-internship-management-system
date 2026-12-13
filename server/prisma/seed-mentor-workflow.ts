import 'dotenv/config';
import { prisma } from '../src/config/prisma';

async function main() {
  const now = new Date();
  const daysAgo = (d: number) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);
  const daysFromNow = (d: number) => new Date(now.getTime() + d * 24 * 60 * 60 * 1000);

  // 1. Department Head
  const deptHead = await prisma.user.upsert({
    where: { email: 'depthead@dbu.edu.et' },
    update: { name: 'Dr. Tesfaye Kebede', role: 'DEPARTMENT_HEAD', portalType: 'INSIDER', status: 'ACTIVE' },
    create: {
      name: 'Dr. Tesfaye Kebede',
      email: 'depthead@dbu.edu.et',
      emailVerified: true,
      identifier: 'STAFF-DH-001',
      role: 'DEPARTMENT_HEAD',
      portalType: 'INSIDER',
      status: 'ACTIVE',
    },
  });

  // 2. Academic Mentor
  const mentor = await prisma.user.upsert({
    where: { email: 'samuell@gmail.com' },
    update: { name: 'Prof. Samuel Abera Mekonn', role: 'MENTOR', portalType: 'INSIDER', status: 'ACTIVE' },
    create: {
      name: 'Prof. Samuel Abera Mekonn',
      email: 'samuell@gmail.com',
      emailVerified: true,
      identifier: 'STAFF-MEKONN-001',
      role: 'MENTOR',
      portalType: 'INSIDER',
      status: 'ACTIVE',
    },
  });

  // 3. Companies
  const companySpecs = [
    { name: 'Ethio Telecom IT Division', sector: 'Telecommunications', city: 'Addis Ababa' },
    { name: 'Commercial Bank of Ethiopia - Tech Hub', sector: 'FinTech & Banking', city: 'Addis Ababa' },
    { name: 'INSA Software Engineering Center', sector: 'Cybersecurity & Systems', city: 'Addis Ababa' },
  ];

  const companies = [];
  for (const spec of companySpecs) {
    const existing = await prisma.company.findFirst({ where: { name: spec.name } });
    if (existing) {
      companies.push(existing);
    } else {
      companies.push(
        await prisma.company.create({
          data: {
            name: spec.name,
            industrySector: spec.sector,
            address: `${spec.city}, Ethiopia`,
            city: spec.city,
            partnershipStatus: 'ACTIVE',
            verificationStatus: 'VERIFIED',
            isProfileCompleted: true,
            registeredById: deptHead.id,
          },
        })
      );
    }
  }

  // 4. Supervisors
  const supervisorSpecs = [
    { email: 'dawit@ethiotelecom.et', name: 'Dawit Tadesse', identifier: 'SUP-ET-001', companyId: companies[0].id },
    { email: 'tigist@cbe.et', name: 'Tigist Hailu', identifier: 'SUP-CBE-002', companyId: companies[1].id },
    { email: 'bereket@insa.gov.et', name: 'Bereket Tesfaye', identifier: 'SUP-INSA-003', companyId: companies[2].id },
  ];

  const supervisors = [];
  for (const s of supervisorSpecs) {
    supervisors.push(
      await prisma.user.upsert({
        where: { email: s.email },
        update: { name: s.name, companyId: s.companyId, role: 'SUPERVISOR', portalType: 'OUTSIDER', status: 'ACTIVE' },
        create: {
          name: s.name,
          email: s.email,
          emailVerified: true,
          identifier: s.identifier,
          role: 'SUPERVISOR',
          portalType: 'OUTSIDER',
          status: 'ACTIVE',
          companyId: s.companyId,
        },
      })
    );
  }

  // 5. Students
  const studentSpecs = [
    { email: 'abebe@dbu.edu.et', name: 'Abebe Bikila', identifier: 'UGR/1401/14' },
    { email: 'sara@dbu.edu.et', name: 'Sara Mekonnen', identifier: 'UGR/1428/14' },
    { email: 'yonas@dbu.edu.et', name: 'Yonas Alemu', identifier: 'UGR/1455/14' },
  ];

  const students = [];
  for (const st of studentSpecs) {
    const existing = await prisma.user.findFirst({
      where: { OR: [{ email: st.email }, { identifier: st.identifier }] },
    });
    if (existing) {
      students.push(existing);
    } else {
      students.push(
        await prisma.user.create({
          data: {
            name: st.name,
            email: st.email,
            emailVerified: true,
            identifier: st.identifier,
            role: 'STUDENT',
            portalType: 'INSIDER',
            status: 'ACTIVE',
          },
        })
      );
    }
  }

  // 6. Placements
  const placements = [];
  for (let i = 0; i < students.length; i++) {
    const existing = await prisma.placement.findFirst({
      where: { studentId: students[i].id, mentorId: mentor.id },
    });
    if (existing) {
      placements.push(existing);
    } else {
      placements.push(
        await prisma.placement.create({
          data: {
            studentId: students[i].id,
            companyId: companies[i].id,
            mentorId: mentor.id,
            supervisorId: supervisors[i].id,
            assignedById: deptHead.id,
            academicYear: '2025/26',
            status: 'ACTIVE',
            startDate: daysAgo(45),
            endDate: daysFromNow(45),
          },
        })
      );
    }
  }

  // 7. Sample Reports (Weekly + Final)
  const existingReports = await prisma.report.count({ where: { placement: { mentorId: mentor.id } } });
  if (existingReports === 0) {
    const pdfBytes = Buffer.from(
      '%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n4 0 obj << /Length 64 >> stream\nBT /F1 12 Tf 50 740 Td (DBU SE Internship Report Document) Tj ET\nendstream endobj\n5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\nxref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000241 00000 n \n0000000355 00000 n \ntrailer << /Size 6 /Root 1 0 R >>\nstartxref\n425\n%%EOF',
      'utf8'
    );

    for (let i = 0; i < placements.length; i++) {
      const file = await prisma.reportFile.create({
        data: {
          studentId: students[i].id,
          originalName: `${students[i].name.replace(/\s+/g, '_')}_Final_Report.pdf`,
          mimeType: 'application/pdf',
          sizeBytes: pdfBytes.length,
          content: pdfBytes,
        },
      });

      const finalReport = await prisma.report.create({
        data: {
          placementId: placements[i].id,
          studentId: students[i].id,
          reportType: 'FINAL',
          title: `Final Internship Report — ${students[i].name}`,
          summary: 'Complete internship report covering system design, implementation, and recommendations.',
          fileUrl: `/api/student/report-files/${file.id}`,
          fileName: file.originalName,
          mimeType: file.mimeType,
          sizeBytes: file.sizeBytes,
          status: 'SUBMITTED',
          currentVersion: 1,
          submittedAt: daysAgo(1),
        },
      });

      await prisma.reportVersion.create({
        data: {
          reportId: finalReport.id,
          versionNumber: 1,
          title: finalReport.title,
          summary: finalReport.summary,
          fileUrl: finalReport.fileUrl,
          fileName: finalReport.fileName,
          mimeType: finalReport.mimeType,
          sizeBytes: finalReport.sizeBytes,
          submittedAt: finalReport.submittedAt,
        },
      });
    }
  }

  console.log('[Workflow Seed] Ready: DeptHead (depthead@dbu.edu.et), Mentor (samuell@gmail.com), 3 Supervisors, 3 Students.');
}

main()
  .catch((err) => {
    console.error('[Workflow Seed Error]:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
