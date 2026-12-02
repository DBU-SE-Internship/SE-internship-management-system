'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/auth-client';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { AppNavbar } from '@/components/layout/app-navbar';
import { PageLoader } from '@/components/feedback/loading-spinner';
import type { UserStatus } from '@/types/auth.types';

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  useEffect(() => {
    if (isPending) return;

    if (!session?.user) {
      router.replace('/login');
      return;
    }

    const status = (session.user as { status?: UserStatus }).status;
    if (status === 'PENDING_PASSWORD_CHANGE') {
      router.replace('/change-password');
    }
  }, [isPending, session, router]);

  if (isPending) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <PageLoader message="Loading your workspace..." />
      </div>
    );
  }

  if (!session?.user) {
    return null;
  }

  return (
    <div className="flex min-h-screen bg-muted/40">
      <AppSidebar />
      <div className="flex flex-1 flex-col">
        <AppNavbar />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
