import fs from 'node:fs/promises';
import path from 'node:path';
import { prisma } from '../../../config/prisma';

function resolveServerRoot(): string {
  const cwdBase = path.basename(process.cwd());
  return cwdBase === 'server'
    ? process.cwd()
    : path.resolve(process.cwd(), 'server');
}

const LEGACY_MONTHLY_REPORT_PDF_DIR = path.join(
  resolveServerRoot(),
  'uploads',
  'supervisor-monthly-reports'
);

function resolveLegacyPdfFilePath(
  placementId: string,
  monthNumber: 1 | 2 | 3 | 4
): string {
  const safeId =
    path.basename(placementId.trim()).replace(/[^a-zA-Z0-9_-]/g, '_') ||
    'unknown';
  return path.join(
    LEGACY_MONTHLY_REPORT_PDF_DIR,
    `${safeId}-month-${monthNumber}.pdf`
  );
}

export interface IMonthlyReportPdfStore {
  savePdf(
    placementId: string,
    monthNumber: 1 | 2 | 3 | 4,
    buffer: Buffer
  ): Promise<void>;
  readPdf(
    placementId: string,
    monthNumber: 1 | 2 | 3 | 4
  ): Promise<Buffer | null>;
}

class PrismaMonthlyReportPdfStore implements IMonthlyReportPdfStore {
  async savePdf(
    placementId: string,
    monthNumber: 1 | 2 | 3 | 4,
    buffer: Buffer
  ): Promise<void> {
    await prisma.supervisorMonthlyReport.updateMany({
      where: {
        placementId,
        monthNumber,
      },
      data: {
        pdfContent: Uint8Array.from(buffer),
      },
    });
  }

  async readPdf(
    placementId: string,
    monthNumber: 1 | 2 | 3 | 4
  ): Promise<Buffer | null> {
    const row = await prisma.supervisorMonthlyReport.findUnique({
      where: {
        placementId_monthNumber: {
          placementId,
          monthNumber,
        },
      },
      select: { pdfContent: true },
    });

    if (row?.pdfContent) {
      return Buffer.from(row.pdfContent);
    }

    try {
      return await fs.readFile(
        resolveLegacyPdfFilePath(placementId, monthNumber)
      );
    } catch {
      return null;
    }
  }
}

export const monthlyReportPdfStore: IMonthlyReportPdfStore =
  new PrismaMonthlyReportPdfStore();
