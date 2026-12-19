import React from 'react';
import Image from 'next/image';
import Link from 'next/link';

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-primary-light/25 text-foreground">
      <header className="relative z-10 border-b-2 border-b-secondary bg-primary text-primary-foreground shadow-xs">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white p-0.5 shadow-xs">
              <Image
                src="/images/dbu-logo.png"
                alt="Debre Birhan University logo"
                width={36}
                height={36}
                className="h-full w-full object-contain"
                priority
              />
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
            className="rounded-md px-3 py-1.5 text-xs font-medium text-primary-foreground/90 transition-colors hover:bg-white/10 hover:text-primary-foreground"
          >
            ← Back to Home
          </Link>
        </div>
      </header>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-24 -left-28 h-80 w-80 rounded-full bg-primary-light/60 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-28 bottom-12 h-80 w-80 rounded-full bg-secondary-light/70 blur-3xl"
      />

      <main className="relative z-10 flex flex-1 items-center justify-center p-6">
        {children}
      </main>
    </div>
  );
}
