import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { formatTimestampBangkok } from "@/lib/dates";
import { correctionAttemptIdSchema } from "@/modules/attempts/attempts.schema";
import { getOwnCorrection } from "@/modules/attempts/attempts.service";
import { requireStudent } from "@/modules/auth/guards";
import { SlipLinkButton } from "@/modules/slips/components/slip-link-button";
import { ResubmitForm } from "@/modules/verification/components/verification-decision-panel";

export const metadata: Metadata = { title: "Correct and resubmit" };

export default async function CorrectResultPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}): Promise<React.JSX.Element> {
  const parsed = correctionAttemptIdSchema.safeParse((await params).attemptId);
  if (!parsed.success) notFound();

  const user = await requireStudent(`/my/results/${parsed.data}/correct`);
  const correction = await getOwnCorrection(parsed.data, user);
  if (correction.status === "not_found") notFound();
  if (correction.status === "not_returned") {
    return (
      <div className="mx-auto grid w-full max-w-[760px] gap-4">
        <PageHeader title="This result is no longer returned" />
        <p>
          Only a returned result can be corrected. Open My progress to check its current status.
        </p>
        <Button asChild variant="outline" className="justify-self-start">
          <Link href="/my/progress">Back to My progress</Link>
        </Button>
      </div>
    );
  }

  const { attempt, categories, revisions } = correction;
  return (
    <div className="mx-auto grid w-full max-w-[760px] gap-6">
      <PageHeader
        title="Correct and resubmit"
        description={`${attempt.categoryCode} · ${attempt.subjectName} · Attempt ${attempt.attemptNo}`}
      />
      <section
        aria-labelledby="correction-reason"
        className="rounded-lg border border-warning-border bg-warning-surface p-4 text-warning"
      >
        <h2 id="correction-reason" className="font-semibold">
          Reason for return
        </h2>
        <p className="mt-1 text-sm">
          {attempt.reviewNote ?? "Please check the submitted information."}
        </p>
      </section>
      <section
        aria-label="Correct result"
        className="grid gap-4 rounded-lg border border-border bg-card p-4 sm:p-5"
      >
        <div className="grid justify-items-start gap-2 text-sm">
          <p>Current Result Slip: {attempt.slipFilename ?? "No slip found"}</p>
          {attempt.slipId && <SlipLinkButton attemptId={attempt.id} />}
        </div>
        <ResubmitForm
          isStudent
          attempt={{
            id: attempt.id,
            version: attempt.version,
            status: attempt.status,
            examDate: attempt.examDate,
            result: attempt.result,
            score: attempt.score,
          }}
          correction={{
            categories,
            categoryCode: attempt.categoryCode,
            subjectId: attempt.subjectId,
            attemptNo: attempt.attemptNo,
            hasSlip: Boolean(attempt.slipId),
          }}
        />
      </section>
      {revisions.length > 0 && (
        <section
          aria-labelledby="correction-revisions"
          className="grid gap-3 rounded-lg border border-border bg-card p-4 sm:p-5"
        >
          <h2 id="correction-revisions" className="font-semibold">
            Revision history
          </h2>
          <ol className="divide-y divide-border text-sm">
            {revisions.map((revision) => (
              <li key={revision.id} className="grid justify-items-start gap-2 py-3">
                <p>
                  Revision {revision.revisionNo} · {formatTimestampBangkok(revision.createdAt)}
                </p>
                {revision.reason && <p>{revision.reason}</p>}
                {revision.previousSlipId && (
                  <SlipLinkButton
                    attemptId={attempt.id}
                    revisionId={revision.id}
                    label="Open previous Result Slip"
                  />
                )}
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
