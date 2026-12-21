import fs from 'node:fs/promises';
import path from 'node:path';
import { prisma } from '../../../config/prisma';
import type { DbuFinalReportAssessmentDTO } from '../types/final-reports.types';
import { parseStoredDbuAssessment } from '../validations/final-reports.validation';

function resolveServerRoot(): string {
  const cwdBase = path.basename(process.cwd());
  return cwdBase === 'server'
    ? process.cwd()
    : path.resolve(process.cwd(), 'server');
}

const FINAL_REPORTS_DIR = path.join(
  resolveServerRoot(),
  'uploads',
  'supervisor-final-reports'
);

function resolvePlacementPath(placementId: string): string {
  const safeId =
    path.basename(placementId.trim()).replace(/[^a-zA-Z0-9_-]/g, '_') ||
    'unknown';
  return path.join(FINAL_REPORTS_DIR, `${safeId}.json`);
}

function resolvePlacementPdfPath(placementId: string): string {
  const safeId =
    path.basename(placementId.trim()).replace(/[^a-zA-Z0-9_-]/g, '_') ||
    'unknown';
  return path.join(FINAL_REPORTS_DIR, `${safeId}.pdf`);
}

export const EMPTY_DBU_FINAL_REPORT_ASSESSMENT: DbuFinalReportAssessmentDTO =
  {
    organizationBenefit: '',
    functionalArea: '',
    functionalAreaStrengths: '',
    overallExperienceRating: null,
    observedDevelopment: '',
    completedProjectsSummary: '',
    projectRating: null,
    wouldEmployAgain: null,
    employAgainReason: '',
  };

export interface IFinalReportAssessmentStore {
  findByPlacementId(
    placementId: string
  ): Promise<DbuFinalReportAssessmentDTO | null>;
  saveByPlacementId(
    placementId: string,
    assessment: Partial<DbuFinalReportAssessmentDTO>
  ): Promise<DbuFinalReportAssessmentDTO>;
  savePdf(placementId: string, buffer: Buffer, fileName?: string): Promise<void>;
  readPdf(placementId: string): Promise<Buffer | null>;
}

class FileFinalReportAssessmentStore implements IFinalReportAssessmentStore {
  async findByPlacementId(
    placementId: string
  ): Promise<DbuFinalReportAssessmentDTO | null> {
    try {
      const raw = await fs.readFile(resolvePlacementPath(placementId), 'utf8');
      const parsedJson = JSON.parse(raw) as unknown;
      return parseStoredDbuAssessment(parsedJson);
    } catch {
      return null;
    }
  }

  async saveByPlacementId(
    placementId: string,
    assessment: Partial<DbuFinalReportAssessmentDTO>
  ): Promise<DbuFinalReportAssessmentDTO> {
    const existing =
      (await this.findByPlacementId(placementId)) ??
      EMPTY_DBU_FINAL_REPORT_ASSESSMENT;

    const merged: DbuFinalReportAssessmentDTO = {
      organizationBenefit:
        assessment.organizationBenefit ?? existing.organizationBenefit,
      functionalArea: assessment.functionalArea ?? existing.functionalArea,
      functionalAreaStrengths:
        assessment.functionalAreaStrengths ?? existing.functionalAreaStrengths,
      overallExperienceRating:
        assessment.overallExperienceRating !== undefined
          ? assessment.overallExperienceRating
          : existing.overallExperienceRating,
      observedDevelopment:
        assessment.observedDevelopment ?? existing.observedDevelopment,
      completedProjectsSummary:
        assessment.completedProjectsSummary ?? existing.completedProjectsSummary,
      projectRating:
        assessment.projectRating !== undefined
          ? assessment.projectRating
          : existing.projectRating,
      wouldEmployAgain:
        assessment.wouldEmployAgain !== undefined
          ? assessment.wouldEmployAgain
          : existing.wouldEmployAgain,
      employAgainReason:
        assessment.employAgainReason ?? existing.employAgainReason,
    };

    await fs.mkdir(FINAL_REPORTS_DIR, { recursive: true });
    await fs.writeFile(
      resolvePlacementPath(placementId),
      JSON.stringify(merged, null, 2),
      'utf8'
    );

    return merged;
  }

  async savePdf(
    placementId: string,
    buffer: Buffer,
    fileName?: string
  ): Promise<void> {
    await prisma.supervisorFinalReport.updateMany({
      where: { placementId },
      data: {
        pdfContent: Uint8Array.from(buffer),
        ...(fileName ? { pdfFileName: fileName } : {}),
      },
    });

    await fs.mkdir(FINAL_REPORTS_DIR, { recursive: true });
    await fs.writeFile(resolvePlacementPdfPath(placementId), buffer);
  }

  async readPdf(placementId: string): Promise<Buffer | null> {
    const row = await prisma.supervisorFinalReport.findUnique({
      where: { placementId },
      select: { pdfContent: true },
    });
    if (row?.pdfContent) {
      return Buffer.from(row.pdfContent);
    }

    try {
      return await fs.readFile(resolvePlacementPdfPath(placementId));
    } catch {
      return null;
    }
  }
}

export const finalReportAssessmentStore: IFinalReportAssessmentStore =
  new FileFinalReportAssessmentStore();
