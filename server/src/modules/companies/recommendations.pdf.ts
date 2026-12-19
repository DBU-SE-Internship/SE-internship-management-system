import zlib from 'node:zlib';
import type {
  RecommendationFieldKey,
  RecommendationFieldLayout,
  RecommendationFieldPosition,
} from './recommendations.types';

const PAGE_WIDTH = 595;
const PAGE_HEIGHT = 842;

interface EmbeddedImage {
  width: number;
  height: number;
  filter: 'DCTDecode' | 'FlateDecode';
  colorSpace: 'DeviceRGB' | 'DeviceGray';
  bitsPerComponent: number;
  data: Buffer;
  alphaData?: Buffer;
}

export interface RenderRecommendationPdfInput {
  companyName: string;
  studentName: string;
  studentIdentifier: string | null;
  internshipDetails: string;
  performanceSummary: string;
  recommendationStatement: string;
  issueDateText: string;
  signerName: string | null;
  signerTitle: string | null;
  fieldLayout: RecommendationFieldLayout;
  templateBuffer?: Buffer | null;
  templateMimeType?: string | null;
  logoBuffer?: Buffer | null;
  logoMimeType?: string | null;
  signatureBuffer?: Buffer | null;
  signatureMimeType?: string | null;
}

function escapePdfString(value: string): string {
  return value
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function parseJpeg(buffer: Buffer): EmbeddedImage | null {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
    return null;
  }

  let offset = 2;
  while (offset + 4 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buffer[offset + 1];
    if (marker === 0xd8 || marker === 0xd9 || marker === 0x00) {
      offset += 2;
      continue;
    }
    if (offset + 3 >= buffer.length) break;
    const segmentLength = buffer.readUInt16BE(offset + 2);
    if (
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf)
    ) {
      if (offset + 9 <= buffer.length) {
        const height = buffer.readUInt16BE(offset + 5);
        const width = buffer.readUInt16BE(offset + 7);
        const components = buffer[offset + 9];
        return {
          width,
          height,
          filter: 'DCTDecode',
          colorSpace: components === 1 ? 'DeviceGray' : 'DeviceRGB',
          bitsPerComponent: 8,
          data: buffer,
        };
      }
    }
    if (segmentLength < 2) break;
    offset += 2 + segmentLength;
  }
  return null;
}

