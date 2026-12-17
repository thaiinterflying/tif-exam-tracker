"use client";

import { useState, useTransition } from "react";
import { FileText } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ResultBadge } from "@/components/app/result-badge";
import { StatusBadge } from "@/components/app/status-badge";
import { TableShell } from "@/components/app/table-shell";
import { formatDateDisplay, formatTimestampBangkok } from "@/lib/dates";
import { getSlipUrlAction } from "@/modules/slips/slips.actions";

export type AttemptHistoryRow = {
  id: string;
  categoryCode: string;
  subjectCode: string;
  subjectName: string;
  examDate: string;
  attemptNo: number;
  result: "pass" | "fail";
  score: number | null;
  status: "awaiting_verification" | "verified" | "returned";
  reviewerName: string | null;
  slipId: string | null;
  slipFilename: string | null;
  reviewNote: string | null;
  submittedAt: Date;
  reviewedAt: Date | null;
};

function SlipButton({ attemptId }: { attemptId: string }) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="grid gap-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={isPending}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            const result = await getSlipUrlAction(attemptId);
            if (result.ok) {
              window.open(result.data.url, "_blank", "noopener,noreferrer");
            } else {
              setError(result.error.message);
            }
          });
        }}
      >
        <FileText aria-hidden="true" />
        {isPending ? "Opening..." : "View slip"}
      </Button>
      {error ? (
        <p role="alert" className="text-destructive text-xs">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function AttemptHistoryTable({ rows }: { rows: AttemptHistoryRow[] }) {
  const [selected, setSelected] = useState<AttemptHistoryRow | null>(null);

  if (rows.length === 0) {
    return (
      <div className="border-border bg-surface-subtle rounded-lg border px-6 py-10 text-center">
        <p className="text-sm font-medium">No attempts recorded for this student.</p>
        <p className="text-muted-foreground mt-1 text-sm">
          Recorded attempts appear here once a result is submitted.
        </p>
      </div>
    );
  }

  return (
    <>
      <TableShell caption="Attempt history">
        <thead className="bg-surface-subtle">
          <tr className="border-border border-b text-left">
            <th scope="col" className="px-4 py-3 font-medium">
              Exam date
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Category and subject
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Attempt
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Result
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Status
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Reviewer
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Slip
            </th>
            <th scope="col" className="px-4 py-3 text-right font-medium">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-border hover:bg-muted/40 border-b last:border-b-0">
              <td className="px-4 py-3 whitespace-nowrap">{formatDateDisplay(row.examDate)}</td>
              <td className="px-4 py-3">
                <span className="font-medium">
                  {row.categoryCode} · {row.subjectCode}
                </span>
                <span className="text-muted-foreground block text-xs">{row.subjectName}</span>
              </td>
              <td className="px-4 py-3">{row.attemptNo}</td>
              <td className="px-4 py-3">
                <ResultBadge result={row.result} score={row.score} />
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={row.status} />
              </td>
              <td className="text-muted-foreground px-4 py-3 text-sm">
                {row.reviewerName ?? "Not reviewed"}
              </td>
              <td className="px-4 py-3">
                {row.slipId ? <SlipButton attemptId={row.id} /> : <span className="text-muted-foreground text-sm">No slip</span>}
              </td>
              <td className="px-4 py-3 text-right">
                <Button type="button" variant="ghost" size="sm" onClick={() => setSelected(row)}>
                  Details
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </TableShell>

      <Dialog open={selected !== null} onOpenChange={(open) => (open ? null : setSelected(null))}>
        <DialogContent className="sm:max-w-[560px]">
          {selected ? (
            <>
              <DialogHeader>
                <DialogTitle>
                  {selected.categoryCode} · {selected.subjectCode}
                </DialogTitle>
                <DialogDescription>{selected.subjectName}</DialogDescription>
              </DialogHeader>
              <dl className="grid grid-cols-[150px_1fr] gap-x-4 gap-y-2 text-sm">
                <dt className="text-muted-foreground">Exam date</dt>
                <dd>{formatDateDisplay(selected.examDate)}</dd>
                <dt className="text-muted-foreground">Attempt</dt>
                <dd>{selected.attemptNo}</dd>
                <dt className="text-muted-foreground">Result</dt>
                <dd>
                  <ResultBadge result={selected.result} score={selected.score} />
                </dd>
                <dt className="text-muted-foreground">Status</dt>
                <dd>
                  <StatusBadge status={selected.status} />
                </dd>
                <dt className="text-muted-foreground">Submitted</dt>
                <dd>{formatTimestampBangkok(selected.submittedAt)}</dd>
                <dt className="text-muted-foreground">Reviewed</dt>
                <dd>
                  {selected.reviewedAt
                    ? formatTimestampBangkok(selected.reviewedAt)
                    : "Not reviewed"}
                </dd>
                <dt className="text-muted-foreground">Reviewer</dt>
                <dd>{selected.reviewerName ?? "Not reviewed"}</dd>
                <dt className="text-muted-foreground">Review note</dt>
                <dd>{selected.reviewNote ?? "None"}</dd>
                <dt className="text-muted-foreground">Result slip</dt>
                <dd>
                  {selected.slipId ? (
                    <SlipButton attemptId={selected.id} />
                  ) : (
                    <span className="text-muted-foreground">No slip</span>
                  )}
                </dd>
              </dl>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
