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

          <span className="hidden text-xs font-medium tracking-wide uppercase sm:inline">
            SEIMS Portal
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex flex-1 items-center justify-center bg-muted/40 px-6 py-12">
        <div className="w-full max-w-4xl space-y-8">
          <div className="space-y-3 text-center">
            <Badge variant="primary">Official Internship Portal</Badge>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
              Software Engineering Internship Management System
            </h1>
            <p className="mx-auto max-w-xl text-sm text-muted-foreground sm:text-base">
              Sign in through your designated portal to manage internship
              placements, weekly reports, supervision, and defense evaluations.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* University Portal (Insiders) */}
            <Card className="flex flex-col justify-between border-t-4 border-t-primary">
              <CardHeader>
                <div className="mb-1">
                  <Badge variant="primary">University Members</Badge>
                </div>
                <CardTitle>University Portal</CardTitle>
                <CardDescription>
                  For Debre Birhan University Students, Academic Mentors,
                  Department Head, and Defense Committee members.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  Accounts are provisioned by the Department Head.
                </p>
              </CardContent>
              <CardFooter>
                <Link
                  href="/insider/login"
                  className={buttonVariants({
                    variant: 'primary',
                    className: 'w-full',
                  })}
                >
                  University Login
                </Link>
              </CardFooter>
            </Card>

            {/* Industry Partner Portal (Outsiders) */}
            <Card className="flex flex-col justify-between border-t-4 border-t-secondary">
              <CardHeader>
                <div className="mb-1">
                  <Badge variant="secondary">Industry Partners</Badge>
                </div>
                <CardTitle>Industry Partner Portal</CardTitle>
                <CardDescription>
                  For hosting Company Representatives and Workplace Supervisors
                  collaborating with the department.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  Accounts are provisioned by the Department Head or Company
                  Representative.
                </p>
              </CardContent>
              <CardFooter>
                <Link
                  href="/partner/login"
                  className={buttonVariants({
                    variant: 'secondary',
                    className: 'w-full',
                  })}
                >
                  Partner Login
                </Link>
              </CardFooter>
            </Card>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card py-4">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 px-6 text-xs text-muted-foreground sm:flex-row">
          <span>
            © {new Date().getFullYear()} Debre Birhan University — Software
            Engineering Department
          </span>
          <span>SEIMS</span>
        </div>
      </footer>
    </div>
  );
}
