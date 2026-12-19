'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import {
  RECOMMENDATION_FIELD_LABELS,
  type RecommendationFieldKey,
  type RecommendationFieldLayout,
  type RecommendationFieldPosition,
} from '../types/recommendations.types';

export const DEFAULT_RECOMMENDATION_FIELD_LAYOUT: RecommendationFieldLayout = {
  companyLogo: {
    visible: true,
    x: 8,
    y: 6,
    width: 18,
    height: 9,
    fontSize: 12,
  },
  companyName: {
    visible: true,
    x: 28,
    y: 7,
    width: 64,
    fontSize: 18,
    fontWeight: 'bold',
    align: 'left',
  },
  issueDate: {
    visible: true,
    x: 28,
    y: 12,
    width: 64,
    fontSize: 11,
    fontWeight: 'normal',
    align: 'left',
  },
  studentName: {
    visible: true,
    x: 8,
    y: 22,
    width: 84,
    fontSize: 15,
    fontWeight: 'bold',
    align: 'left',
  },
  studentId: {
    visible: true,
    x: 8,
    y: 26,
    width: 84,
    fontSize: 11,
    fontWeight: 'normal',
    align: 'left',
  },
  internshipDetails: {
    visible: true,
    x: 8,
    y: 32,
    width: 84,
    fontSize: 11,
    fontWeight: 'normal',
    align: 'left',
  },
  performanceSummary: {
    visible: true,
    x: 8,
    y: 44,
    width: 84,
    fontSize: 11,
    fontWeight: 'normal',
    align: 'left',
  },
  recommendationStatement: {
    visible: true,
    x: 8,
    y: 57,
    width: 84,
    fontSize: 11,
    fontWeight: 'normal',
    align: 'left',
  },
  authorizedSignature: {
    visible: true,
    x: 8,
    y: 77,
    width: 24,
    height: 8,
    fontSize: 11,
  },
  signerNameTitle: {
    visible: true,
    x: 8,
    y: 86,
    width: 50,
    fontSize: 11,
    fontWeight: 'bold',
    align: 'left',
  },
};

const FIELD_KEYS = Object.keys(
  RECOMMENDATION_FIELD_LABELS
) as RecommendationFieldKey[];

const FONT_WEIGHT_OPTIONS = [
  { value: 'normal', label: 'Normal' },
  { value: 'bold', label: 'Bold' },
];

const ALIGN_OPTIONS = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
  { value: 'right', label: 'Right' },
];

interface RecommendationFieldLayoutControlsProps {
  fieldLayout: RecommendationFieldLayout;
  selectedField: RecommendationFieldKey;
  onSelectField: (key: RecommendationFieldKey) => void;
  onChangeLayout: (nextLayout: RecommendationFieldLayout) => void;
  onSaveLayout?: () => void;
  isSaving?: boolean;
}

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value * 10) / 10));
}

export function RecommendationFieldLayoutControls({
  fieldLayout,
  selectedField,
  onSelectField,
  onChangeLayout,
  onSaveLayout,
  isSaving = false,
}: RecommendationFieldLayoutControlsProps) {
  const currentPos = fieldLayout[selectedField];
  const isImageField =
    selectedField === 'companyLogo' || selectedField === 'authorizedSignature';

  function updateSelectedField(patch: Partial<RecommendationFieldPosition>) {
    onChangeLayout({
      ...fieldLayout,
      [selectedField]: {
        ...currentPos,
        ...patch,
      },
    });
  }

  return (
    <Card>
      <CardHeader className="border-b border-border pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">
              Dynamic Field Positioning
            </CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              Select a field or drag it directly on the letter preview to set its exact coordinates.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() =>
              onChangeLayout({ ...DEFAULT_RECOMMENDATION_FIELD_LAYOUT })
            }
          >
            Reset defaults
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-5">
        <div className="flex flex-wrap gap-1.5">
          {FIELD_KEYS.map((key) => {
            const active = key === selectedField;
            const visible = fieldLayout[key]?.visible ?? true;

            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelectField(key)}
                className={cn(
                  'rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                  active
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-background text-foreground hover:bg-muted',
                  !visible && !active ? 'opacity-50 line-through' : ''
                )}
              >
                {RECOMMENDATION_FIELD_LABELS[key]}
              </button>
            );
          })}
        </div>

        <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-foreground">
              {RECOMMENDATION_FIELD_LABELS[selectedField]}
            </p>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
              <input
                type="checkbox"
                checked={currentPos.visible}
                onChange={(event) =>
                  updateSelectedField({ visible: event.target.checked })
                }
                className="h-4 w-4 rounded border-border accent-primary"
              />
              Show on letter
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label="X Position (%)"
              type="number"
              min={0}
              max={95}
              step={0.5}
              value={currentPos.x}
              onChange={(event) =>
                updateSelectedField({
                  x: clampNumber(Number(event.target.value), 0, 95),
                })
              }
            />
            <Input
              label="Y Position (%)"
              type="number"
              min={0}
              max={95}
              step={0.5}
              value={currentPos.y}
              onChange={(event) =>
                updateSelectedField({
                  y: clampNumber(Number(event.target.value), 0, 95),
                })
              }
            />
            <Input
              label="Width (%)"
              type="number"
              min={5}
              max={100}
              step={1}
              value={currentPos.width}
              onChange={(event) =>
                updateSelectedField({
                  width: clampNumber(Number(event.target.value), 5, 100),
                })
              }
            />

            {isImageField ? (
              <Input
                label="Height (%)"
                type="number"
                min={2}
                max={100}
                step={0.5}
                value={currentPos.height ?? 8}
                onChange={(event) =>
                  updateSelectedField({
                    height: clampNumber(Number(event.target.value), 2, 100),
                  })
                }
              />
            ) : (
              <>
                <Input
                  label="Font size (pt)"
                  type="number"
                  min={8}
                  max={32}
                  step={1}
                  value={currentPos.fontSize}
                  onChange={(event) =>
                    updateSelectedField({
                      fontSize: clampNumber(Number(event.target.value), 8, 32),
                    })
                  }
                />
                <Select
                  label="Font weight"
                  options={FONT_WEIGHT_OPTIONS}
                  value={currentPos.fontWeight ?? 'normal'}
                  onChange={(event) =>
                    updateSelectedField({
                      fontWeight:
                        event.target.value === 'bold' ? 'bold' : 'normal',
                    })
                  }
                />
                <Select
                  label="Alignment"
                  options={ALIGN_OPTIONS}
                  value={currentPos.align ?? 'left'}
                  onChange={(event) =>
                    updateSelectedField({
                      align: event.target.value as 'left' | 'center' | 'right',
                    })
                  }
                />
              </>
            )}
          </div>
        </div>

        {onSaveLayout ? (
          <div className="flex justify-end">
            <Button
              type="button"
              variant="primary"
              isLoading={isSaving}
              onClick={onSaveLayout}
            >
              Save Field Positions
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
