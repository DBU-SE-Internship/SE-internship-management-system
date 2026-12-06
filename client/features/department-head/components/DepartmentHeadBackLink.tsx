import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface DepartmentHeadBackLinkProps {
  href: string;
  label: string;
}

export function DepartmentHeadBackLink({
  href,
  label,
}: DepartmentHeadBackLinkProps) {
  return (
    <Link
      href={href}
      className={cn(
        buttonVariants({ variant: 'ghost', size: 'sm' }),
        '-ml-3 w-fit justify-start text-muted-foreground'
      )}
    >
      <span aria-hidden="true">←</span>
      Back to {label}
    </Link>
  );
}
