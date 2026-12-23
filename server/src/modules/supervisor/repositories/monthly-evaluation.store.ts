import fs from 'node:fs/promises';
import path from 'node:path';
import type { Prisma } from '@prisma/client';
import { prisma } from '../../../config/prisma';
import {
  buildEmptyMonthlyEvaluations,
  computeDbuRubricTotals,
} from '../domain/dbu-evaluation.policy';
import {
  parseStoredAttendanceSnapshot,
  parseStoredDbuScores,
  parseStoredDigitalSignature,
} from '../validations/evaluations.validation';
import type {
  MonthlyAttendanceSnapshotDTO,
  MonthlyDigitalSignatureDTO,
  MonthlyEvaluationActionInput,
  MonthlyEvaluationRecordDTO,
} from '../types/evaluations.types';

function resolveServerRoot(): string {
  const cwdBase = path.basename(process.cwd());
  return cwdBase === 'server'
    ? process.cwd()
    : path.resolve(process.cwd(), 'server');
}

const LEGACY_MONTHLY_EVAL_DIR = path.join(
  resolveServerRoot(),
  'uploads',
  'supervisor-evaluations'
);

function resolveLegacyPlacementFilePath(placementId: string): string {
  const safeId =
    path.basename(placementId.trim()).replace(/[^a-zA-Z0-9_-]/g, '_') ||
    'unknown';
  return path.join(LEGACY_MONTHLY_EVAL_DIR, `${safeId}.json`);
}

