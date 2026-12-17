import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ShieldCheck } from "lucide-react";

import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { ResultBadge } from "@/components/app/result-badge";
import { StatusBadge } from "@/components/app/status-badge";
import { TableShell } from "@/components/app/table-shell";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatDateDisplay, formatTimestampBangkok } from "@/lib/dates";
import { requireRole } from "@/modules/auth/guards";
import { listQueue, queueCounts } from "@/modules/attempts/attempts.repository";
import { queueTabSchema } from "@/modules/attempts/attempts.schema";

export const metadata: Metadata = { title: "Verification" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const tabs = [
  { id: "awaiting", label: "Awaiting" },
  { id: "returned", label: "Returned" },
  { id: "verified", label: "Verified" },
] as const;

export default async function VerificationPage({ searchParams }: { searchParams: SearchParams }) {
  await requireRole("admin", "staff");
  const params = await searchParams;
  const page = Math.max(1, Number(typeof params.page === "string" ? params.page : 1) || 1);
  const tabResult = queueTabSchema.safeParse(params.tab);
  const tab = tabResult.success ? tabResult.data : "awaiting";

  const [counts, { rows, total }] = await Promise.all([queueCounts(), listQueue(tab, page)]);
  const totalPages = Math.max(1, Math.ceil(total / 25));
  const now = Date.now();

  function tabHref(next: string): string {
    return `/verification${next === "awaiting" ? "" : `?tab=${next}`}`;
  }

  return (
    <div className="grid gap-5">
      <PageHeader
        title="Verification"
        description="Review the official Result Slip and confirm the record before it counts towards progress."
      />

      <div className="border-border flex gap-1 border-b" role="tablist" aria-label="Verification queue">
        {tabs.map((item) => {
          const active = tab === item.id;
          const count =
            item.id === "awaiting"
              ? counts.awaiting
              : item.id === "returned"
                ? counts.returned
                : counts.verified;

          return (
            <Link
              key={item.id}
              href={tabHref(item.id)}
              role="tab"
              aria-selected={active}
              className={cn(
                "-mb-px border-b-2 px-4 py-2.5 text-sm font-medium",
                active
                  ? "border-accent-line text-foreground"
                  : "text-muted-foreground hover:text-foreground border-transparent",
              )}
            >
              {item.label}
              <span className="text-muted-foreground ml-1.5 text-xs">({count})</span>
            </Link>
          );
        })}
      </div>

      {rows.length === 0 ? (
        <div className="border-border bg-card rounded-lg border">
          <EmptyState
            icon={ShieldCheck}
            title={tab === "awaiting" ? "Nothing awaiting verification" : `No ${tab} records`}
            description={
              tab === "awaiting"
                ? "New results appear here as soon as they are submitted."
                : "Records move here after a decision."
            }
          />
        </div>
      ) : (
        <>
          <TableShell caption="Verification queue">
            <thead className="bg-surface-subtle">
              <tr className="border-border border-b text-left">
                <th scope="col" className="px-3 py-3 font-medium">Student</th>
                <th scope="col" className="px-3 py-3 font-medium">Exam</th>
                <th scope="col" className="px-3 py-3 font-medium">Exam date</th>
                <th scope="col" className="px-3 py-3 font-medium">Result</th>
                <th scope="col" className="px-3 py-3 font-medium">Status</th>
                <th scope="col" className="px-3 py-3 font-medium">Submitted</th>
                <th scope="col" className="px-3 py-3 font-medium">Age</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const age = Math.max(0, Math.floor((now - row.submittedAt.getTime()) / 86_400_000));
                return (
                  <tr key={row.id} className="border-border hover:bg-muted/40 border-b last:border-b-0">
                    <td className="px-3 py-3">
                      <Link
                        href={`/students/${encodeURIComponent(row.studentNumber)}`}
                        className="font-medium underline-offset-4 hover:underline"
                      >
                        {row.studentName}
                      </Link>
                      <span className="text-muted-foreground block font-mono text-xs">
                        {row.studentNumber}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span className="font-medium">
                        {row.categoryCode} · {row.subjectCode}
                      </span>
                      <span className="text-muted-foreground block text-xs">Attempt {row.attemptNo}</span>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">{formatDateDisplay(row.examDate)}</td>
                    <td className="px-3 py-3">
                      <ResultBadge result={row.result} score={row.score} />
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="text-muted-foreground px-3 py-3 text-xs whitespace-nowrap">
                      {formatTimestampBangkok(row.submittedAt)}
                    </td>
                    <td className="px-3 py-3">
                      <span className={cn("text-sm", age > 3 && "text-warning font-medium")}>
                        {age} day{age === 1 ? "" : "s"}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right">
                      <Button variant={tab === "awaiting" ? "default" : "ghost"} size="sm" asChild>
                        <Link href={`/verification/${row.id}`}>
                          {tab === "awaiting" ? "Review" : "Open"}
                        </Link>
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </TableShell>

          {totalPages > 1 ? (
            <nav aria-label="Pagination" className="flex items-center justify-between gap-3">
              <Button variant="outline" size="sm" asChild={page > 1} disabled={page <= 1}>
                {page > 1 ? (
                  <Link href={`${tabHref(tab)}${tab === "awaiting" ? "?" : "&"}page=${page - 1}`} rel="prev">
                    <ChevronLeft aria-hidden="true" />
                    Previous
                  </Link>
                ) : (
                  <span>
                    <ChevronLeft aria-hidden="true" />
                    Previous
                  </span>
                )}
              </Button>
              <p className="text-muted-foreground text-sm">
                Page {page} of {totalPages}
              </p>
              <Button variant="outline" size="sm" asChild={page < totalPages} disabled={page >= totalPages}>
                {page < totalPages ? (
                  <Link href={`${tabHref(tab)}${tab === "awaiting" ? "?" : "&"}page=${page + 1}`} rel="next">
                    Next
                    <ChevronRight aria-hidden="true" />
                  </Link>
                ) : (
                  <span>
                    Next
                    <ChevronRight aria-hidden="true" />
                  </span>
                )}
              </Button>
            </nav>
          ) : null}
        </>
      )}
    </div>
  );
}
