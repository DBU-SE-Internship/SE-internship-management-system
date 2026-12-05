import type { PlacementStatus, SupervisionVisitStatus } from '../types/dashboard.types';
import { SUPERVISOR_DEFAULT_MOCK_KEY } from '../shared/supervisor.constants';

export interface MockPlacementRecord {
  id: string;
  supervisorId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  studentEmail: string;
  studentPhoneNumber: string | null;
  studentSex: 'MALE' | 'FEMALE' | null;
  studentUniversity: string;
  studentDepartment: string;
  academicYear: string;
  batch: string;
  companyId: string;
  companyName: string;
  companySector: string;
  companyAddress: string;
  advisorId: string | null;
  advisorName: string | null;
  advisorIdentifier: string | null;
  advisorEmail: string | null;
  advisorPhoneNumber: string | null;
  startDate: string;
  endDate: string;
  status: PlacementStatus;
}

export interface MockTaskRecord {
  id: string;
  placementId: string;
  supervisorId: string;
  title: string;
  maxScore: number;
  awardedScore: number | null;
  dueDate: string | null;
  status: 'ASSIGNED' | 'SUBMITTED' | 'REVIEWED' | 'RETURNED' | 'CANCELLED';
}

export interface MockAttendanceRecord {
  id: string;
  placementId: string;
  supervisorId: string;
  date: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
  remark: string | null;
}

export interface MockVisitRecord {
  id: string;
  placementId: string;
  supervisorId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  advisorId: string;
  advisorName: string;
  companyName: string;
  scheduledAt: string;
  purpose: string;
  status: SupervisionVisitStatus;
}

export interface MockEvaluationSummaryRecord {
  placementId: string;
  status: 'DRAFT' | 'SUBMITTED';
  percentage: number | null;
  submittedAt: string | null;
}

export interface MockFinalReportSummaryRecord {
  placementId: string;
  status: 'NOT_STARTED' | 'DRAFT' | 'SUBMITTED';
  submittedAt: string | null;
}

export interface MockMessageThreadRecord {
  conversationId: string;
  supervisorId: string;
  unreadCount: number;
}

export const MOCK_PLACEMENTS: MockPlacementRecord[] = [
  {
    id: 'plc-sup-101',
    supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY,
    studentId: 'stu-01',
    studentName: 'Abebe Bikila',
    studentIdentifier: 'UGR/1401/14',
    studentEmail: 'abebe.bikila@dbu.edu.et',
    studentPhoneNumber: '+251 911 234 567',
    studentSex: 'MALE',
    studentUniversity: 'Debre Berhan University',
    studentDepartment: 'Software Engineering',
    academicYear: '2026/27',
    batch: '2015 E.C.',
    companyId: 'cmp-01',
    companyName: 'Ethio Telecom IT Division',
    companySector: 'Telecommunications',
    companyAddress: 'Addis Ababa, Churchill Ave',
    advisorId: 'adv-01',
    advisorName: 'Dr. Girma Alemu',
    advisorIdentifier: 'STAFF/DBU/SE/012',
    advisorEmail: 'girma.alemu@dbu.edu.et',
    advisorPhoneNumber: '+251 912 345 678',
    startDate: '2026-10-01T00:00:00.000Z',
    endDate: '2027-01-30T00:00:00.000Z',
    status: 'ACTIVE',
  },
  {
    id: 'plc-sup-102',
    supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY,
    studentId: 'stu-02',
    studentName: 'Sara Mekonnen',
    studentIdentifier: 'UGR/1428/14',
    studentEmail: 'sara.mekonnen@dbu.edu.et',
    studentPhoneNumber: '+251 913 456 789',
    studentSex: 'FEMALE',
    studentUniversity: 'Debre Berhan University',
    studentDepartment: 'Software Engineering',
    academicYear: '2026/27',
    batch: '2015 E.C.',
    companyId: 'cmp-01',
    companyName: 'Ethio Telecom IT Division',
    companySector: 'Telecommunications',
    companyAddress: 'Addis Ababa, Churchill Ave',
    advisorId: 'adv-01',
    advisorName: 'Dr. Girma Alemu',
    advisorIdentifier: 'STAFF/DBU/SE/012',
    advisorEmail: 'girma.alemu@dbu.edu.et',
    advisorPhoneNumber: '+251 912 345 678',
    startDate: '2026-10-01T00:00:00.000Z',
    endDate: '2027-01-30T00:00:00.000Z',
    status: 'ACTIVE',
  },
  {
    id: 'plc-sup-103',
    supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY,
    studentId: 'stu-03',
    studentName: 'Yonas Alemu',
    studentIdentifier: 'UGR/1455/14',
    studentEmail: 'yonas.alemu@dbu.edu.et',
    studentPhoneNumber: null,
    studentSex: 'MALE',
    studentUniversity: 'Debre Berhan University',
    studentDepartment: 'Software Engineering',
    academicYear: '2026/27',
    batch: '2015 E.C.',
    companyId: 'cmp-01',
    companyName: 'Ethio Telecom IT Division',
    companySector: 'Telecommunications',
    companyAddress: 'Addis Ababa, Churchill Ave',
    advisorId: 'adv-02',
    advisorName: 'Selamawit Bekele',
    advisorIdentifier: 'STAFF/DBU/SE/019',
    advisorEmail: 'selamawit.bekele@dbu.edu.et',
    advisorPhoneNumber: '+251 914 567 890',
    startDate: '2026-10-01T00:00:00.000Z',
    endDate: '2027-01-30T00:00:00.000Z',
    status: 'ACTIVE',
  },
  {
    id: 'plc-sup-104',
    supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY,
    studentId: 'stu-04',
    studentName: 'Meron Tadesse',
    studentIdentifier: 'UGR/1489/14',
    studentEmail: 'meron.tadesse@dbu.edu.et',
    studentPhoneNumber: '+251 915 678 901',
    studentSex: 'FEMALE',
    studentUniversity: 'Debre Berhan University',
    studentDepartment: 'Software Engineering',
    academicYear: '2026/27',
    batch: '2015 E.C.',
    companyId: 'cmp-01',
    companyName: 'Ethio Telecom IT Division',
    companySector: 'Telecommunications',
    companyAddress: 'Addis Ababa, Churchill Ave',
    advisorId: null,
    advisorName: null,
    advisorIdentifier: null,
    advisorEmail: null,
    advisorPhoneNumber: null,
    startDate: '2026-10-15T00:00:00.000Z',
    endDate: '2027-02-15T00:00:00.000Z',
    status: 'ASSIGNED',
  },
];

