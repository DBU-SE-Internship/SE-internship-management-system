import Link from 'next/link';

export default function NotFoundPage() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-muted/40 px-4 py-16">
      {/* Subtle brand ambient accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-28 h-80 w-80 rounded-full bg-primary-light/70 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-28 -bottom-28 h-80 w-80 rounded-full bg-secondary-light/80 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-border bg-card p-8 text-center shadow-lg sm:p-10">
        <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary-light px-3.5 py-1 text-xs font-semibold tracking-wide text-primary">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          SEIMS · Error 404
        </div>

        <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-2xl bg-primary-light/70 text-primary">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-10 w-10"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
            <path d="M11 8v3" />
            <path d="M11 14h.01" />
          </svg>
        </div>

        <p className="text-5xl font-extrabold tracking-tight text-primary sm:text-6xl">
          404
        </p>

        <h1 className="mt-3 text-xl font-bold text-foreground sm:text-2xl">
          Page not found
        </h1>

        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          The page you&apos;re looking for may have been moved, removed, or the
          URL might be incorrect.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary-hover focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
          >
            Back to Home
          </Link>
          <Link
            href="/login"
            className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
          >
            Sign In to Portal
          </Link>
        </div>
      </div>
    </main>
  );
}
