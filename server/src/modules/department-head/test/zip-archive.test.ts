import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createZipArchive } from '../services/zip-archive';

describe('Department Head report ZIP archive', () => {
  it('creates a ZIP containing each supplied file and its original contents', () => {
    const archive = createZipArchive([
      { fileName: 'student-one-report.pdf', content: Buffer.from('report one') },
      { fileName: 'student-two-report.pdf', content: Buffer.from('report two') },
    ]);

    assert.equal(archive.readUInt32LE(0), 0x04034b50);
    const firstNameLength = archive.readUInt16LE(26);
    const firstContentStart = 30 + firstNameLength;
    assert.equal(
      archive.subarray(firstContentStart, firstContentStart + 10).toString(),
      'report one'
    );

    const secondHeaderStart = firstContentStart + 10;
    assert.equal(archive.readUInt32LE(secondHeaderStart), 0x04034b50);
    const secondNameLength = archive.readUInt16LE(secondHeaderStart + 26);
    const secondContentStart = secondHeaderStart + 30 + secondNameLength;
    assert.equal(
      archive.subarray(secondContentStart, secondContentStart + 10).toString(),
      'report two'
    );

    const endRecordOffset = archive.length - 22;
    assert.equal(archive.readUInt32LE(endRecordOffset), 0x06054b50);
    assert.equal(archive.readUInt16LE(endRecordOffset + 10), 2);
  });
});
