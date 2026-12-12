import fs from 'node:fs/promises';
import path from 'node:path';
import {
  buildEmptyMonthlyEvaluations,
  computeDbuRubricTotals,
} from '../domain/dbu-evaluation.policy';
import type {
  MonthlyEvaluationActionInput,
  MonthlyEvaluationRecordDTO,
} from '../types/evaluations.types';

function resolveServerRoot(): string {
  const cwdBase = path.basename(process.cwd());
  return cwdBase === 'server'
    ? process.cwd()
    : path.resolve(process.cwd(), 'server');
}

const MONTHLY_EVAL_DIR = path.join(
  resolveServerRoot(),
  'uploads',
  'supervisor-evaluations'
);

function resolvePlacementFilePath(placementId: string): string {
  const safeId =
    path.basename(placementId.trim()).replace(/[^a-zA-Z0-9_-]/g, '_') ||
    'unknown';
  return path.join(MONTHLY_EVAL_DIR, `${safeId}.json`);
}

export interface IMonthlyEvaluationStore {
  findByPlacementId(placementId: string): Promise<MonthlyEvaluationRecordDTO[]>;
  upsertMonth(
    placementId: string,
    monthNumber: 1 | 2 | 3 | 4,
    input: MonthlyEvaluationActionInput,
    targetStatus: 'DRAFT' | 'SUBMITTED'
  ): Promise<MonthlyEvaluationRecordDTO[]>;
}

class FileMonthlyEvaluationStore implements IMonthlyEvaluationStore {
  async findByPlacementId(
    placementId: string
  ): Promise<MonthlyEvaluationRecordDTO[]> {
    try {
      const raw = await fs.readFile(
        resolvePlacementFilePath(placementId),
        'utf8'
      );
      const parsed = JSON.parse(raw) as Partial<MonthlyEvaluationRecordDTO>[];
      const defaults = buildEmptyMonthlyEvaluations();
      if (!Array.isArray(parsed)) {
        return defaults;
      }

      return defaults.map((def) => {
        const match = parsed.find((m) => m.monthNumber === def.monthNumber);
        if (!match || !match.scores) {
          return def;
        }
        const totals = computeDbuRubricTotals(match.scores);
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
          scores: match.scores,
          generalSubtotal: totals.generalSubtotal,
          personalSubtotal: totals.personalSubtotal,
          professionalSubtotal: totals.professionalSubtotal,
          totalPercentage: totals.totalPercentage,
          remark: typeof match.remark === 'string' ? match.remark : null,
          updatedAt:
            typeof match.updatedAt === 'string' ? match.updatedAt : null,
          submittedAt:
            typeof match.submittedAt === 'string' ? match.submittedAt : null,
        };
      });
    } catch {
      return buildEmptyMonthlyEvaluations();
    }
  }

  async upsertMonth(
    placementId: string,
    monthNumber: 1 | 2 | 3 | 4,
    input: MonthlyEvaluationActionInput,
    targetStatus: 'DRAFT' | 'SUBMITTED'
  ): Promise<MonthlyEvaluationRecordDTO[]> {
    const current = await this.findByPlacementId(placementId);
    const totals = computeDbuRubricTotals(input.scores);
    const nowIso = new Date().toISOString();

    const updatedList = current.map((item) => {
      if (item.monthNumber !== monthNumber) {
        return item;
      }
      return {
        monthNumber,
        monthLabel: input.monthLabel?.trim() || item.monthLabel,
        status: targetStatus,
        scores: input.scores,
        generalSubtotal: totals.generalSubtotal,
        personalSubtotal: totals.personalSubtotal,
        professionalSubtotal: totals.professionalSubtotal,
        totalPercentage: totals.totalPercentage,
        remark:
          input.remark !== undefined
            ? input.remark?.trim() || null
            : item.remark,
        updatedAt: nowIso,
        submittedAt: targetStatus === 'SUBMITTED' ? nowIso : item.submittedAt,
      };
    });

    await fs.mkdir(MONTHLY_EVAL_DIR, { recursive: true });
    await fs.writeFile(
      resolvePlacementFilePath(placementId),
      JSON.stringify(updatedList, null, 2),
      'utf8'
    );

    return updatedList;
  }
}

export const monthlyEvaluationStore: IMonthlyEvaluationStore =
  new FileMonthlyEvaluationStore();
