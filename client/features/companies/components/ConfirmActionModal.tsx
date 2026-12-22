'use client';

import React, { useEffect, useId, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type ConfirmTone = 'primary' | 'destructive';
type ConfirmIcon = 'key' | 'power' | 'trash';

interface ConfirmActionModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  question: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: ConfirmTone;
  icon?: ConfirmIcon;
  isLoading?: boolean;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
}

const TONE_STYLES: Record<
  ConfirmTone,
  {
    cardBorder: string;
    headerBg: string;
    headerSubtext: string;
    iconBg: string;
    box: string;
    questionText: string;
    confirmVariant: 'primary' | 'destructive';
  }
> = {
  primary: {
    cardBorder: 'border-primary/40',
    headerBg: 'bg-primary text-primary-foreground',
    headerSubtext: 'text-primary-foreground/85',
    iconBg: 'bg-primary-foreground/15',
    box: 'border-primary/25 bg-primary-light/50',
    questionText: 'text-primary',
    confirmVariant: 'primary',
  },
  destructive: {
    cardBorder: 'border-destructive/40',
    headerBg: 'bg-destructive text-destructive-foreground',
    headerSubtext: 'text-destructive-foreground/85',
    iconBg: 'bg-destructive-foreground/15',
    box: 'border-destructive/25 bg-destructive/10',
    questionText: 'text-destructive',
    confirmVariant: 'destructive',
  },
};

function ModalIcon({ icon }: { icon: ConfirmIcon }) {
  const paths: Record<ConfirmIcon, ReactNode> = {
    key: (
      <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" />
    ),
    power: (
      <>
        <path d="M18.36 6.64a9 9 0 1 1-12.73 0" />
        <line x1="12" y1="2" x2="12" y2="12" />
      </>
    ),
    trash: (
      <>
        <polyline points="3 6 5 6 21 6" />
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      {paths[icon]}
    </svg>
  );
}

export function ConfirmActionModal({
  open,
  title,
  subtitle,
  question,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  tone = 'primary',
  icon = 'power',
  isLoading = false,
  onCancel,
  onConfirm,
}: ConfirmActionModalProps) {
  const titleId = useId();
  const styles = TONE_STYLES[tone];

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !isLoading) {
        onCancel();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, isLoading, onCancel]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/50 p-4 backdrop-blur-sm"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isLoading) {
          onCancel();
        }
      }}
    >
      <div
        className={cn(
          'w-full max-w-md overflow-hidden rounded-xl border bg-card shadow-xl',
          styles.cardBorder
        )}
      >
        <div className={cn('flex items-center gap-3 px-5 py-4', styles.headerBg)}>
          <span
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
              styles.iconBg
            )}
          >
            <ModalIcon icon={icon} />
          </span>
          <div className="min-w-0">
            <h2 id={titleId} className="text-base font-semibold">
              {title}
            </h2>
            {subtitle && (
              <p className={cn('truncate text-xs', styles.headerSubtext)}>
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-4 p-5">
          <div
            className={cn(
              'rounded-lg border p-3.5 text-sm text-foreground',
              styles.box
            )}
          >
            <p className={cn('font-medium', styles.questionText)}>{question}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {description}
            </p>
          </div>

          <div className="flex flex-wrap justify-end gap-2.5 pt-1">
            <Button
              type="button"
              variant="outline"
              disabled={isLoading}
              onClick={onCancel}
            >
              {cancelLabel}
            </Button>
            <Button
              type="button"
              variant={styles.confirmVariant}
              isLoading={isLoading}
              onClick={() => void onConfirm()}
            >
              {confirmLabel}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