function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function parsePng(buffer: Buffer): EmbeddedImage | null {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (buffer.length < 33 || !buffer.subarray(0, 8).equals(sig)) {
    return null;
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 8;
  let colorType = 2;
  let interlace = 0;
  const idatChunks: Buffer[] = [];
  let palette: Buffer | null = null;

  while (offset + 8 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.subarray(offset + 4, offset + 8).toString('ascii');
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd > buffer.length) break;

    const chunkData = buffer.subarray(dataStart, dataEnd);
    if (type === 'IHDR' && chunkData.length >= 13) {
      width = chunkData.readUInt32BE(0);
      height = chunkData.readUInt32BE(4);
      bitDepth = chunkData[8];
      colorType = chunkData[9];
      interlace = chunkData[12];
    } else if (type === 'PLTE') {
      palette = chunkData;
    } else if (type === 'IDAT') {
      idatChunks.push(chunkData);
    } else if (type === 'IEND') {
      break;
    }

    offset = dataEnd + 4;
  }

  if (
    width <= 0 ||
    height <= 0 ||
    bitDepth !== 8 ||
    interlace !== 0 ||
    idatChunks.length === 0
  ) {
    return null;
  }

  const bppMap: Record<number, number> = {
    0: 1, // Grayscale
    2: 3, // RGB
    3: 1, // Indexed
    4: 2, // Grayscale + Alpha
    6: 4, // RGBA
  };
  const bpp = bppMap[colorType];
  if (!bpp) return null;

  try {
    const raw = zlib.inflateSync(Buffer.concat(idatChunks));
    const stride = width * bpp;
    const scanlineLen = stride + 1;
    if (raw.length < height * scanlineLen) return null;

    const unfiltered = Buffer.alloc(height * stride);
    for (let row = 0; row < height; row += 1) {
      const filterType = raw[row * scanlineLen];
      const srcOffset = row * scanlineLen + 1;
      const dstOffset = row * stride;

      for (let col = 0; col < stride; col += 1) {
        const x = raw[srcOffset + col];
        const a = col >= bpp ? unfiltered[dstOffset + col - bpp] : 0;
        const b = row > 0 ? unfiltered[dstOffset - stride + col] : 0;
        const c =
          row > 0 && col >= bpp
            ? unfiltered[dstOffset - stride + col - bpp]
            : 0;

        let val = x;
        if (filterType === 1) val = (x + a) & 0xff;
        else if (filterType === 2) val = (x + b) & 0xff;
        else if (filterType === 3) val = (x + Math.floor((a + b) / 2)) & 0xff;
        else if (filterType === 4) val = (x + paethPredictor(a, b, c)) & 0xff;

        unfiltered[dstOffset + col] = val;
      }
    }

    const rgb = Buffer.alloc(width * height * 3);
    const hasAlpha = colorType === 4 || colorType === 6;
    const alpha = hasAlpha ? Buffer.alloc(width * height) : undefined;

    for (let i = 0; i < width * height; i += 1) {
      if (colorType === 2) {
        rgb[i * 3] = unfiltered[i * 3];
        rgb[i * 3 + 1] = unfiltered[i * 3 + 1];
        rgb[i * 3 + 2] = unfiltered[i * 3 + 2];
      } else if (colorType === 6 && alpha) {
        rgb[i * 3] = unfiltered[i * 4];
        rgb[i * 3 + 1] = unfiltered[i * 4 + 1];
        rgb[i * 3 + 2] = unfiltered[i * 4 + 2];
        alpha[i] = unfiltered[i * 4 + 3];
      } else if (colorType === 0) {
        const g = unfiltered[i];
        rgb[i * 3] = g;
        rgb[i * 3 + 1] = g;
        rgb[i * 3 + 2] = g;
      } else if (colorType === 4 && alpha) {
        const g = unfiltered[i * 2];
        rgb[i * 3] = g;
        rgb[i * 3 + 1] = g;
        rgb[i * 3 + 2] = g;
        alpha[i] = unfiltered[i * 2 + 1];
      } else if (colorType === 3 && palette) {
        const idx = unfiltered[i] * 3;
        rgb[i * 3] = palette[idx] ?? 255;
        rgb[i * 3 + 1] = palette[idx + 1] ?? 255;
        rgb[i * 3 + 2] = palette[idx + 2] ?? 255;
      }
    }

    return {
      width,
      height,
      filter: 'FlateDecode',
      colorSpace: 'DeviceRGB',
      bitsPerComponent: 8,
      data: zlib.deflateSync(rgb),
      ...(alpha ? { alphaData: zlib.deflateSync(alpha) } : {}),
    };
  } catch {
    return null;
  }
}

function parseImageForPdf(
  buffer: Buffer | null | undefined,
  mimeType: string | null | undefined
): EmbeddedImage | null {
  if (!buffer || buffer.length === 0) return null;
  if (mimeType === 'image/jpeg' || mimeType === 'image/jpg') {
    return parseJpeg(buffer);
  }
  if (mimeType === 'image/png') {
    return parsePng(buffer);
  }
  return parseJpeg(buffer) ?? parsePng(buffer);
}

