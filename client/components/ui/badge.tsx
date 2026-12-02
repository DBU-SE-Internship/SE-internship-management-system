import React from 'react';

type BadgeVariant = 'default' | 'success' | 'warning' | 'destructive' | 'outline';

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: 'bg-primary-light text-primary',
  success: 'bg-green-50 text-green-700 border border-green-200',
  warning: 'bg-secondary-light text-secondary-foreground border border-secondary',
  destructive: 'bg-red-50 text-destructive border border-red-200',
  outline: 'border border-border text-foreground bg-transparent',
};

export function Badge({ variant = 'default', children, className = '' }: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        variantClasses[variant],
        className,
      ].join(' ')}
    >
      {children}
    </span>
  );
}
