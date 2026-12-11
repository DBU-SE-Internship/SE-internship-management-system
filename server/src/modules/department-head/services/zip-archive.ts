import { AppError } from '../../../shared/utils/AppError';

export interface ZipArchiveEntry {
  fileName: string;
  content: Buffer;
}

const UINT16_MAX = 0xffff;
const UINT32_MAX = 0xffffffff;
const UTF8_FLAG = 0x0800;
const CRC32_TABLE = new Uint32Array(256);

for (let index = 0; index < CRC32_TABLE.length; index += 1) {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }
  CRC32_TABLE[index] = value >>> 0;
}

function crc32(content: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of content) {
    crc = CRC32_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function getDosTimestamp(date: Date): { date: number; time: number } {
  const year = Math.max(1980, Math.min(2107, date.getFullYear()));
  return {
    date:
      ((year - 1980) << 9) |
      ((date.getMonth() + 1) << 5) |
      date.getDate(),
    time:
      (date.getHours() << 11) |
      (date.getMinutes() << 5) |
      Math.floor(date.getSeconds() / 2),
  };
}

export function createZipArchive(entries: ZipArchiveEntry[]): Buffer {
  if (entries.length > UINT16_MAX) {
    throw new AppError(
      'The ZIP archive contains too many files.',
      413,
      'FILE_TOO_LARGE'
    );
  }

  const localRecords: Buffer[] = [];
  const centralRecords: Buffer[] = [];
  const timestamp = getDosTimestamp(new Date());
  let localRecordsSize = 0;
  let centralRecordsSize = 0;

  for (const entry of entries) {
    const fileName = Buffer.from(entry.fileName, 'utf8');
    const contentSize = entry.content.byteLength;
    if (
      fileName.byteLength > UINT16_MAX ||
      contentSize > UINT32_MAX ||
      localRecordsSize > UINT32_MAX
    ) {
      throw new AppError(
        'The ZIP archive exceeds supported file limits.',
        413,
        'FILE_TOO_LARGE'
      );
    }

    const checksum = crc32(entry.content);
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(UTF8_FLAG, 6);
    localHeader.writeUInt16LE(0, 8);
    localHeader.writeUInt16LE(timestamp.time, 10);
    localHeader.writeUInt16LE(timestamp.date, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(contentSize, 18);
    localHeader.writeUInt32LE(contentSize, 22);
    localHeader.writeUInt16LE(fileName.byteLength, 26);
    localHeader.writeUInt16LE(0, 28);
    localRecords.push(localHeader, fileName, entry.content);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(UTF8_FLAG, 8);
    centralHeader.writeUInt16LE(0, 10);
    centralHeader.writeUInt16LE(timestamp.time, 12);
    centralHeader.writeUInt16LE(timestamp.date, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(contentSize, 20);
    centralHeader.writeUInt32LE(contentSize, 24);
    centralHeader.writeUInt16LE(fileName.byteLength, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(localRecordsSize, 42);
    centralRecords.push(centralHeader, fileName);

    localRecordsSize += 30 + fileName.byteLength + contentSize;
    centralRecordsSize += 46 + fileName.byteLength;
    if (
      localRecordsSize > UINT32_MAX ||
      centralRecordsSize > UINT32_MAX
    ) {
      throw new AppError(
        'The ZIP archive exceeds supported file limits.',
        413,
        'FILE_TOO_LARGE'
      );
    }
  }

  const endRecord = Buffer.alloc(22);
  endRecord.writeUInt32LE(0x06054b50, 0);
  endRecord.writeUInt16LE(0, 4);
  endRecord.writeUInt16LE(0, 6);
  endRecord.writeUInt16LE(entries.length, 8);
  endRecord.writeUInt16LE(entries.length, 10);
  endRecord.writeUInt32LE(centralRecordsSize, 12);
  endRecord.writeUInt32LE(localRecordsSize, 16);
  endRecord.writeUInt16LE(0, 20);

  return Buffer.concat([...localRecords, ...centralRecords, endRecord]);
}
