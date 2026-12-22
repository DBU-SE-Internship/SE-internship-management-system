'use client';

import React, { useRef, useState, type ChangeEvent } from 'react';
import { Alert } from '@/components/feedback/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  removeMyCompanyRecommendationAsset,
  uploadMyCompanyRecommendationAsset,
} from '../api/recommendations.api';
import type {
  CompanyRecommendationTemplateDTO,
  RecommendationAssetKind,
} from '../types/recommendations.types';

interface RecommendationAssetsUploadPanelProps {
  template: CompanyRecommendationTemplateDTO;
  onTemplateUpdated: (updated: CompanyRecommendationTemplateDTO) => void;
}

interface AssetConfig {
  kind: RecommendationAssetKind;
  title: string;
  description: string;
  accept: string;
  allowedMimes: string[];
  maxBytes: number;
  maxLabel: string;
}

const ASSET_CONFIGS: AssetConfig[] = [
  {
    kind: 'template',
    title: 'Letterhead Template',
    description: 'Upload your company recommendation background (PNG, JPG, or PDF).',
    accept: 'image/png,image/jpeg,application/pdf',
    allowedMimes: ['image/png', 'image/jpeg', 'application/pdf'],
    maxBytes: 10 * 1024 * 1024,
    maxLabel: '10 MB',
  },
  {
    kind: 'logo',
    title: 'Company Logo',
    description: 'Optional PNG or JPG company logo placed on the letter.',
    accept: 'image/png,image/jpeg',
    allowedMimes: ['image/png', 'image/jpeg'],
    maxBytes: 5 * 1024 * 1024,
    maxLabel: '5 MB',
  },
  {
    kind: 'signature',
    title: 'Authorized Signature',
    description: 'Optional PNG or JPG image of the authorized signer’s signature.',
    accept: 'image/png,image/jpeg',
    allowedMimes: ['image/png', 'image/jpeg'],
    maxBytes: 5 * 1024 * 1024,
    maxLabel: '5 MB',
  },
];

export function RecommendationAssetsUploadPanel({
  template,
  onTemplateUpdated,
}: RecommendationAssetsUploadPanelProps) {
  const [uploadingKind, setUploadingKind] =
    useState<RecommendationAssetKind | null>(null);
  const [removingKind, setRemovingKind] =
    useState<RecommendationAssetKind | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const isBusy = uploadingKind !== null || removingKind !== null;

  const inputRefs = useRef<
    Partial<Record<RecommendationAssetKind, HTMLInputElement | null>>
  >({});

  function getFileMeta(kind: RecommendationAssetKind): {
    uploaded: boolean;
    fileName: string | null;
  } {
    if (kind === 'template') {
      return {
        uploaded: template.hasTemplateFile,
        fileName: template.templateFileName,
      };
    }
    if (kind === 'logo') {
      return {
        uploaded: template.hasLogoFile,
        fileName: template.logoFileName,
      };
    }
    return {
      uploaded: template.hasSignatureFile,
      fileName: template.signatureFileName,
    };
  }

  async function handleFileChange(
    config: AssetConfig,
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setErrorMessage(null);
    setSuccessMessage(null);

    if (!config.allowedMimes.includes(file.type)) {
      setErrorMessage(
        `${config.title}: unsupported file type (${file.type || 'unknown'}). Allowed: ${config.accept}.`
      );
      return;
    }

    if (file.size === 0 || file.size > config.maxBytes) {
      setErrorMessage(
        `${config.title}: file must be between 1 byte and ${config.maxLabel}.`
      );
      return;
    }

    setUploadingKind(config.kind);
    try {
      const updated = await uploadMyCompanyRecommendationAsset(
        config.kind,
        file
      );
      onTemplateUpdated(updated);
      setSuccessMessage(`${config.title} uploaded successfully.`);
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : `Unable to upload ${config.title.toLowerCase()}.`
      );
    } finally {
      setUploadingKind(null);
    }
  }

  async function handleRemoveAsset(config: AssetConfig) {
    setErrorMessage(null);
    setSuccessMessage(null);
    setRemovingKind(config.kind);
    try {
      const updated = await removeMyCompanyRecommendationAsset(config.kind);
      onTemplateUpdated(updated);
      setSuccessMessage(`${config.title} removed successfully.`);
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : `Unable to remove ${config.title.toLowerCase()}.`
      );
    } finally {
      setRemovingKind(null);
    }
  }

  return (
    <Card>
      <CardHeader className="border-b border-border pb-4">
        <CardTitle className="text-base">
          Company Branding & Template Files
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 pt-5">
        {errorMessage ? (
          <Alert variant="error" title="Action failed">
            {errorMessage}
          </Alert>
        ) : null}
        {successMessage ? (
          <Alert variant="success" title="Updated">
            {successMessage}
          </Alert>
        ) : null}

        <div className="space-y-3">
          {ASSET_CONFIGS.map((config) => {
            const meta = getFileMeta(config.kind);
            const isUploading = uploadingKind === config.kind;
            const isRemoving = removingKind === config.kind;

            return (
              <div
                key={config.kind}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/20 p-3"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium text-foreground">
                      {config.title}
                    </p>
                    <Badge variant={meta.uploaded ? 'success' : 'outline'}>
                      {meta.uploaded ? 'Uploaded' : 'Not set'}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {config.description}
                  </p>
                  {meta.fileName ? (
                    <p className="truncate text-xs font-medium text-primary">
                      Current file: {meta.fileName}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={(el) => {
                      inputRefs.current[config.kind] = el;
                    }}
                    type="file"
                    accept={config.accept}
                    className="hidden"
                    onChange={(event) => void handleFileChange(config, event)}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    isLoading={isUploading}
                    disabled={isBusy}
                    onClick={() => inputRefs.current[config.kind]?.click()}
                  >
                    {meta.uploaded ? 'Replace' : 'Upload'}
                  </Button>
                  {meta.uploaded ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      isLoading={isRemoving}
                      disabled={isBusy}
                      onClick={() => void handleRemoveAsset(config)}
                    >
                      Remove
                    </Button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
