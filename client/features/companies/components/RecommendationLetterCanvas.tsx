'use client';

import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import {
  RECOMMENDATION_FIELD_LABELS,
  type RecommendationFieldKey,
  type RecommendationFieldLayout,
} from '../types/recommendations.types';

const API_ORIGIN = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'
).replace(/\/api$/, '');

export function resolveBackendAssetUrl(pathOrUrl: string | null | undefined): string | null {
  if (!pathOrUrl) return null;
  if (
    pathOrUrl.startsWith('http://') ||
    pathOrUrl.startsWith('https://') ||
    pathOrUrl.startsWith('blob:')
  ) {
    return pathOrUrl;
  }
  return `${API_ORIGIN}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
}

export interface RecommendationCanvasValues {
  companyName: string;
  studentName: string;
  studentIdentifier: string | null;
  internshipDetails: string;
  performanceSummary: string;
  recommendationStatement: string;
  issueDateText: string;
  signerName: string | null;
  signerTitle: string | null;
}

interface RecommendationLetterCanvasProps {
  values: RecommendationCanvasValues;
  fieldLayout: RecommendationFieldLayout;
  templateAssetUrl?: string | null;
  templateMimeType?: string | null;
  logoAssetUrl?: string | null;
  signatureAssetUrl?: string | null;
  interactive?: boolean;
  selectedField?: RecommendationFieldKey | null;
  onSelectField?: (key: RecommendationFieldKey) => void;
  onMoveField?: (key: RecommendationFieldKey, nextX: number, nextY: number) => void;
  className?: string;
}

export function RecommendationLetterCanvas({
  values,
  fieldLayout,
  templateAssetUrl,
  templateMimeType,
  logoAssetUrl,
  signatureAssetUrl,
  interactive = false,
  selectedField = null,
  onSelectField,
  onMoveField,
  className,
}: RecommendationLetterCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const dragStateRef = useRef<{
    key: RecommendationFieldKey;
    startClientX: number;
    startClientY: number;
    originX: number;
    originY: number;
  } | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const width = el.clientWidth;
      if (width > 0) {
        setScale(width / 595);
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!interactive || !onMoveField) return;

    function handlePointerMove(event: PointerEvent) {
      const drag = dragStateRef.current;
      const el = containerRef.current;
      if (!drag || !el) return;

      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const deltaXPercent = ((event.clientX - drag.startClientX) / rect.width) * 100;
      const deltaYPercent = ((event.clientY - drag.startClientY) / rect.height) * 100;

      const nextX = Math.max(
        0,
        Math.min(92, Math.round((drag.originX + deltaXPercent) * 10) / 10)
      );
      const nextY = Math.max(
        0,
        Math.min(92, Math.round((drag.originY + deltaYPercent) * 10) / 10)
      );
      onMoveField?.(drag.key, nextX, nextY);
    }

    function handlePointerUp() {
      dragStateRef.current = null;
    }

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [interactive, onMoveField]);

  const resolvedTemplate = resolveBackendAssetUrl(templateAssetUrl);
  const resolvedLogo = resolveBackendAssetUrl(logoAssetUrl);
  const resolvedSignature = resolveBackendAssetUrl(signatureAssetUrl);
  const isPdfTemplate = templateMimeType === 'application/pdf';

  const textMap: Record<
    Exclude<RecommendationFieldKey, 'companyLogo' | 'authorizedSignature'>,
    string
  > = {
    companyName: values.companyName,
    issueDate: `Date: ${values.issueDateText}`,
    studentName: `Student Name: ${values.studentName}`,
    studentId: `Student ID: ${values.studentIdentifier ?? 'N/A'}`,
    internshipDetails: values.internshipDetails,
    performanceSummary: values.performanceSummary,
    recommendationStatement: values.recommendationStatement,
    signerNameTitle:
      [values.signerName, values.signerTitle].filter(Boolean).join(' — ') ||
      (interactive ? 'Authorized Signatory Name — Title' : ''),
  };

  function beginDrag(
    event: React.PointerEvent<HTMLDivElement>,
    key: RecommendationFieldKey
  ) {
    if (!interactive) return;
    event.preventDefault();
    event.stopPropagation();
    onSelectField?.(key);
    dragStateRef.current = {
      key,
      startClientX: event.clientX,
      startClientY: event.clientY,
      originX: fieldLayout[key].x,
      originY: fieldLayout[key].y,
    };
  }

  const allKeys = Object.keys(fieldLayout) as RecommendationFieldKey[];

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative aspect-[210/297] w-full overflow-hidden rounded-lg border border-border bg-white shadow-sm select-none',
        className
      )}
    >
      {/* Background layer */}
      {resolvedTemplate ? (
        isPdfTemplate ? (
          <iframe
            title="Recommendation letter PDF template"
            src={`${resolvedTemplate}#toolbar=0&navpanes=0&scrollbar=0`}
            className="pointer-events-none absolute inset-0 h-full w-full border-0"
          />
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={resolvedTemplate}
            alt="Company recommendation letter template"
            className="pointer-events-none absolute inset-0 h-full w-full object-fill"
          />
        )
      ) : (
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute inset-4 rounded border-2 border-primary/80" />
          <div className="absolute inset-x-4 top-4 h-[12%] rounded-t bg-primary-light/60" />
          <p
            style={{
              position: 'absolute',
              left: '7%',
              top: '13.8%',
              fontSize: `${Math.max(8, 11 * scale)}px`,
            }}
            className="font-semibold tracking-wider text-primary uppercase"
          >
            Official Internship Recommendation Letter
          </p>
        </div>
      )}

      {/* Positioned overlay fields */}
      {allKeys.map((key) => {
        const pos = fieldLayout[key];
        if (!pos.visible) return null;

        const isSelected = interactive && selectedField === key;
        const baseWrapperClass = cn(
          'absolute transition-shadow',
          interactive &&
            'cursor-grab rounded border border-dashed px-1 py-0.5 active:cursor-grabbing',
          interactive &&
            (isSelected
              ? 'border-primary bg-primary-light/40 ring-2 ring-primary/40 z-20'
              : 'border-primary/40 bg-white/60 hover:border-primary z-10')
        );

        if (key === 'companyLogo' || key === 'authorizedSignature') {
          const imgUrl =
            key === 'companyLogo' ? resolvedLogo : resolvedSignature;
          return (
            <div
              key={key}
              onPointerDown={(event) => beginDrag(event, key)}
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                width: `${pos.width}%`,
                height: `${pos.height ?? 8}%`,
              }}
              className={baseWrapperClass}
            >
              {imgUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={imgUrl}
                  alt={RECOMMENDATION_FIELD_LABELS[key]}
                  className="pointer-events-none h-full w-full object-contain object-left-top"
                />
              ) : interactive ? (
                <div className="flex h-full w-full items-center justify-center rounded border border-dashed border-border bg-muted/40 text-[10px] font-medium text-muted-foreground">
                  {RECOMMENDATION_FIELD_LABELS[key]}
                </div>
              ) : null}
            </div>
          );
        }

        const text = textMap[key];
        if (!text && !interactive) return null;

        return (
          <div
            key={key}
            onPointerDown={(event) => beginDrag(event, key)}
            style={{
              left: `${pos.x}%`,
              top: `${pos.y}%`,
              width: `${pos.width}%`,
              fontSize: `${Math.max(7, pos.fontSize * scale)}px`,
              lineHeight: 1.38,
              textAlign: pos.align ?? 'left',
              fontWeight: pos.fontWeight === 'bold' ? 700 : 400,
              color: '#1a2433',
            }}
            className={cn(baseWrapperClass, 'whitespace-pre-wrap break-words')}
          >
            {text}
          </div>
        );
      })}
    </div>
  );
}