const MONTHLY_REPORT_METADATA_SELECT = {
  id: true,
  placementId: true,
  supervisorId: true,
  studentId: true,
  monthNumber: true,
  monthLabel: true,
  status: true,
  scores: true,
  generalSubtotal: true,
  personalSubtotal: true,
  professionalSubtotal: true,
  totalPercentage: true,
  remark: true,
  submittedToHead: true,
  digitalSignature: true,
  attendanceSnapshot: true,
  pdfFileName: true,
  submittedAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.SupervisorMonthlyReportSelect;

async function readLegacyMonthsFromDisk(
  placementId: string
): Promise<MonthlyEvaluationRecordDTO[] | null> {
  try {
    const raw = await fs.readFile(
      resolveLegacyPlacementFilePath(placementId),
      'utf8'
    );
    const parsed = JSON.parse(raw) as Partial<MonthlyEvaluationRecordDTO>[];
    if (!Array.isArray(parsed)) {
      return null;
    }

    const defaults = buildEmptyMonthlyEvaluations();
    return defaults.map((def) => {
      const match = parsed.find((m) => m.monthNumber === def.monthNumber);
      if (!match || !match.scores) {
        return def;
      }
      const scores = parseStoredDbuScores(match.scores);
      const totals = computeDbuRubricTotals(scores);
      return {
        monthNumber: def.monthNumber,
        monthLabel:
          typeof match.monthLabel === 'string' && match.monthLabel.trim()
            ? match.monthLabel
            : def.monthLabel,
        status:
          match.status === 'SUBMITTED'
            ? 'SUBMITTED'
            : match.status === 'DRAFT'
              ? 'DRAFT'
              : 'NOT_STARTED',
        scores,
        generalSubtotal: totals.generalSubtotal,
        personalSubtotal: totals.personalSubtotal,
        professionalSubtotal: totals.professionalSubtotal,
        totalPercentage: totals.totalPercentage,
        remark: typeof match.remark === 'string' ? match.remark : null,
        updatedAt: typeof match.updatedAt === 'string' ? match.updatedAt : null,
        submittedAt:
          typeof match.submittedAt === 'string' ? match.submittedAt : null,
        submittedToHead:
          typeof match.submittedToHead === 'boolean'
            ? match.submittedToHead
            : match.status === 'SUBMITTED',
        digitalSignature: parseStoredDigitalSignature(match.digitalSignature),
        pdfFileName:
          typeof match.pdfFileName === 'string' ? match.pdfFileName : null,
        pdfUrl: typeof match.pdfUrl === 'string' ? match.pdfUrl : null,
        attendanceSnapshot: parseStoredAttendanceSnapshot(
          match.attendanceSnapshot
        ),
      };
    });
  } catch {
    return null;
  }
}

export interface UpsertMonthlyReportOptions {
  supervisorId?: string;
  studentId?: string;
  attendanceSnapshot?: MonthlyAttendanceSnapshotDTO | null;
  digitalSignature?: MonthlyDigitalSignatureDTO | null;
  pdfFileName?: string | null;
}

export interface IMonthlyEvaluationStore {
  findByPlacementId(placementId: string): Promise<MonthlyEvaluationRecordDTO[]>;
  listAllStoredPlacementIds(): Promise<string[]>;
  upsertMonth(
    placementId: string,
    monthNumber: 1 | 2 | 3 | 4,
    input: MonthlyEvaluationActionInput,
    targetStatus: 'DRAFT' | 'SUBMITTED',
    options?: UpsertMonthlyReportOptions
  ): Promise<MonthlyEvaluationRecordDTO[]>;
}

class PrismaMonthlyEvaluationStore implements IMonthlyEvaluationStore {
  async findByPlacementId(
    placementId: string
  ): Promise<MonthlyEvaluationRecordDTO[]> {
    const [dbRows, legacyMonths] = await Promise.all([
      prisma.supervisorMonthlyReport.findMany({
        where: { placementId },
        orderBy: { monthNumber: 'asc' },
        select: MONTHLY_REPORT_METADATA_SELECT,
      }),
      readLegacyMonthsFromDisk(placementId),
    ]);

    if (dbRows.length === 0) {
      return legacyMonths ?? buildEmptyMonthlyEvaluations();
    }

    const baseMonths = legacyMonths ?? buildEmptyMonthlyEvaluations();
    const byMonth = new Map(dbRows.map((row) => [row.monthNumber, row]));

    return baseMonths.map((fallback) => {
      const row = byMonth.get(fallback.monthNumber);
      if (!row) {
        return fallback;
      }
      const scores = parseStoredDbuScores(row.scores);
      const totals = computeDbuRubricTotals(scores);
      const useStoredSubtotals =
        totals.totalPercentage === 0 && row.totalPercentage > 0;
      return {
        monthNumber: fallback.monthNumber,
        monthLabel: row.monthLabel.trim() || fallback.monthLabel,
        status:
          row.status === 'SUBMITTED'
            ? 'SUBMITTED'
            : row.status === 'DRAFT'
              ? 'DRAFT'
              : 'NOT_STARTED',
        scores,
        generalSubtotal: useStoredSubtotals
          ? row.generalSubtotal
          : totals.generalSubtotal,
        personalSubtotal: useStoredSubtotals
          ? row.personalSubtotal
          : totals.personalSubtotal,
        professionalSubtotal: useStoredSubtotals
          ? row.professionalSubtotal
          : totals.professionalSubtotal,
        totalPercentage: useStoredSubtotals
          ? row.totalPercentage
          : totals.totalPercentage,
        remark: row.remark,
        updatedAt: row.updatedAt.toISOString(),
        submittedAt: row.submittedAt ? row.submittedAt.toISOString() : null,
        submittedToHead: row.submittedToHead,
        digitalSignature: parseStoredDigitalSignature(row.digitalSignature),
        pdfFileName: row.pdfFileName,
        pdfUrl: null,
        attendanceSnapshot: parseStoredAttendanceSnapshot(row.attendanceSnapshot),
      };
    });
  }

  async listAllStoredPlacementIds(): Promise<string[]> {
    const [dbRows, diskEntries] = await Promise.all([
      prisma.supervisorMonthlyReport.findMany({
        distinct: ['placementId'],
        select: { placementId: true },
      }),
      fs.readdir(LEGACY_MONTHLY_EVAL_DIR).catch(() => [] as string[]),
    ]);

    const ids = new Set<string>(dbRows.map((r) => r.placementId));
    for (const name of diskEntries) {
      if (name.endsWith('.json')) {
        const id = name.slice(0, -'.json'.length).trim();
        if (id) ids.add(id);
      }
    }
    return Array.from(ids);
  }

  async upsertMonth(
    placementId: string,
    monthNumber: 1 | 2 | 3 | 4,
    input: MonthlyEvaluationActionInput,
    targetStatus: 'DRAFT' | 'SUBMITTED',
    options?: UpsertMonthlyReportOptions
  ): Promise<MonthlyEvaluationRecordDTO[]> {
    const totals = computeDbuRubricTotals(input.scores);
    const existingList = await this.findByPlacementId(placementId);
    const existingItem = existingList.find((m) => m.monthNumber === monthNumber);

    let supervisorId = options?.supervisorId;
    let studentId = options?.studentId;
    if (!supervisorId || !studentId) {
      const placement = await prisma.placement.findUnique({
        where: { id: placementId },
        select: { supervisorId: true, studentId: true },
      });
      supervisorId = supervisorId ?? placement?.supervisorId ?? '';
      studentId = studentId ?? placement?.studentId ?? '';
    }

    const monthLabel =
      input.monthLabel?.trim() ||
      existingItem?.monthLabel ||
      `Month ${monthNumber}`;
    const remark =
      input.remark !== undefined
        ? input.remark?.trim() || null
        : (existingItem?.remark ?? null);
    const submittedAtDate =
      targetStatus === 'SUBMITTED'
        ? new Date()
        : existingItem?.submittedAt
          ? new Date(existingItem.submittedAt)
          : null;
    const submittedToHead =
      targetStatus === 'SUBMITTED'
        ? true
        : (existingItem?.submittedToHead ?? false);
    const digitalSignature =
      targetStatus === 'SUBMITTED'
        ? (options?.digitalSignature ?? existingItem?.digitalSignature ?? null)
        : (existingItem?.digitalSignature ?? null);
    const attendanceSnapshot =
      targetStatus === 'SUBMITTED'
        ? (options?.attendanceSnapshot ?? existingItem?.attendanceSnapshot ?? null)
        : (existingItem?.attendanceSnapshot ?? null);
    const pdfFileName =
      targetStatus === 'SUBMITTED'
        ? (options?.pdfFileName ?? existingItem?.pdfFileName ?? null)
        : (existingItem?.pdfFileName ?? null);

    await prisma.supervisorMonthlyReport.upsert({
      where: {
        placementId_monthNumber: {
          placementId,
          monthNumber,
        },
      },
      create: {
        placementId,
        supervisorId,
        studentId,
        monthNumber,
        monthLabel,
        status: targetStatus,
        scores: input.scores as unknown as Prisma.InputJsonValue,
        generalSubtotal: totals.generalSubtotal,
        personalSubtotal: totals.personalSubtotal,
        professionalSubtotal: totals.professionalSubtotal,
        totalPercentage: totals.totalPercentage,
        remark,
        submittedToHead,
        ...(digitalSignature
          ? {
              digitalSignature:
                digitalSignature as unknown as Prisma.InputJsonValue,
            }
          : {}),
        ...(attendanceSnapshot
          ? {
              attendanceSnapshot:
                attendanceSnapshot as unknown as Prisma.InputJsonValue,
            }
          : {}),
        pdfFileName,
        submittedAt: submittedAtDate,
      },
      update: {
        supervisorId,
        monthLabel,
        status: targetStatus,
        scores: input.scores as unknown as Prisma.InputJsonValue,
        generalSubtotal: totals.generalSubtotal,
        personalSubtotal: totals.personalSubtotal,
        professionalSubtotal: totals.professionalSubtotal,
        totalPercentage: totals.totalPercentage,
        remark,
        submittedToHead,
        ...(digitalSignature
          ? {
              digitalSignature:
                digitalSignature as unknown as Prisma.InputJsonValue,
            }
          : {}),
        ...(attendanceSnapshot
          ? {
              attendanceSnapshot:
                attendanceSnapshot as unknown as Prisma.InputJsonValue,
            }
          : {}),
        pdfFileName,
        submittedAt: submittedAtDate,
      },
    });

    return this.findByPlacementId(placementId);
  }
}

export const monthlyEvaluationStore: IMonthlyEvaluationStore =
  new PrismaMonthlyEvaluationStore();
