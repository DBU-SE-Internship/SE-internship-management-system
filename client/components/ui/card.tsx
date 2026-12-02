import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
}

export function Card({ children, className = '', ...props }: CardProps) {
  return (
    <div
      className={[
        'rounded-xl border border-border bg-card text-card-foreground shadow-sm',
        className,
      ].join(' ')}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }: CardProps) {
  return <div className={['flex flex-col gap-1.5 p-6', className].join(' ')}>{children}</div>;
}

export function CardTitle({ children, className = '' }: CardProps) {
  return (
    <h2 className={['text-lg font-semibold leading-tight text-foreground', className].join(' ')}>
      {children}
    </h2>
  );
}

export function CardDescription({ children, className = '' }: CardProps) {
  return (
    <p className={['text-sm text-muted-foreground', className].join(' ')}>{children}</p>
  );
}

export function CardContent({ children, className = '' }: CardProps) {
  return <div className={['p-6 pt-0', className].join(' ')}>{children}</div>;
}

export function CardFooter({ children, className = '' }: CardProps) {
  return (
    <div className={['flex items-center p-6 pt-0', className].join(' ')}>{children}</div>
  );
}