function wrapText(text: string, maxWidthPt: number, fontSize: number): string[] {
  const approxCharsPerLine = Math.max(
    18,
    Math.floor(maxWidthPt / (fontSize * 0.52))
  );
  const paragraphs = text.replace(/\r\n/g, '\n').split('\n');
  const lines: string[] = [];

  for (const paragraph of paragraphs) {
    const trimmed = paragraph.trim();
    if (!trimmed) {
      lines.push('');
      continue;
    }

    const words = trimmed.split(/\s+/);
    let current = '';
    for (const word of words) {
      if (!current) {
        current = word;
      } else if (`${current} ${word}`.length <= approxCharsPerLine) {
        current = `${current} ${word}`;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }

  return lines;
}

function boxCoordinates(pos: RecommendationFieldPosition) {
  const xPt = (pos.x / 100) * PAGE_WIDTH;
  const widthPt = (pos.width / 100) * PAGE_WIDTH;
  const heightPt = pos.height ? (pos.height / 100) * PAGE_HEIGHT : undefined;
  const topYFromTopPt = (pos.y / 100) * PAGE_HEIGHT;
  const topYPdf = PAGE_HEIGHT - topYFromTopPt;
  return { xPt, widthPt, heightPt, topYPdf };
}

export function buildRecommendationLetterPdf(
  input: RenderRecommendationPdfInput
): Buffer {
  const objects: Array<{ id: number; body: Buffer }> = [];
  let nextObjId = 1;

  const catalogId = nextObjId++;
  const pagesId = nextObjId++;
  const pageId = nextObjId++;
  const regularFontId = nextObjId++;
  const boldFontId = nextObjId++;
  const contentStreamId = nextObjId++;

  const xObjectEntries: Array<{ name: string; objId: number }> = [];

  const registerImage = (
    name: string,
    img: EmbeddedImage | null
  ): { name: string; width: number; height: number } | null => {
    if (!img) return null;
    let smaskId: number | null = null;
    if (img.alphaData) {
      smaskId = nextObjId++;
      const smaskHeader = `<< /Type /XObject /Subtype /Image /Width ${img.width} /Height ${img.height} /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode /Length ${img.alphaData.length} >>\nstream\n`;
      objects.push({
        id: smaskId,
        body: Buffer.concat([
          Buffer.from(smaskHeader, 'utf8'),
          img.alphaData,
          Buffer.from('\nendstream', 'utf8'),
        ]),
      });
    }

    const imgId = nextObjId++;
    const smaskRef = smaskId ? ` /SMask ${smaskId} 0 R` : '';
    const imgHeader = `<< /Type /XObject /Subtype /Image /Width ${img.width} /Height ${img.height} /ColorSpace /${img.colorSpace} /BitsPerComponent ${img.bitsPerComponent} /Filter /${img.filter}${smaskRef} /Length ${img.data.length} >>\nstream\n`;
    objects.push({
      id: imgId,
      body: Buffer.concat([
        Buffer.from(imgHeader, 'utf8'),
        img.data,
        Buffer.from('\nendstream', 'utf8'),
      ]),
    });

    xObjectEntries.push({ name, objId: imgId });
    return { name, width: img.width, height: img.height };
  };

  const templateImg =
    input.templateMimeType && input.templateMimeType.startsWith('image/')
      ? registerImage(
          'ImTpl',
          parseImageForPdf(input.templateBuffer, input.templateMimeType)
        )
      : null;

  const logoImg = registerImage(
    'ImLogo',
    parseImageForPdf(input.logoBuffer, input.logoMimeType)
  );
  const sigImg = registerImage(
    'ImSig',
    parseImageForPdf(input.signatureBuffer, input.signatureMimeType)
  );

  const ops: string[] = [];

  if (templateImg) {
    ops.push(`q ${PAGE_WIDTH} 0 0 ${PAGE_HEIGHT} 0 0 cm /${templateImg.name} Do Q`);
  } else {
    ops.push('q 1 1 1 rg 0 0 595 842 re f Q');
    ops.push('q 0.00 0.48 0.72 RG 2 w 24 24 547 794 re S Q');
    ops.push('q 0.90 0.95 0.98 rg 24 736 547 82 re f Q');
    ops.push(
      'BT /F2 11 Tf 0.00 0.48 0.72 rg 42 716 Td (OFFICIAL INTERNSHIP RECOMMENDATION LETTER) Tj ET'
    );
  }

  const drawFittedImage = (
    img: { name: string; width: number; height: number } | null,
    pos: RecommendationFieldPosition
  ) => {
    if (!img || !pos.visible) return;
    const { xPt, widthPt, heightPt, topYPdf } = boxCoordinates(pos);
    const boxH = heightPt ?? (widthPt * img.height) / Math.max(1, img.width);
    const scale = Math.min(widthPt / img.width, boxH / img.height);
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    const drawY = topYPdf - drawH;
    ops.push(
      `q ${drawW.toFixed(2)} 0 0 ${drawH.toFixed(2)} ${xPt.toFixed(2)} ${drawY.toFixed(2)} cm /${img.name} Do Q`
    );
  };

  drawFittedImage(logoImg, input.fieldLayout.companyLogo);
  drawFittedImage(sigImg, input.fieldLayout.authorizedSignature);

  const textValues: Record<
    Exclude<RecommendationFieldKey, 'companyLogo' | 'authorizedSignature'>,
    string
  > = {
    companyName: input.companyName,
    issueDate: `Date: ${input.issueDateText}`,
    studentName: `Student Name: ${input.studentName}`,
    studentId: `Student ID: ${input.studentIdentifier ?? 'N/A'}`,
    internshipDetails: input.internshipDetails,
    performanceSummary: input.performanceSummary,
    recommendationStatement: input.recommendationStatement,
    signerNameTitle: [input.signerName, input.signerTitle]
      .filter(Boolean)
      .join(' — '),
  };

  const textKeys = Object.keys(textValues) as Array<keyof typeof textValues>;
  for (const key of textKeys) {
    const pos = input.fieldLayout[key];
    const text = textValues[key];
    if (!pos.visible || !text.trim()) continue;

    const { xPt, widthPt, topYPdf } = boxCoordinates(pos);
    const fontKey = pos.fontWeight === 'bold' ? '/F2' : '/F1';
    const fontSize = pos.fontSize;
    const lineHeight = fontSize * 1.38;
    const lines = wrapText(text, widthPt, fontSize);

    ops.push('BT');
    ops.push(`${fontKey} ${fontSize} Tf`);
    ops.push('0.10 0.14 0.20 rg');
    let cursorY = topYPdf - fontSize;
    for (const line of lines) {
      if (cursorY < 32) break;
      ops.push(
        `1 0 0 1 ${xPt.toFixed(2)} ${cursorY.toFixed(2)} Tm (${escapePdfString(line)}) Tj`
      );
      cursorY -= lineHeight;
    }
    ops.push('ET');
  }

  const streamContent = Buffer.from(ops.join('\n'), 'utf8');
  objects.push({
    id: contentStreamId,
    body: Buffer.concat([
      Buffer.from(`<< /Length ${streamContent.length} >>\nstream\n`, 'utf8'),
      streamContent,
      Buffer.from('\nendstream', 'utf8'),
    ]),
  });

  const xObjectDict =
    xObjectEntries.length > 0
      ? `/XObject << ${xObjectEntries.map((e) => `/${e.name} ${e.objId} 0 R`).join(' ')} >>`
      : '';

  objects.push({
    id: catalogId,
    body: Buffer.from(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`, 'utf8'),
  });
  objects.push({
    id: pagesId,
    body: Buffer.from(`<< /Type /Pages /Kids [${pageId} 0 R] /Count 1 >>`, 'utf8'),
  });
  objects.push({
    id: pageId,
    body: Buffer.from(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 ${regularFontId} 0 R /F2 ${boldFontId} 0 R >> ${xObjectDict} >> /Contents ${contentStreamId} 0 R >>`,
      'utf8'
    ),
  });
  objects.push({
    id: regularFontId,
    body: Buffer.from(
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
      'utf8'
    ),
  });
  objects.push({
    id: boldFontId,
    body: Buffer.from(
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
      'utf8'
    ),
  });

  objects.sort((a, b) => a.id - b.id);

  const chunks: Buffer[] = [Buffer.from('%PDF-1.4\n', 'utf8')];
  const offsets: number[] = [0];
  let totalLength = chunks[0].length;

  for (const obj of objects) {
    offsets.push(totalLength);
    const prefix = Buffer.from(`${obj.id} 0 obj\n`, 'utf8');
    const suffix = Buffer.from('\nendobj\n', 'utf8');
    chunks.push(prefix, obj.body, suffix);
    totalLength += prefix.length + obj.body.length + suffix.length;
  }

  const xrefOffset = totalLength;
  const xrefLines = [
    `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`,
    ...offsets
      .slice(1)
      .map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`),
    `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`,
  ];
  chunks.push(Buffer.from(xrefLines.join(''), 'utf8'));

  return Buffer.concat(chunks);
}
