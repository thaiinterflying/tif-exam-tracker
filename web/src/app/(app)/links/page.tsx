import type { Metadata } from "next";
import { ExternalLink, LogIn, ShieldCheck } from "lucide-react";

import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/modules/auth/guards";
import { StudentSignInLink } from "@/modules/student-portal/components/student-signin-link";

export const metadata: Metadata = { title: "Exam links" };

const portals = [
  {
    name: "ASPEQ candidate portal",
    host: "caat.aspeqexams.com",
    href: "https://caat.aspeqexams.com/",
    description:
      "Book a knowledge-exam session and download the official result documentation issued by ASPEQ.",
    action: "Open ASPEQ",
  },
  {
    name: "CAAT EMPIC",
    host: "service.caat.or.th",
    href: "https://service.caat.or.th/",
    description:
      "The Civil Aviation Authority of Thailand candidate service for licence and examination records.",
    action: "Open CAAT EMPIC",
  },
] as const;

export default async function LinksPage() {
  const user = await requireUser("/links");

  return (
    <div className="grid gap-5">
      <PageHeader
        title="Exam links"
        description="Official external portals used to book exams and retrieve candidate records."
      />

      <div className="grid gap-4 md:grid-cols-2">
        {portals.map((portal) => (
          <section
            key={portal.host}
            className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5"
          >
            <div>
              <h2 className="text-base font-semibold">{portal.name}</h2>
              <p className="mt-0.5 font-mono text-xs text-muted-foreground">{portal.host}</p>
            </div>
            <p className="text-sm">{portal.description}</p>
            <div className="mt-auto pt-1">
              <Button asChild className="w-full sm:w-auto">
                <a href={portal.href} target="_blank" rel="noopener noreferrer">
                  <ExternalLink aria-hidden="true" />
                  {portal.action}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </Button>
            </div>
          </section>
        ))}

        {user.role !== "student" ? (
          <section className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <LogIn aria-hidden="true" className="size-4" />
                Student portal sign-in
              </h2>
              <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                This site · /student/sign-in
              </p>
            </div>
            <p className="text-sm">
              Students sign in with the account issued by the training office to view their own
              progress, deadlines and returned results. Accounts are created from the student
              profile by an administrator.
            </p>
            <div className="mt-auto pt-1">
              <StudentSignInLink />
            </div>
          </section>
        ) : null}
      </div>

      <div className="flex items-start gap-3 rounded-lg border border-border bg-surface-subtle p-4 text-sm">
        <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        <p>
          TIF Exam Tracker never stores ASPEQ or EMPIC passwords. These portals open in a separate
          account and a new tab. Always sign out of the external portal when you finish on a shared
          computer.
        </p>
      </div>

      <p className="text-xs text-muted-foreground">
        Result Slips downloaded from the portals are confidential personal documents. Upload them
        through Submit result so they are stored in the private tracker bucket.
      </p>
    </div>
  );
}
