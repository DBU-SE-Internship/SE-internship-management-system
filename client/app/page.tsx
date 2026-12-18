import Image from 'next/image';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

interface HighlightItem {
  value: string;
  label: string;
}

interface WorkflowStep {
  step: string;
  title: string;
  description: string;
}

interface StakeholderInfo {
  role: string;
  summary: string;
}

const HIGHLIGHTS: readonly HighlightItem[] = [
  { value: '6 Roles', label: 'Unified stakeholder workflows' },
  { value: 'Digital', label: 'Weekly & final report reviews' },
  { value: 'Tracked', label: 'Tasks, attendance & progress' },
  { value: 'Standardized', label: 'Rubric-based defense grading' },
];

const WORKFLOW_STEPS: readonly WorkflowStep[] = [
  {
    step: '01',
    title: 'Industry Capacity & Registration',
    description:
      'Partner software companies register with the department and publish available internship slots and qualification criteria.',
  },
  {
    step: '02',
    title: 'Placement & Mentorship',
    description:
      'Eligible students apply to approved companies and are assigned an academic mentor and an industry workplace supervisor.',
  },
  {
    step: '03',
    title: 'Supervision & Weekly Reports',
    description:
      'Students complete workplace tasks, have attendance recorded, and submit weekly and interim reports for advisor feedback.',
  },
  {
    step: '04',
    title: 'Final Defense & Evaluation',
    description:
      'Defense committees review final project deliverables, conduct scheduled defenses, and record standardized numerical marks.',
  },
];

