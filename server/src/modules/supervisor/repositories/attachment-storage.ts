import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { StoredAttachmentRecord } from '../types/supervisor.records';

interface StoredAttachmentMetadata {
  id: string;
  attachmentName: string;
  attachmentMimeType: string;
  attachmentSizeBytes: number;
  uploadedById: string;
  uploadedAt: string;
  storedFileName: string;
}

export interface SaveLocalAttachmentInput {
  attachmentName: string;
  attachmentMimeType: string;
  attachmentSizeBytes: number;
  uploadedById: string;
  content: Buffer;
}

const ATTACHMENT_ID_PATTERN = /^att-[a-zA-Z0-9_-]+$/;

function resolveSupervisorUploadDir(): string {
  const cwdBase = path.basename(process.cwd());
  const serverRoot =
    cwdBase === 'server'
      ? process.cwd()
      : path.resolve(process.cwd(), 'server');
  return path.join(serverRoot, 'uploads', 'supervisor');
}

function sanitizeFileName(rawName: string): string {
  const base = path.basename(rawName.trim()) || 'attachment';
  return base.replace(/[^a-zA-Z0-9._-]/g, '_');
}

export const SUPERVISOR_UPLOAD_DIR = resolveSupervisorUploadDir();

/**
 * Temporary local-disk attachment adapter for Sprint 3.
 * Replace this adapter's implementation with Cloudinary/object storage when integrating cloud uploads.
 */
export const localSupervisorAttachmentStorage = {
  async save(
    input: SaveLocalAttachmentInput
  ): Promise<StoredAttachmentRecord> {
    await fs.mkdir(SUPERVISOR_UPLOAD_DIR, { recursive: true });

    const id = `att-${randomUUID().slice(0, 8)}`;
    const uploadedAt = new Date().toISOString();
    const safeFileName = sanitizeFileName(input.attachmentName);
    const storedFileName = `${id}-${safeFileName}`;

    const filePath = path.join(SUPERVISOR_UPLOAD_DIR, storedFileName);
    const metaPath = path.join(SUPERVISOR_UPLOAD_DIR, `${id}.meta.json`);

    const metadata: StoredAttachmentMetadata = {
      id,
      attachmentName: input.attachmentName,
      attachmentMimeType: input.attachmentMimeType,
      attachmentSizeBytes: input.attachmentSizeBytes,
      uploadedById: input.uploadedById,
      uploadedAt,
      storedFileName,
    };

    await fs.writeFile(filePath, input.content);
    await fs.writeFile(metaPath, JSON.stringify(metadata, null, 2), 'utf8');

    return {
      id,
      attachmentName: input.attachmentName,
      attachmentMimeType: input.attachmentMimeType,
      attachmentSizeBytes: input.attachmentSizeBytes,
      uploadedById: input.uploadedById,
      content: input.content,
      uploadedAt,
    };
  },

  async findById(
    attachmentId: string
  ): Promise<StoredAttachmentRecord | null> {
    const safeId = path.basename(attachmentId.trim());
    if (!ATTACHMENT_ID_PATTERN.test(safeId)) {
      return null;
    }

    const metaPath = path.join(SUPERVISOR_UPLOAD_DIR, `${safeId}.meta.json`);
    try {
      const rawMeta = await fs.readFile(metaPath, 'utf8');
      const metadata = JSON.parse(rawMeta) as StoredAttachmentMetadata;
      const safeStoredName = path.basename(metadata.storedFileName);
      const filePath = path.join(SUPERVISOR_UPLOAD_DIR, safeStoredName);
      const content = await fs.readFile(filePath);

      return {
        id: metadata.id,
        attachmentName: metadata.attachmentName,
        attachmentMimeType: metadata.attachmentMimeType,
        attachmentSizeBytes: metadata.attachmentSizeBytes,
        uploadedById: metadata.uploadedById,
        content,
        uploadedAt: metadata.uploadedAt,
      };
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? (error as { code?: string }).code
          : undefined;
      if (code === 'ENOENT') {
        return null;
      }
      throw error;
    }
  },
};
