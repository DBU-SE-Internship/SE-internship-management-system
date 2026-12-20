export function sanitizePdfText(raw: string): string {
  return raw
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, '-')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

export function truncateText(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, Math.max(0, maxLen - 3))}...`;
}

export function wrapPdfLines(
  rawText: string,
  maxCharsPerLine: number,
  maxLines = 8
): string[] {
  const normalized = rawText.replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
  if (!normalized) return ['-'];

  const words = normalized.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word.length > maxCharsPerLine ? truncateText(word, maxCharsPerLine) : word;
      continue;
    }

    if (current.length + 1 + word.length <= maxCharsPerLine) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      if (lines.length >= maxLines) {
        lines[maxLines - 1] = truncateText(lines[maxLines - 1], maxCharsPerLine);
        return lines;
      }
      current = word.length > maxCharsPerLine ? truncateText(word, maxCharsPerLine) : word;
    }
  }

  if (current) {
    lines.push(current);
  }
  if (lines.length > maxLines) {
    const sliced = lines.slice(0, maxLines);
    sliced[maxLines - 1] = truncateText(sliced[maxLines - 1], maxCharsPerLine);
    return sliced;
  }

  return lines;
}

export function drawText(
  ops: string[],
  x: number,
  y: number,
  text: string,
  options: { font?: 'F1' | 'F2'; size?: number; color?: string } = {}
): void {
  const font = options.font ?? 'F1';
  const size = options.size ?? 9;
  const color = options.color ?? '0.10 0.12 0.16';
  ops.push(
    `q ${color} rg BT /${font} ${size} Tf ${x.toFixed(2)} ${y.toFixed(2)} Td (${sanitizePdfText(text)}) Tj ET Q`
  );
}

export function drawRect(
  ops: string[],
  x: number,
  y: number,
  w: number,
  h: number,
  options: { fill?: string; stroke?: string; lineWidth?: number } = {}
): void {
  const parts: string[] = ['q'];
  if (options.fill) parts.push(`${options.fill} rg`);
  if (options.stroke) parts.push(`${options.stroke} RG`);
  if (options.lineWidth !== undefined) parts.push(`${options.lineWidth} w`);
  parts.push(`${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re`);
  if (options.fill && options.stroke) {
    parts.push('B');
  } else if (options.fill) {
    parts.push('f');
  } else {
    parts.push('S');
  }
  parts.push('Q');
  ops.push(parts.join(' '));
}

export function drawVerticalLine(
  ops: string[],
  x: number,
  y1: number,
  y2: number,
  color = '0.85 0.89 0.94',
  lineWidth = 0.6
): void {
  ops.push(
    `q ${color} RG ${lineWidth} w ${x.toFixed(2)} ${y1.toFixed(2)} m ${x.toFixed(2)} ${y2.toFixed(2)} l S Q`
  );
}

export function formatShortPdfDate(isoOrDate: string): string {
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) return isoOrDate;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export interface DbuPdfHeaderInfoInput {
  left: number;
  pageWidth: number;
  title: string;
  subtitle: string;
  reportId: string;
  statusText: string;
  studentName: string;
  studentIdentifier: string;
  studentDepartment: string;
  academicYear: string;
  batch?: string | null;
  companyName: string;
  companySector?: string | null;
  companyAddress?: string | null;
  periodStartDate: string;
  periodEndDate: string;
  supervisorName: string;
  supervisorIdentifier?: string | null;
  supervisorEmail?: string | null;
  supervisorPhoneNumber?: string | null;
}

export function drawDbuBannerAndInfoHeader(
  ops: string[],
  input: DbuPdfHeaderInfoInput
): void {
  const { left, pageWidth } = input;
  const BLUE = '0.00 0.48 0.72';
  const DARK = '0.05 0.14 0.28';
  const MUTED = '0.36 0.42 0.50';
  const BORDER = '0.85 0.89 0.94';
  const CARD_BG = '0.97 0.98 1.00';

  // Top Header Banner
  drawRect(ops, left, 766, pageWidth, 44, {
    fill: CARD_BG,
    stroke: BORDER,
    lineWidth: 0.8,
  });
  drawRect(ops, left, 807, pageWidth, 3, { fill: BLUE });

  drawText(ops, left + 10, 791, input.title, {
    font: 'F2',
    size: 10.6,
    color: DARK,
  });
  drawText(ops, left + 10, 777, input.subtitle, {
    font: 'F1',
    size: 8,
    color: MUTED,
  });

  const metaX = left + pageWidth - 138;
  drawText(ops, metaX, 792, `Report ID: ${truncateText(input.reportId, 20)}`, {
    font: 'F2',
    size: 7.5,
    color: DARK,
  });
  drawText(ops, metaX, 778, `Status: ${truncateText(input.statusText, 22)}`, {
    font: 'F2',
    size: 7.5,
    color: BLUE,
  });

  // 3-Column Student / Company / Supervisor Info Card
  const infoTop = 760;
  const infoH = 66;
  const infoBottom = infoTop - infoH;
  const colW = pageWidth / 3;
  drawRect(ops, left, infoBottom, pageWidth, infoH, {
    fill: '1.00 1.00 1.00',
    stroke: BORDER,
    lineWidth: 0.7,
  });
  drawVerticalLine(ops, left + colW, infoBottom + 5, infoTop - 5, BORDER, 0.6);
  drawVerticalLine(ops, left + colW * 2, infoBottom + 5, infoTop - 5, BORDER, 0.6);

  const drawInfoField = (
    x: number,
    y: number,
    label: string,
    value: string,
    maxChars: number
  ) => {
    drawText(ops, x, y, label, { font: 'F1', size: 7.2, color: MUTED });
    drawText(ops, x + 50, y, truncateText(value || '-', maxChars), {
      font: 'F2',
      size: 7.2,
      color: DARK,
    });
  };

  // Col 1: Student Information
  const c1x = left + 8;
  drawText(ops, c1x, infoTop - 12, 'STUDENT INFORMATION', {
    font: 'F2',
    size: 7.5,
    color: BLUE,
  });
  drawInfoField(c1x, infoTop - 25, 'Name:', input.studentName, 22);
  drawInfoField(c1x, infoTop - 37, 'Student ID:', input.studentIdentifier, 22);
  drawInfoField(c1x, infoTop - 49, 'Department:', input.studentDepartment, 22);
  drawInfoField(
    c1x,
    infoTop - 61,
    'AY / Batch:',
    `${input.academicYear}${input.batch ? ` (${input.batch})` : ''}`,
    22
  );

  // Col 2: Company / Organization
  const c2x = left + colW + 8;
  drawText(ops, c2x, infoTop - 12, 'COMPANY / ORGANIZATION', {
    font: 'F2',
    size: 7.5,
    color: BLUE,
  });
  drawInfoField(c2x, infoTop - 25, 'Company:', input.companyName, 22);
  drawInfoField(c2x, infoTop - 37, 'Sector:', input.companySector || '-', 22);
  drawInfoField(c2x, infoTop - 49, 'Address:', input.companyAddress || '-', 22);
  drawInfoField(
    c2x,
    infoTop - 61,
    'Period:',
    `${formatShortPdfDate(input.periodStartDate)} - ${formatShortPdfDate(input.periodEndDate)}`,
    22
  );

  // Col 3: Supervisor Information
  const c3x = left + colW * 2 + 8;
  drawText(ops, c3x, infoTop - 12, 'SUPERVISOR INFORMATION', {
    font: 'F2',
    size: 7.5,
    color: BLUE,
  });
  drawInfoField(c3x, infoTop - 25, 'Supervisor:', input.supervisorName, 22);
  drawInfoField(c3x, infoTop - 37, 'Sup. ID:', input.supervisorIdentifier || '-', 22);
  drawInfoField(c3x, infoTop - 49, 'Email:', input.supervisorEmail || '-', 22);
  if (input.supervisorPhoneNumber) {
    drawInfoField(c3x, infoTop - 61, 'Phone:', input.supervisorPhoneNumber, 22);
  }
}

export function buildPdfFromObjects(objects: string[]): Buffer {
  const chunks: string[] = ['%PDF-1.4\n'];
  const offsets: number[] = [0];
  let bytePos = Buffer.byteLength(chunks[0], 'latin1');

  for (let i = 0; i < objects.length; i++) {
    offsets.push(bytePos);
    const entry = `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
    chunks.push(entry);
    bytePos += Buffer.byteLength(entry, 'latin1');
  }

  const xrefStart = bytePos;
  const xrefLines = [`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`];
  for (let i = 1; i <= objects.length; i++) {
    xrefLines.push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }

  const trailer = `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  chunks.push(xrefLines.join(''), trailer);

  return Buffer.from(chunks.join(''), 'latin1');
}

export function buildMultiPagePdf(pageStreams: string[]): Buffer {
  const font1Index = 3 + pageStreams.length * 2;
  const font2Index = font1Index + 1;
  const pageKids: string[] = [];

  for (let i = 0; i < pageStreams.length; i++) {
    pageKids.push(`${3 + i * 2} 0 R`);
  }

  const objects: string[] = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${pageKids.join(' ')}] /Count ${pageStreams.length} >>`,
  ];

  for (let i = 0; i < pageStreams.length; i++) {
    const pageObjNum = 3 + i * 2;
    const contentObjNum = pageObjNum + 1;
    const streamContent = pageStreams[i];
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${contentObjNum} 0 R /Resources << /Font << /F1 ${font1Index} 0 R /F2 ${font2Index} 0 R >> >> >>`
    );
    objects.push(
      `<< /Length ${Buffer.byteLength(streamContent, 'latin1')} >>\nstream\n${streamContent}\nendstream`
    );
  }

  objects.push(
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'
  );

  return buildPdfFromObjects(objects);
}
