'use client';

import { useRouter } from 'next/navigation';
import { signOut, useSession } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatEnum } from '@/lib/utils';
import type { PortalType, Role } from '@/types/auth.types';

export function AppNavbar() {
  const router = useRouter();
  const { data: session } = useSession();

  const user = session?.user as
    | { name?: string; email?: string; role?: Role; portalType?: PortalType }
    | undefined;

  const handleSignOut = async () => {
    await signOut();
    const target = user?.portalType === 'OUTSIDER' ? '/partner/login' : '/insider/login';
    router.push(target);
  };

  return (
    <header className="flex h-16 items-center justify-between border-b border-border bg-card px-6">
      <div className="flex items-center gap-3">
        <Badge variant={user?.portalType === 'OUTSIDER' ? 'secondary' : 'primary'}>
          {user?.portalType === 'OUTSIDER' ? 'Industry Partner Portal' : 'University Portal'}
        </Badge>
      </div>

      <div className="flex items-center gap-4">
        {user && (
          <div className="hidden text-right sm:block">
            <p className="text-sm font-medium text-foreground">{user.name}</p>
            <p className="text-xs text-muted-foreground">
              {user.role ? formatEnum(user.role) : user.email}
            </p>
          </div>
        )}
        <Button variant="outline" size="sm" onClick={handleSignOut}>
          Sign Out
        </Button>
      </div>
    </header>
  );
}
