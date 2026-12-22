'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Alert } from '@/components/feedback/alert';
import { Button } from '@/components/ui/button';
import { ROLE_DASHBOARD_HOME } from '@/components/layout/nav-config';
import { useSession } from '@/lib/auth-client';
import type { Role, UserStatus } from '@/types/auth.types';
import { login } from '../api/auth.api';
import { loginSchema, type LoginFormValues } from '../schemas/auth.schema';

export function LoginForm() {
  const router = useRouter();
  const { data: session, isPending: isSessionLoading } = useSession();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  useEffect(() => {
    if (isSessionLoading || !session?.user) return;

    const user = session.user as { role?: Role; status?: UserStatus };
    if (user.status === 'PENDING_PASSWORD_CHANGE') {
      router.replace('/change-password');
      return;
    }
    if (user.role && ROLE_DASHBOARD_HOME[user.role]) {
      router.replace(ROLE_DASHBOARD_HOME[user.role]);
    }
  }, [isSessionLoading, session, router]);

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const response = await login({
        email: values.email.toLowerCase(),
        password: values.password,
      });

      window.location.assign(response.data.redirectTo);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to sign in. Please try again.';
      setServerError(message);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-hidden bg-background lg:flex-row">
      {/* Left Brand & Illustration Panel */}
      <section className="relative z-10 flex flex-col justify-between bg-primary px-8 py-8 text-primary-foreground lg:w-[45%] lg:py-10 lg:pl-20 lg:pr-12 xl:pl-24 xl:pr-14">
        {/* S-Curve Wave Divider */}
        <svg
          className="pointer-events-none absolute top-0 -right-[108px] z-10 hidden h-full w-[110px] lg:block"
          viewBox="0 0 110 800"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M 0,0 L 106,0 C 36,175 16,295 56,415 C 96,535 90,655 12,800 L 0,800 Z"
            fill="#4db8e8"
          />
          <path
            d="M 0,0 L 95,0 C 25,175 5,295 45,415 C 85,535 79,655 0,800 L 0,800 Z"
            fill="currentColor"
            className="text-primary"
          />
        </svg>

        {/* Top Institutional Header */}
        <div className="relative z-20 flex items-center justify-between gap-8 lg:-mr-8 xl:-mr-10">
          <Link href="/" className="flex items-center gap-3">
            <span className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white px-1 py-0 leading-none shadow-xs">
              <Image
                src="/images/dbu-logo.png"
                alt="Debre Birhan University logo"
                width={48}
                height={48}
                className="h-12 w-auto object-contain"
                priority
              />
            </span>
            <div className="flex flex-col text-left">
              <span className="text-sm font-semibold leading-tight">
                Debre Birhan University
              </span>
              <span className="text-xs text-primary-foreground/80">
                SEIMS · Software Engineering
              </span>
            </div>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-white/20"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.85}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-3.5 w-3.5"
            >
              <path d="M3 10.5L12 3l9 7.5" />
              <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" />
            </svg>
            <span>Home</span>
          </Link>
        </div>

        {/* Illustration & Welcome Copy */}
        <div className="relative z-20 mx-auto my-8 max-w-[520px] text-center lg:mx-0 lg:my-auto lg:text-left">
          <div className="mx-auto mb-8 max-w-[320px] lg:mx-0 lg:max-w-[440px]">
            <svg
              viewBox="0 0 360 250"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              role="img"
              aria-label="User next to a secure laptop"
              className="h-auto w-full"
            >
              <ellipse cx="78" cy="226" rx="46" ry="5" fill="#ffffff" opacity="0.95" />
              <rect x="108" y="46" width="166" height="112" rx="8" fill="#2d2e42" />
              <rect x="116" y="54" width="150" height="96" rx="4" fill="#ffffff" />
              <circle cx="191" cy="50" r="2" fill="#cbd5e1" />
              <rect x="130" y="82" width="122" height="44" rx="5" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.2" />
              <circle cx="148" cy="104" r="9" fill="#cbd5e1" />
              <rect x="165" y="97" width="72" height="5" rx="2.5" fill="#cbd5e1" />
              <rect x="165" y="108" width="50" height="5" rx="2.5" fill="#e2e8f0" />
              <polygon points="108,158 274,158 296,198 86,198" fill="#3f3d56" />
              <rect x="86" y="198" width="210" height="7" rx="3" fill="#2d2e42" />
              <polygon points="118,166 264,166 274,183 108,183" fill="#2d2e42" opacity="0.65" />
              <rect x="173" y="186" width="36" height="8" rx="2" fill="#2d2e42" opacity="0.7" />
              <circle cx="268" cy="54" r="24" fill="#232436" />
              <circle cx="268" cy="54" r="20" fill="#2d2e42" />
              <path d="M261 52V48C261 44.134 264.134 41 268 41C271.866 41 275 44.134 275 48V52" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
              <rect x="258" y="52" width="20" height="15" rx="3" fill="#ffffff" />
              <circle cx="268" cy="59.5" r="2" fill="#2d2e42" />
              <ellipse cx="78" cy="54" rx="14" ry="15" fill="#1e2235" />
              <circle cx="79" cy="55" r="9.5" fill="#f7c8b6" />
              <path d="M69 53C70 45 87 44 88 53C84 49 74 49 69 53Z" fill="#1e2235" />
              <rect x="76" y="63" width="6" height="6" fill="#f7c8b6" />
              <path d="M68 74L54 88L68 96" stroke="#f7c8b6" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M88 74L96 98L111 90" stroke="#f7c8b6" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M65 72C65 69 70 67 79 67C88 67 92 70 92 74L90 112C82 115 73 114 68 109L65 72Z" fill="#ffffff" />
              <path d="M65 72L58 83L67 86L70 76Z" fill="#ffffff" />
              <path d="M91 73L97 84L88 86L86 76Z" fill="#ffffff" />
              <path d="M69 109L67 220L76 220L80 144L86 112Z" fill="#232436" />
              <path d="M77 110L106 146C108 149 107 154 103 155L76 164L74 155L94 148L72 122Z" fill="#2d2e42" />
              <ellipse cx="73" cy="222" rx="8" ry="3.5" fill="#161722" />
            </svg>
          </div>

          <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-[2.65rem]">
            Hi! Welcome Back
          </h1>
          <p className="mt-3 text-base text-primary-foreground/90 lg:text-lg">
            Manage your internship activities anywhere
          </p>
        </div>

        <p className="relative z-20 text-center text-xs text-primary-foreground/75 lg:pr-10">
          &copy; 2026 Debre Birhan University · SEIMS
        </p>
      </section>

      {/* Right Login Card Panel */}
      <section className="relative flex flex-1 items-center justify-center overflow-hidden bg-background px-5 py-10 lg:w-[55%] lg:pl-28 lg:pr-12">
        {/* Soft bokeh accents */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-4 right-14 h-28 w-28 rounded-full bg-secondary/20 blur-[2px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-28 right-28 h-14 w-14 rounded-full bg-secondary/25 blur-[2px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-9 left-28 h-20 w-20 rounded-full bg-primary/10 blur-[2px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-48 left-36 h-10 w-10 rounded-full bg-primary/10 blur-[2px]"
        />

        <div className="relative z-10 w-full max-w-[460px] rounded-xl border border-border bg-card px-8 py-11 shadow-[0_12px_36px_rgba(15,23,42,0.08)] sm:px-12 sm:py-14">
          <h2 className="mb-9 text-center text-3xl font-bold tracking-[3px] text-primary">
            SIGN IN
          </h2>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
            {serverError && (
              <Alert variant="error" title="Sign in failed">
                {serverError}
              </Alert>
            )}

            <div>
              <div className="relative">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-muted-foreground"
                >
                  <circle cx="12" cy="12" r="10" />
                  <circle cx="12" cy="9.5" r="3" />
                  <path d="M6.8 18.4C7.8 16.2 9.7 15 12 15C14.3 15 16.2 16.2 17.2 18.4" />
                </svg>
                <input
                  type="email"
                  aria-label="Email Address"
                  placeholder="user@example.com"
                  autoComplete="email"
                  aria-invalid={Boolean(errors.email)}
                  className={`h-[52px] w-full rounded-lg border bg-background pr-4 pl-12 text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring ${
                    errors.email
                      ? 'border-destructive focus:ring-destructive'
                      : 'border-border'
                  }`}
                  {...register('email')}
                />
              </div>
              {errors.email?.message && (
                <p className="mt-1.5 text-xs text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <div className="relative">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-muted-foreground"
                >
                  <circle cx="8" cy="12" r="3.5" />
                  <path d="M11.5 12H21" />
                  <path d="M18 12V15" />
                  <path d="M15 12V14.5" />
                </svg>
                <input
                  type={showPassword ? 'text' : 'password'}
                  aria-label="Password"
                  placeholder="Password"
                  autoComplete="current-password"
                  aria-invalid={Boolean(errors.password)}
                  className={`h-[52px] w-full rounded-lg border bg-background pr-12 pl-12 text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring ${
                    errors.password
                      ? 'border-destructive focus:ring-destructive'
                      : 'border-border'
                  }`}
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-2 my-auto flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus:outline-none"
                >
                  {showPassword ? (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.75}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-5 w-5"
                    >
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.75}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-5 w-5"
                    >
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
              {errors.password?.message && (
                <p className="mt-1.5 text-xs text-destructive">
                  {errors.password.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              className="mt-3 h-[52px] w-full rounded-lg text-base font-semibold"
              isLoading={isSubmitting}
            >
              Log in
            </Button>

            <div className="pt-2 text-center">
              <Link
                href="/forgot-password"
                className="text-sm font-medium text-primary hover:underline"
              >
                Forgot Password?
              </Link>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
