import type { Metadata } from "next";
import Link from "next/link";
import { FileSearch } from "lucide-react";
import { notFound } from "next/navigation";

import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { requireStudent } from "@/modules/auth/guards";
import { getStudentAttemptContext } from "@/modules/attempts/attempts.service";
import { ResultForm } from "@/modules/attempts/components/result-form";
import { isStudentSubmissionEnabled } from "@/modules/student-portal/portal-settings";
import { findStudentById } from "@/modules/students/students.repository";

export const metadata: Metadata = { title: "Submit my result" };
export const dynamic = "force-dynamic";

export default async function MyNewResultPage() {
  const user = await requireStudent("/my/results/new");

  if (!(await isStudentSubmissionEnabled())) {
    notFound();
  }

  if (!user.studentId) {
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader
          title="Submit my result"
          description="Your account is not linked to a student record."
        />
        <div className="mt-6 rounded-lg border border-border bg-card p-6 text-sm">
          <p className="font-medium">Contact the training office.</p>
          <p className="mt-1 text-muted-foreground">
            The administrator must link your account to your student record before you can submit a
            result.
          </p>
          <Button asChild variant="outline" className="mt-4">
            <Link href="/my/progress">Back to my progress</Link>
          </Button>
        </div>
      </div>
    );
  }

  const student = await findStudentById(user.studentId);
  if (!student || student.status !== "active") {
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader title="Submit my result" description="Your student record is not active." />
        <div className="mt-6 rounded-lg border border-border bg-card p-6 text-sm">
          <p className="font-medium">Contact the training office.</p>
          <p className="mt-1 text-muted-foreground">
            Results can be submitted only while your student record is active.
          </p>
          <Button asChild variant="outline" className="mt-4">
            <Link href="/my/progress">Back to my progress</Link>
          </Button>
        </div>
      </div>
    );
  }

  const context = await getStudentAttemptContext(student.studentNumber);
  if (!context) notFound();

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Submit my result"
        description="Record one exam attempt for yourself and attach the official Result Slip. The training office verifies it before it counts as progress."
      />

      {context.categories.length === 0 ? (
        <div className="rounded-lg border border-border bg-card">
          <EmptyState
            icon={FileSearch}
            title="No exam type assigned yet"
            description="Your exam type and subject list must be assigned by the training office before you can submit a result."
          />
        </div>
      ) : (
        <div className="rounded-lg border border-border bg-card p-4 sm:p-6">
          <ResultForm mode="student" initialContext={context} />
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        A submission is visible to the training office immediately but counts as progress only after
        it is verified. Do not upload a Result Slip for another person.
      </p>
    </div>
  );
}
