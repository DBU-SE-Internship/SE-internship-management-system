import React from 'react';

type AlertVariant = 'success' | 'error' | 'warning' | 'info';

interface AlertProps {
  variant: AlertVariant;
  title?: string;
  children: React.ReactNode;
  className?: string;
}

const variantClasses: Record<AlertVariant, string> = {
  success: 'bg-green-50 border-green-200 text-green-800',
  error: 'bg-red-50 border-red-200 text-destructive',
  warning: 'bg-secondary-light border-secondary text-secondary-foreground',
  info: 'bg-primary-light border-primary text-primary',
};

const iconMap: Record<AlertVariant, string> = {
  success: '✓',
  error: '✕',
  warning: '⚠',
  info: 'ℹ',
};

export function Alert({ variant, title, children, className = '' }: AlertProps) {
  return (
    <div
      role="alert"
      className={[
        'flex gap-3 rounded-lg border p-4 text-sm',
        variantClasses[variant],
        className,
      ].join(' ')}
    >
      <span className="mt-0.5 shrink-0 font-bold">{iconMap[variant]}</span>
      <div className="flex flex-col gap-0.5">
        {title && <p className="font-semibold">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}
