import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface BackLinkProps {
  href: string;
  label: string;
  className?: string;
}

/**
 * Standardized back-navigation link matching the Department Head page headers.
 */
export function BackLink({ href, label, className }: BackLinkProps) {
  return (
    <Link
      href={href}
      className={cn(
        buttonVariants({ variant: 'ghost', size: 'sm' }),
        '-ml-3 w-fit justify-start text-muted-foreground',
        className
      )}
    >
      <span aria-hidden="true">←</span>
      Back to {label}
    </Link>
  );
}
