import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Institutional Top Bar */}
      <header className="border-b-2 border-b-secondary bg-primary text-primary-foreground">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-secondary text-sm font-bold text-secondary-foreground">
              DBU
            </span>
            <div className="flex flex-col">
              <span className="text-sm font-semibold leading-tight">
                Debre Birhan University
              </span>
              <span className="text-xs text-primary-foreground/85">
                Department of Software Engineering
              </span>
            </div>
          </div>

          <Link
            href="/login"
            className={buttonVariants({ variant: 'secondary', size: 'sm' })}
          >
            Sign In
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex flex-1 items-center justify-center bg-muted/40 px-6 py-12">
        <div className="w-full max-w-2xl space-y-8">
          <div className="space-y-3 text-center">
            <Badge variant="primary">Official Internship Portal</Badge>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
              Software Engineering Internship Management System
            </h1>
            <p className="mx-auto max-w-xl text-sm text-muted-foreground sm:text-base">
              A centralized platform for managing internship placements,
              weekly reports, workplace supervision, and defense evaluations.
            </p>
          </div>

          <Card className="border-t-4 border-t-primary">
            <CardHeader className="text-center">
              <CardTitle>Access Your Workspace</CardTitle>
              <CardDescription>
                For Debre Birhan University Students, Academic Mentors,
                Department Head, Defense Committee, and Industry Partner
                Representatives &amp; Supervisors.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-center text-xs text-muted-foreground">
                Accounts are provisioned by the Department Head or Company
                Representative.
              </p>
            </CardContent>
            <CardFooter>
              <Link
                href="/login"
                className={buttonVariants({
                  variant: 'primary',
                  size: 'lg',
                  className: 'w-full',
                })}
              >
                Sign In to SEIMS
              </Link>
            </CardFooter>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card py-4">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 px-6 text-xs text-muted-foreground sm:flex-row">
          <span>
            © 2026 Debre Birhan University — Software Engineering Department
          </span>
          <span>SEIMS</span>
        </div>
      </footer>
    </div>
  );
}