export const MOCK_TASKS: MockTaskRecord[] = [
  {
    id: 'tsk-01',
    placementId: 'plc-sup-101',
    supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY,
    title: 'Database Schema Design',
    maxScore: 20,
    awardedScore: null,
    dueDate: '2026-12-08T23:59:00.000Z',
    status: 'SUBMITTED',
  },
  {
    id: 'tsk-02',
    placementId: 'plc-sup-102',
    supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY,
    title: 'REST API Endpoints Implementation',
    maxScore: 30,
    awardedScore: null,
    dueDate: '2026-12-10T23:59:00.000Z',
    status: 'SUBMITTED',
  },
  {
    id: 'tsk-03',
    placementId: 'plc-sup-103',
    supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY,
    title: 'Authentication Integration',
    maxScore: 25,
    awardedScore: null,
    dueDate: '2026-12-12T23:59:00.000Z',
    status: 'SUBMITTED',
  },
  {
    id: 'tsk-04',
    placementId: 'plc-sup-101',
    supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY,
    title: 'System Requirements Walkthrough',
    maxScore: 20,
    awardedScore: 17,
    dueDate: '2026-11-28T23:59:00.000Z',
    status: 'REVIEWED',
  },
  {
    id: 'tsk-05',
    placementId: 'plc-sup-102',
    supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY,
    title: 'Frontend Dashboard Layout',
    maxScore: 25,
    awardedScore: null,
    dueDate: '2026-12-14T23:59:00.000Z',
    status: 'ASSIGNED',
  },
  {
    id: 'tsk-06',
    placementId: 'plc-sup-103',
    supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY,
    title: 'Duplicate Environment Setup Task',
    maxScore: 10,
    awardedScore: null,
    dueDate: null,
    status: 'CANCELLED',
  },
];

export const MOCK_ATTENDANCE: MockAttendanceRecord[] = [
  { id: 'att-01', placementId: 'plc-sup-101', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, date: '2026-11-23', status: 'ABSENT', remark: 'Unexcused absence' },
  { id: 'att-02', placementId: 'plc-sup-101', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, date: '2026-11-24', status: 'ABSENT', remark: 'Did not report' },
  { id: 'att-03', placementId: 'plc-sup-101', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, date: '2026-11-25', status: 'ABSENT', remark: null },
  { id: 'att-04', placementId: 'plc-sup-101', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, date: '2026-11-27', status: 'ABSENT', remark: null },
  { id: 'att-05', placementId: 'plc-sup-101', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, date: '2026-11-30', status: 'ABSENT', remark: null },
  { id: 'att-06', placementId: 'plc-sup-101', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, date: '2026-12-01', status: 'LATE', remark: 'Arrived 20 mins late' },
  { id: 'att-07', placementId: 'plc-sup-102', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, date: '2026-11-24', status: 'ABSENT', remark: null },
  { id: 'att-08', placementId: 'plc-sup-102', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, date: '2026-11-25', status: 'EXCUSED', remark: 'Medical note' },
  { id: 'att-09', placementId: 'plc-sup-102', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, date: '2026-11-26', status: 'ABSENT', remark: null },
  { id: 'att-10', placementId: 'plc-sup-102', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, date: '2026-11-27', status: 'EXCUSED', remark: 'University exam' },
  { id: 'att-11', placementId: 'plc-sup-102', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, date: '2026-11-28', status: 'LATE', remark: null },
  { id: 'att-12', placementId: 'plc-sup-102', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, date: '2026-12-01', status: 'ABSENT', remark: null },
  { id: 'att-13', placementId: 'plc-sup-103', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, date: '2026-12-01', status: 'PRESENT', remark: null },
];

