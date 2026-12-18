import type { Metadata } from "next";
import Link from "next/link";
import { Trash2 } from "lucide-react";

import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { ResultBadge } from "@/components/app/result-badge";
import { TableShell } from "@/components/app/table-shell";
import { Button } from "@/components/ui/button";
import { formatDateDisplay, formatTimestampBangkok } from "@/lib/dates";
import { deletedSubmissionsPageSchema } from "@/modules/attempts/attempts.schema";
import {
  DELETED_SUBMISSIONS_PAGE_SIZE,
  listDeletedSubmissions,
} from "@/modules/attempts/deleted-submissions.repository";
import { SubmissionDeletionDialog } from "@/modules/attempts/components/submission-deletion-dialog";
import { requireRole } from "@/modules/auth/guards";
import { SlipLinkButton } from "@/modules/slips/components/slip-link-button";

export const metadata: Metadata = { title: "Deleted submissions" };

export default async function DeletedSubmissionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<React.JSX.Element> {
  await requireRole("admin");
  const raw = await searchParams;
  const page =
    deletedSubmissionsPageSchema.safeParse(typeof raw.page === "string" ? raw.page : "1").data ?? 1;
  const { rows, total } = await listDeletedSubmissions(page);
  const pageCount = Math.max(1, Math.ceil(total / DELETED_SUBMISSIONS_PAGE_SIZE));

  return (
    <div className="grid gap-5">
      <PageHeader
        title="Deleted submissions"
        description="Review or restore submissions removed from the active records."
      />
      {raw.deleted === "1" && (
        <p
          role="status"
          className="rounded-md border border-success-border bg-success-surface p-3 text-sm text-success"
        >
          Submission moved to Deleted submissions.
        </p>
      )}
      {rows.length === 0 ? (
        <EmptyState icon={Trash2} title="No deleted submissions on this page." />
      ) : (
        <TableShell caption="Deleted submissions">
          <thead className="bg-surface-subtle text-left">
            <tr>
              <th scope="col" className="p-3">
                Submission
              </th>
              <th scope="col" className="p-3">
                Deleted by
              </th>
              <th scope="col" className="p-3">
                Deleted at (Asia/Bangkok)
              </th>
              <th scope="col" className="p-3">
                Reason for deletion
              </th>
              <th scope="col" className="p-3">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-border align-top">
                <th scope="row" className="min-w-60 p-3 text-left font-normal">
                  <p className="font-medium">
                    {row.studentNumber} · {row.studentName}
                  </p>
                  <p>
                    {row.categoryCode} · {row.subjectCode} {row.subjectName}
                  </p>
                  <p>
                    {formatDateDisplay(row.examDate)} · Attempt {row.attemptNo}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <StatusBadge status={row.status} />
                    <ResultBadge result={row.result} />
                  </div>
                  <details className="mt-2">
                    <summary className="cursor-pointer text-primary">Result details</summary>
                    <p>Score {row.score === null ? "Not recorded" : `${row.score}%`}</p>
                    {row.studentNote && <p>Student note: {row.studentNote}</p>}
                    {row.reviewNote && <p>Review note: {row.reviewNote}</p>}
                    {row.slipFilename && <p>Result Slip: {row.slipFilename}</p>}
                  </details>
                </th>
                <td className="p-3">{row.deletedByName ?? "Unknown administrator"}</td>
                <td className="p-3 whitespace-nowrap">{formatTimestampBangkok(row.deletedAt)}</td>
                <td className="min-w-44 p-3 wrap-anywhere whitespace-pre-wrap">
                  {row.deletionReason}
                </td>
                <td className="p-3">
                  <div className="grid justify-items-start gap-2">
                    <SubmissionDeletionDialog
                      attemptId={row.id}
                      version={row.version}
                      operation="restore"
                    />
                    {row.slipFilename && <SlipLinkButton attemptId={row.id} />}
                    <Button asChild variant="link">
                      <Link href={`/audit?entityType=exam_attempt&entityId=${row.id}`}>
                        View audit trail
                      </Link>
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </TableShell>
      )}
      {(pageCount > 1 || page > 1) && (
        <nav
          aria-label="Deleted submissions pagination"
          className="flex flex-wrap items-center justify-between gap-2 text-sm"
        >
          {page > 1 ? (
            <Button asChild variant="outline">
              <Link href={`/deleted-submissions?page=${page - 1}`} rel="prev">
                Previous
              </Link>
            </Button>
          ) : (
            <span />
          )}
          <span>
            Page {page} of {pageCount}
          </span>
          {page < pageCount ? (
            <Button asChild variant="outline">
              <Link href={`/deleted-submissions?page=${page + 1}`} rel="next">
                Next
              </Link>
            </Button>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