const STAKEHOLDERS: readonly StakeholderInfo[] = [
  {
    role: 'Students',
    summary:
      'Browse approved companies, submit internship applications, track tasks, upload reports, and view schedules and grades.',
  },
  {
    role: 'Department Head',
    summary:
      'Provision stakeholder accounts, manage industry partnerships, approve placements, and oversee defense scheduling.',
  },
  {
    role: 'Academic Mentors',
    summary:
      'Guide assigned students, review weekly and final reports, provide feedback comments, and monitor internship progress.',
  },
  {
    role: 'Company Representatives',
    summary:
      'Publish internship capacities and criteria, register workplace supervisors, and track interns hosted by the organization.',
  },
  {
    role: 'Industry Supervisors',
    summary:
      'Assign workplace tasks, record daily attendance, review student reports, and submit progress assessments.',
  },
  {
    role: 'Defense Committee',
    summary:
      'View assigned defense rooms and schedules, inspect student project deliverables, and submit rubric evaluations.',
  },
];

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Top Institutional Navigation */}
      <header className="sticky top-0 z-20 border-b-2 border-b-secondary bg-primary text-primary-foreground">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/" className="group flex items-center gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white p-0.5 shadow-xs transition-transform group-hover:scale-105">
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
                Department of Software Engineering
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
            <a
              href="#about"
              className="text-primary-foreground/90 transition-colors hover:text-primary-foreground"
            >
              About
            </a>
            <a
              href="#how-it-works"
              className="text-primary-foreground/90 transition-colors hover:text-primary-foreground"
            >
              How It Works
            </a>
            <a
              href="#stakeholders"
              className="text-primary-foreground/90 transition-colors hover:text-primary-foreground"
            >
              Stakeholders
            </a>
          </nav>

          <Link
            href="/login"
            className={buttonVariants({ variant: 'secondary', size: 'sm' })}
          >
            Sign In
          </Link>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="border-b border-border bg-muted/40 py-16 md:py-20">
          <div className="mx-auto max-w-6xl px-6">
            <div className="mx-auto max-w-3xl text-center">
              <Badge variant="primary" className="mb-4">
                Debre Birhan University • College of Computing
              </Badge>
              <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
                Software Engineering Internship Management System
              </h1>
              <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
                Connecting Debre Birhan University Software Engineering students
                with industry partners through structured placements, workplace
                supervision, progress tracking, and academic evaluation.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/login"
                  className={buttonVariants({ variant: 'primary', size: 'lg' })}
                >
                  Sign In to SEIMS
                </Link>
                <a
                  href="#how-it-works"
                  className={buttonVariants({ variant: 'outline', size: 'lg' })}
                >
                  How the Program Works
                </a>
              </div>
            </div>

            {/* Key Highlights Bar */}
            <div className="mt-12 grid grid-cols-2 gap-4 rounded-xl border border-border bg-card p-6 shadow-sm sm:grid-cols-4">
              {HIGHLIGHTS.map((item) => (
                <div key={item.label} className="text-center">
                  <p className="text-xl font-bold text-primary sm:text-2xl">
                    {item.value}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                    {item.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* About University & Department */}
        <section id="about" className="mx-auto max-w-6xl px-6 py-16">
          <div className="mb-10 text-center">
            <Badge variant="secondary" className="mb-2">
              Institutional Overview
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              About the University &amp; Internship Program
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card className="border-t-4 border-t-primary">
              <CardHeader>
                <CardTitle>Debre Birhan University</CardTitle>
                <CardDescription>
                  Center of excellence in teaching, research, and industry
                  collaboration
                </CardDescription>
              </CardHeader>
              <CardContent className="text-sm leading-relaxed text-muted-foreground">
                Debre Birhan University is committed to producing skilled,
                practice-oriented graduates who contribute to national
                technological and economic development. Through strong
                university–industry linkages, students gain hands-on exposure to
                professional engineering environments prior to graduation.
              </CardContent>
            </Card>

            <Card className="border-t-4 border-t-secondary">
              <CardHeader>
                <CardTitle>Department of Software Engineering</CardTitle>
                <CardDescription>
                  Bridging academic foundations with real-world software
                  delivery
                </CardDescription>
              </CardHeader>
              <CardContent className="text-sm leading-relaxed text-muted-foreground">
                The Software Engineering internship is a core component of the
                undergraduate curriculum. Students work alongside industry
                supervisors and academic mentors on real software projects,
                applying software design, development, testing, and teamwork
                practices in host organizations.
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Internship Lifecycle */}
        <section
          id="how-it-works"
          className="border-y border-border bg-muted/30 py-16"
        >
          <div className="mx-auto max-w-6xl px-6">
            <div className="mb-10 text-center">
              <Badge variant="primary" className="mb-2">
                Program Workflow
              </Badge>
              <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                How the Internship Process Works
              </h2>
              <p className="mx-auto mt-2 max-w-2xl text-sm text-muted-foreground">
                A transparent, four-stage lifecycle from industry capacity
                announcement to final defense evaluation.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {WORKFLOW_STEPS.map((item) => (
                <Card key={item.step} className="flex flex-col">
                  <CardHeader>
                    <span className="inline-flex w-fit rounded-md bg-primary-light px-2.5 py-1 text-xs font-bold text-primary">
                      STEP {item.step}
                    </span>
                    <CardTitle className="mt-2 text-base">
                      {item.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Stakeholders */}
        <section id="stakeholders" className="mx-auto max-w-6xl px-6 py-16">
          <div className="mb-10 text-center">
            <Badge variant="secondary" className="mb-2">
              Role-Based Access
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Built for Every Internship Stakeholder
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-muted-foreground">
              Each participant receives a dedicated workspace tailored to their
              responsibilities.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {STAKEHOLDERS.map((item) => (
              <Card key={item.role}>
                <CardHeader>
                  <CardTitle className="text-base">{item.role}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {item.summary}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="border-t border-border bg-primary-light/50 py-12">
          <div className="mx-auto flex max-w-4xl flex-col items-center justify-between gap-4 px-6 text-center sm:flex-row sm:text-left">
            <div>
              <h2 className="text-xl font-bold text-foreground">
                Ready to access your SEIMS workspace?
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Accounts are provisioned by the Department Head or Company
                Representative.
              </p>
            </div>
            <Link
              href="/login"
              className={buttonVariants({ variant: 'primary', size: 'lg' })}
            >
              Sign In Now
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-6 text-xs text-muted-foreground sm:flex-row">
          <span>
            © 2026 Debre Birhan University — Department of Software Engineering
          </span>
          <span>Software Engineering Internship Management System (SEIMS)</span>
        </div>
      </footer>
    </div>
  );
}