export const MOCK_EVALUATIONS: MockEvaluationSummaryRecord[] = [
  { placementId: 'plc-sup-101', status: 'DRAFT', percentage: 42.5, submittedAt: null },
  { placementId: 'plc-sup-102', status: 'DRAFT', percentage: 0, submittedAt: null },
  { placementId: 'plc-sup-103', status: 'DRAFT', percentage: 0, submittedAt: null },
  { placementId: 'plc-sup-104', status: 'DRAFT', percentage: null, submittedAt: null },
];

export const MOCK_FINAL_REPORTS: MockFinalReportSummaryRecord[] = [
  { placementId: 'plc-sup-101', status: 'NOT_STARTED', submittedAt: null },
  { placementId: 'plc-sup-102', status: 'NOT_STARTED', submittedAt: null },
  { placementId: 'plc-sup-103', status: 'DRAFT', submittedAt: null },
  { placementId: 'plc-sup-104', status: 'NOT_STARTED', submittedAt: null },
];

export function buildMockVisits(): MockVisitRecord[] {
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  return [
    {
      id: 'vis-sup-201',
      placementId: 'plc-sup-101',
      supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY,
      studentId: 'stu-01',
      studentName: 'Abebe Bikila',
      studentIdentifier: 'UGR/1401/14',
      advisorId: 'adv-01',
      advisorName: 'Dr. Girma Alemu',
      companyName: 'Ethio Telecom IT Division',
      scheduledAt: new Date(now + 2 * dayMs).toISOString(),
      purpose: 'Midterm progress & attendance follow-up',
      status: 'PENDING',
    },
    {
      id: 'vis-sup-202',
      placementId: 'plc-sup-102',
      supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY,
      studentId: 'stu-02',
      studentName: 'Sara Mekonnen',
      studentIdentifier: 'UGR/1428/14',
      advisorId: 'adv-01',
      advisorName: 'Dr. Girma Alemu',
      companyName: 'Ethio Telecom IT Division',
      scheduledAt: new Date(now + 5 * dayMs).toISOString(),
      purpose: 'Technical task review & workplace assessment',
      status: 'CONFIRMED',
    },
    {
      id: 'vis-sup-203',
      placementId: 'plc-sup-103',
      supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY,
      studentId: 'stu-03',
      studentName: 'Yonas Alemu',
      studentIdentifier: 'UGR/1455/14',
      advisorId: 'adv-02',
      advisorName: 'Selamawit Bekele',
      companyName: 'Ethio Telecom IT Division',
      scheduledAt: new Date(now + 1 * dayMs).toISOString(),
      purpose: 'Cancelled initial check-in',
      status: 'CANCELLED',
    },
    {
      id: 'vis-sup-204',
      placementId: 'plc-sup-101',
      supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY,
      studentId: 'stu-01',
      studentName: 'Abebe Bikila',
      studentIdentifier: 'UGR/1401/14',
      advisorId: 'adv-01',
      advisorName: 'Dr. Girma Alemu',
      companyName: 'Ethio Telecom IT Division',
      scheduledAt: new Date(now - 3 * dayMs).toISOString(),
      purpose: 'Week 2 orientation visit',
      status: 'COMPLETED',
    },
  ];
}

export const MOCK_MESSAGE_THREADS: MockMessageThreadRecord[] = [
  { conversationId: 'conv-01', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, unreadCount: 2 },
  { conversationId: 'conv-02', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, unreadCount: 1 },
  { conversationId: 'conv-03', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, unreadCount: 0 },
];

export function recordBelongsToSupervisor(
  recordSupervisorId: string,
  supervisorId: string
): boolean {
  return (
    recordSupervisorId === supervisorId ||
    recordSupervisorId === SUPERVISOR_DEFAULT_MOCK_KEY
  );
}
