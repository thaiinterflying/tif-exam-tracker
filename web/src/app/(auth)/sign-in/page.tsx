import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  CalendarClock,
  ClipboardCheck,
  FileSearch,
  Lock,
  UserRound,
  type LucideIcon,
} from "lucide-react";

import { getCurrentUser } from "@/modules/auth/guards";
import { defaultLandingFor } from "@/modules/auth/policy";

import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function single(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export default async function SignInPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;

  // The student login moved to its own page (DC-013); keep old links working.
  if (single(params.student) === "1") {
    const callback = single(params.callbackUrl);
    const safe =
      callback && callback.startsWith("/") && !callback.startsWith("//") ? callback : undefined;
    redirect(`/student/sign-in${safe ? `?callbackUrl=${encodeURIComponent(safe)}` : ""}`);
  }

  const user = await getCurrentUser();
  if (user) redirect(defaultLandingFor(user.role));

  const rawCallback = single(params.callbackUrl) ?? "/";
  const callbackUrl =
    rawCallback.startsWith("/") && !rawCallback.startsWith("//") ? rawCallback : "/";
  const notice = single(params.signedOut)
    ? "You have signed out."
    : single(params.expired)
      ? "Your session ended. Sign in again."
      : undefined;

  return (
    <div className="relative min-h-screen overflow-hidden bg-info-surface lg:grid lg:grid-cols-[46fr_54fr]">
      <aside className="relative hidden overflow-hidden bg-sidebar lg:block">
        <Image
          src="/brand/sign-in-hero.jpg"
          alt=""
          fill
          priority
          sizes="46vw"
          className="object-cover object-[40%_72%]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-b from-sidebar via-sidebar/80 to-sidebar/0"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-r from-sidebar/85 via-sidebar/25 to-transparent"
        />

        <svg
          aria-hidden="true"
          viewBox="0 0 160 900"
          preserveAspectRatio="none"
          className="absolute inset-y-0 right-0 h-full w-[95px] text-white xl:w-[105px]"
        >
          <path d="M160 0C74 150 30 300 42 450c12 150 66 300 118 450V0Z" fill="currentColor" />
          <path
            d="M160 0C74 150 30 300 42 450c12 150 66 300 118 450"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
            className="text-accent-line"
          />
        </svg>

        <div className="relative z-10 flex h-full flex-col justify-start px-12 pt-[15vh] pr-24 pb-16 xl:px-20 xl:pr-32">
          <div className="max-w-[400px]">
            <div className="h-px w-10 bg-accent-line" aria-hidden="true" />

            <p className="mt-6 text-[34px] leading-tight font-bold tracking-tight text-white xl:text-[40px]">
              TIF <span className="text-accent-line">Exam Tracker</span>
            </p>

            <p className="mt-3 text-[12px] font-medium tracking-[0.3em] text-sidebar-foreground/70 uppercase">
              Training Standards Division
            </p>

            <p className="mt-7 max-w-[350px] text-[15px] leading-7 text-sidebar-foreground/80">
              Record CAAT knowledge-exam attempts, verify official result slips, and keep every
              student&apos;s 18-month completion window visible.
            </p>

            <div className="mt-12 flex items-start">
              <Feature icon={ClipboardCheck}>
                Track
                <br />
                Exam Attempts
              </Feature>
              <span
                className="mx-4 h-12 w-px shrink-0 bg-sidebar-foreground/20"
                aria-hidden="true"
              />
              <Feature icon={FileSearch}>
                Verify
                <br />
                Result Slips
              </Feature>
              <span
                className="mx-4 h-12 w-px shrink-0 bg-sidebar-foreground/20"
                aria-hidden="true"
              />
              <Feature icon={CalendarClock}>
                Monitor
                <br />
                18-Month Window
              </Feature>
            </div>
          </div>
        </div>
      </aside>

      <main className="relative flex min-h-screen flex-col items-center justify-center px-4 py-10 sm:px-8 lg:px-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-linear-to-br from-white via-info-surface/50 to-info-surface"
        />

        <div className="relative z-10 w-full max-w-[540px]">
          <div className="relative rounded-[26px] bg-card px-6 py-8 shadow-2xl ring-1 shadow-foreground/10 ring-border/70 sm:px-10 sm:py-10">
            <div className="flex flex-col items-center text-center">
              <Image
                src="/brand/tif-logo.png"
                alt="Thai Inter Flying"
                width={320}
                height={153}
                priority
                quality={90}
                sizes="(min-width: 1024px) 220px, 180px"
                className="h-auto w-[180px] lg:w-[220px]"
              />
              <h1 className="mt-4 text-[26px] leading-tight font-bold tracking-tight text-foreground sm:text-[30px] lg:mt-5">
                Sign in to TIF Exam Tracker
              </h1>
              <p className="mt-2 text-[15px] text-muted-foreground">
                Use the staff or administrator account issued by your administrator.
              </p>
            </div>

            {notice ? (
              <div
                role="status"
                className="mt-6 flex items-center gap-3 rounded-xl bg-info-surface px-4 py-3 text-sm text-info"
              >
                <UserRound aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.8} />
                <span>{notice}</span>
              </div>
            ) : null}

            <SignInForm callbackUrl={callbackUrl} audience="staff" />

            <div className="mt-7 flex items-start justify-center gap-2.5 text-[12px] leading-5 text-muted-foreground">
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-input">
                <Lock aria-hidden="true" className="size-3" strokeWidth={1.8} />
              </span>
              <p className="text-center">
                Access is limited to provisioned staff and administrator accounts.
                <br className="hidden sm:block" /> Students sign in on the student page.
              </p>
            </div>

            <p className="mt-4 text-center text-[13px]">
              <Link
                href="/student/sign-in"
                className="rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                Student? Sign in to your progress
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

function Feature({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <div className="flex-1 text-center">
      <span className="inline-flex size-12 items-center justify-center rounded-lg border border-sidebar-foreground/25 bg-sidebar-foreground/12 text-sidebar-foreground">
        <Icon aria-hidden="true" className="size-5" strokeWidth={1.6} />
      </span>
      <p className="mt-3 text-[12px] leading-5 font-medium text-sidebar-foreground/85">
        {children}
      </p>
    </div>
  );
}
