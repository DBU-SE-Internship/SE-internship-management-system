import React from 'react';
import Link from 'next/link';

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen flex-col bg-muted/40 text-foreground">
      <header className="border-b-2 border-b-secondary bg-primary text-primary-foreground">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-secondary text-sm font-bold text-secondary-foreground">
              DBU
            </span>
            <div className="flex flex-col">
              <span className="text-sm font-semibold leading-tight">
                Debre Birhan University
              </span>
              <span className="text-xs text-primary-foreground/85">
                SEIMS — Software Engineering
              </span>
            </div>
          </Link>

          <Link
            href="/"
            className="text-xs font-medium text-primary-foreground/90 hover:underline"
          >
            Back to Home
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center p-6">
        {children}
      </main>
    </div>
  );
}
