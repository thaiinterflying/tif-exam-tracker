import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileWarning } from "lucide-react";

import { PageHeader } from "@/components/app/page-header";
import { ResultBadge } from "@/components/app/result-badge";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { formatDateDisplay, formatTimestampBangkok } from "@/lib/dates";
import { requireRole } from "@/modules/auth/guards";
import {
  getVerificationDetail,
  listAttemptRevisions,
} from "@/modules/attempts/attempts.repository";
import { SlipLinkButton } from "@/modules/slips/components/slip-link-button";
import { VerificationDecisionPanel } from "@/modules/verification/components/verification-decision-panel";

export const metadata: Metadata = { title: "Verification detail" };
export const dynamic = "force-dynamic";

type Params = Promise<{ attemptId: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function formatBytes(bytes: number | null): string {
  if (bytes === null) return "Unknown size";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MiB`;
  return `${Math.ceil(bytes / 1024)} KiB`;
}

export default async function VerificationDetailPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const user = await requireRole("admin", "staff");
  const { attemptId } = await params;
  const query = await searchParams;
  const updated = typeof query.updated === "string";
  const attempt = await getVerificationDetail(attemptId);

  if (!attempt) notFound();

  const revisions = await listAttemptRevisions(attempt.id);

  return (
    <div className="grid gap-6">
      <div>
        <Button variant="ghost" size="sm" asChild className="mb-2 -ml-2">
          <Link href="/verification">
            <ArrowLeft aria-hidden="true" />
            Verification
          </Link>
        </Button>

        <PageHeader
          title={`${attempt.categoryCode} · ${attempt.subjectCode}`}
          description={`${attempt.studentName} · ${attempt.studentNumber} · ${attempt.subjectName}`}
          actions={<StatusBadge status={attempt.status} />}
        />

        <p className="text-muted-foreground mt-2 text-sm">
          <Link
            href={`/students/${encodeURIComponent(attempt.studentNumber)}`}
            className="underline-offset-4 hover:underline"
          >
            Open the student profile
          </Link>
        </p>
      </div>

      {updated ? (
        <div
          role="status"
          className="border-success-border bg-success-surface text-success rounded-md border px-4 py-3 text-sm"
        >
          Decision recorded.
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]">
        <section aria-labelledby="attempt-details" className="border-border bg-card rounded-lg border p-5">
          <h2 id="attempt-details" className="text-base font-semibold">
            Recorded attempt
          </h2>
          <dl className="mt-3 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground text-xs">Exam date</dt>
              <dd className="font-medium">{formatDateDisplay(attempt.examDate)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Attempt</dt>
              <dd className="font-medium">{attempt.attemptNo}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Result</dt>
              <dd>
                <ResultBadge result={attempt.result} score={attempt.score} />
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Status</dt>
              <dd>
                <StatusBadge status={attempt.status} />
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Submitted</dt>
              <dd>{formatTimestampBangkok(attempt.submittedAt)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Submitted by</dt>
              <dd>{attempt.submitterName ?? "Not recorded"}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Reviewer</dt>
              <dd>{attempt.reviewerName ?? "Not reviewed"}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Reviewed</dt>
              <dd>
                {attempt.reviewedAt ? formatTimestampBangkok(attempt.reviewedAt) : "Not reviewed"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Course</dt>
              <dd>{attempt.courseName}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">ASPEQ username</dt>
              <dd>{attempt.aspeqUsername ?? "Not recorded"}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-muted-foreground text-xs">Student note</dt>
              <dd>{attempt.studentNote ?? "None"}</dd>
            </div>
            {attempt.reviewNote ? (
              <div className="sm:col-span-2">
                <dt className="text-muted-foreground text-xs">Review note</dt>
                <dd className="border-destructive-border bg-destructive-surface text-destructive rounded-md border px-3 py-2 text-sm">
                  {attempt.reviewNote}
                </dd>
              </div>
            ) : null}
          </dl>
        </section>

        <section aria-labelledby="slip-details" className="border-border bg-card grid content-start gap-3 rounded-lg border p-5">
          <h2 id="slip-details" className="text-base font-semibold">
            Result Slip
          </h2>

          {attempt.slipId ? (
            <>
              <dl className="grid gap-2 text-sm">
                <div>
                  <dt className="text-muted-foreground text-xs">File</dt>
                  <dd className="break-all">{attempt.slipFilename}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground text-xs">Type and size</dt>
                  <dd>
                    {attempt.slipMimeType} · {formatBytes(attempt.slipSizeBytes)}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground text-xs">Revision</dt>
                  <dd>{attempt.slipRevisionNo}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground text-xs">Uploaded</dt>
                  <dd>
                    {attempt.slipUploadedAt
                      ? formatTimestampBangkok(attempt.slipUploadedAt)
                      : "Not recorded"}
                  </dd>
                </div>
              </dl>
              <SlipLinkButton attemptId={attempt.id} />
              <p className="text-muted-foreground text-xs">
                The link is signed for 60 seconds and is created only for your session.
              </p>
            </>
          ) : (
            <div className="border-destructive-border bg-destructive-surface text-destructive flex items-start gap-2 rounded-md border px-3 py-2 text-sm">
              <FileWarning aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              No current Result Slip exists. Approval is blocked until a slip is present.
            </div>
          )}
        </section>
      </div>

      <VerificationDecisionPanel
        attempt={{
          id: attempt.id,
          version: attempt.version,
          status: attempt.status,
          examDate: attempt.examDate,
          result: attempt.result,
          score: attempt.score,
        }}
        isAdmin={user.role === "admin"}
      />

      <section aria-labelledby="revision-heading" className="grid gap-3">
        <h2 id="revision-heading" className="text-lg font-semibold">
          Revision history
        </h2>
        {revisions.length === 0 ? (
          <p className="text-muted-foreground text-sm">No revisions have been recorded.</p>
        ) : (
          <ol className="border-border grid gap-3 border-l pl-4">
            {revisions.map((revision) => (
              <li key={revision.id} className="text-sm">
                <p className="font-medium">
                  Revision {revision.revisionNo} · {revision.action}
                </p>
                <p className="text-muted-foreground text-xs">
                  {formatTimestampBangkok(revision.createdAt)} ·{" "}
                  {revision.actorName ?? revision.actorRole}
                </p>
                {revision.reason ? <p className="mt-1">{revision.reason}</p> : null}
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
