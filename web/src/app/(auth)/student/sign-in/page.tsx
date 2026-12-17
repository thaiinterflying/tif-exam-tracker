import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { Lock, UserRound } from "lucide-react";

import { auth } from "@/modules/auth";
import { signOutAction } from "@/modules/auth/actions";
import { isAppRole } from "@/modules/auth/roles";
import { isStudentPortalEnabled } from "@/modules/student-portal/portal-settings";

import { SignInForm } from "../../sign-in/sign-in-form";

export const metadata: Metadata = {
  title: "Student sign-in",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function single(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function safeStudentCallback(value: string | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/my/progress";
  if (value !== "/my" && !value.startsWith("/my/")) return "/my/progress";
  return value;
}

export default async function StudentSignInPage({ searchParams }: { searchParams: SearchParams }) {
  const [session, portalEnabled, params] = await Promise.all([
    auth(),
    isStudentPortalEnabled(),
    searchParams,
  ]);

  const rawRole = session?.user?.role;
  const sessionRole = rawRole && isAppRole(rawRole) ? rawRole : null;
  const authenticated = Boolean(session?.user?.id) && sessionRole !== null;
  const studentSession = authenticated && sessionRole === "student";
  const staffViewing = authenticated && sessionRole !== "student";

  if (studentSession && portalEnabled) {
    redirect("/my/progress");
  }

  const callbackUrl = safeStudentCallback(single(params.callbackUrl));
  const notice = single(params.signedOut)
    ? "You have signed out."
    : single(params.expired)
      ? "Your session ended. Sign in again."
      : undefined;

  return (
    <div className="flex min-h-screen items-center justify-center bg-info-surface px-4 py-10 sm:px-8">
      <main className="w-full max-w-[480px]">
        <div className="rounded-[26px] bg-card px-6 py-8 shadow-2xl ring-1 shadow-foreground/10 ring-border/70 sm:px-10 sm:py-10">
          <div className="flex flex-col items-center text-center">
            <Image
              src="/brand/tif-logo.png"
              alt="Thai Inter Flying"
              width={320}
              height={153}
              priority
              quality={90}
              sizes="(min-width: 640px) 200px, 170px"
              className="h-auto w-[170px] sm:w-[200px]"
            />
            <div className="mt-6 h-px w-10 bg-accent-line" aria-hidden="true" />
            <h1 className="mt-4 text-[26px] leading-tight font-bold tracking-tight text-foreground sm:text-[30px]">
              Student sign-in
            </h1>
            <p className="mt-2 text-[15px] text-muted-foreground">
              Use the student account issued by the training office.
            </p>
          </div>

          {staffViewing ? (
            <div
              role="status"
              className="mt-6 rounded-xl border border-info-border bg-info-surface px-4 py-3 text-sm text-info"
            >
              <p className="font-medium">
                You are signed in as {session?.user?.name ?? "an account"}.
              </p>
              <p className="mt-1">
                Sign out before entering a student account, or open this link on the student&apos;s
                device.
              </p>
              <form action={signOutAction} className="mt-2">
                <button type="submit" className="font-semibold underline underline-offset-4">
                  Sign out
                </button>
              </form>
            </div>
          ) : null}

          {notice ? (
            <div
              role="status"
              className="mt-6 flex items-center gap-3 rounded-xl bg-info-surface px-4 py-3 text-sm text-info"
            >
              <UserRound aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.8} />
              <span>{notice}</span>
            </div>
          ) : null}

          {!portalEnabled ? (
            <div
              role="status"
              className="mt-6 rounded-xl border border-warning-border bg-warning-surface px-4 py-3 text-sm text-warning"
            >
              <p className="font-medium">Student sign-in is currently disabled.</p>
              <p className="mt-1">Contact the training office for access.</p>
              {studentSession ? (
                <form action={signOutAction} className="mt-2">
                  <button type="submit" className="font-semibold underline underline-offset-4">
                    Sign out
                  </button>
                </form>
              ) : null}
            </div>
          ) : staffViewing ? null : (
            <SignInForm callbackUrl={callbackUrl} audience="student" />
          )}

          <div className="mt-7 flex items-start justify-center gap-2.5 text-[12px] leading-5 text-muted-foreground">
            <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-input">
              <Lock aria-hidden="true" className="size-3" strokeWidth={1.8} />
            </span>
            <p className="text-center">
              Student accounts are issued by the training office.
              <br className="hidden sm:block" /> Contact the administrator if you cannot sign in.
            </p>
          </div>

        </div>
      </main>
    </div>
  );
}
