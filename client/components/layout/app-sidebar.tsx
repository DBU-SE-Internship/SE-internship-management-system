'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn, formatEnum } from '@/lib/utils';
import { useSession } from '@/lib/auth-client';
import type { Role } from '@/types/auth.types';
import { ROLE_NAV_ITEMS } from './nav-config';

export function AppSidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();

  const role = (session?.user as { role?: Role } | undefined)?.role;
  const navItems = role ? ROLE_NAV_ITEMS[role] ?? [] : [];

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-card md:flex">
      <div className="flex h-16 items-center gap-2 border-b border-border px-6">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-primary text-sm font-bold text-primary-foreground">
          S
        </span>
        <div className="flex flex-col">
          <span className="text-sm font-bold tracking-tight text-foreground">
            SEIMS
          </span>
          <span className="text-[11px] text-muted-foreground">
            DBU Software Eng.
          </span>
        </div>
      </div>

      <nav className="flex-1 space-y-1 p-4" aria-label="Sidebar Navigation">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center rounded-md px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary-light text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      {role && (
        <div className="border-t border-border p-4">
          <div className="rounded-md bg-secondary-light px-3 py-2">
            <p className="text-[11px] font-medium uppercase tracking-wider text-secondary-foreground/80">
              Active Role
            </p>
            <p className="text-xs font-semibold text-secondary-foreground">
              {formatEnum(role)}
            </p>
          </div>
        </div>
      )}
    </aside>
  );
}
