import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";

import { PageHeader } from "@/components/app/page-header";
import { ResultBadge } from "@/components/app/result-badge";
import { StatusBadge } from "@/components/app/status-badge";
import { TableShell } from "@/components/app/table-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDateDisplay, formatTimestampBangkok } from "@/lib/dates";
import { requireRole } from "@/modules/auth/guards";
import { listRecords } from "@/modules/attempts/attempts.repository";
import { attemptListQuerySchema } from "@/modules/attempts/attempts.schema";
import { listCategories } from "@/modules/students/students.repository";

export const metadata: Metadata = { title: "Records" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export default async function RecordsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireRole("admin", "staff");
  const raw = await searchParams;

  const parsed = attemptListQuerySchema.safeParse({
    q: first(raw.q),
    month: first(raw.month),
    category: first(raw.category),
    status: first(raw.status),
    result: first(raw.result),
    sort: first(raw.sort),
    dir: first(raw.dir),
    page: first(raw.page),
  });
  const query = parsed.success ? parsed.data : attemptListQuerySchema.parse({});

  const [{ rows, total }, categories] = await Promise.all([listRecords(query), listCategories()]);
  const totalPages = Math.max(1, Math.ceil(total / 50));

  const baseParams = new URLSearchParams();
  if (query.q) baseParams.set("q", query.q);
  if (query.month) baseParams.set("month", query.month);
  if (query.category) baseParams.set("category", query.category);
  if (query.status !== "all") baseParams.set("status", query.status);
  if (query.result !== "all") baseParams.set("result", query.result);
  if (query.sort !== "exam_date") baseParams.set("sort", query.sort);
  if (query.dir !== "desc") baseParams.set("dir", query.dir);

  function pageHref(page: number): string {
    const params = new URLSearchParams(baseParams);
    if (page > 1) params.set("page", String(page));
    return `/records${params.size > 0 ? `?${params.toString()}` : ""}`;
  }

  return (
    <div className="grid gap-5">
      <PageHeader
        title="Records"
        description="Every recorded attempt across the school. Use the filters to find a record for review or correction."
      />

      <form
        method="get"
        className="border-border bg-card grid gap-3 rounded-lg border p-4 md:grid-cols-[minmax(0,1fr)_150px_170px_170px_150px_auto]"
      >
        <div className="grid gap-1.5">
          <Label htmlFor="records-q">Search</Label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
            />
            <Input
              id="records-q"
              name="q"
              type="search"
              defaultValue={query.q ?? ""}
              placeholder="Student or subject"
              className="pl-9"
            />
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="records-month">Month</Label>
          <Input id="records-month" name="month" type="month" defaultValue={query.month ?? ""} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="records-category">Exam type</Label>
          <select
            id="records-category"
            name="category"
            defaultValue={query.category ?? ""}
            className="border-input bg-background h-10 rounded-md border px-3 text-sm"
          >
            <option value="">All exam types</option>
            {categories.map((category) => (
              <option key={category.code} value={category.code}>
                {category.code}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="records-status">Status</Label>
          <select
            id="records-status"
            name="status"
            defaultValue={query.status}
            className="border-input bg-background h-10 rounded-md border px-3 text-sm"
          >
            <option value="all">All statuses</option>
            <option value="awaiting_verification">Awaiting verification</option>
            <option value="verified">Verified</option>
            <option value="returned">Returned</option>
          </select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="records-result">Result</Label>
          <select
            id="records-result"
            name="result"
            defaultValue={query.result}
            className="border-input bg-background h-10 rounded-md border px-3 text-sm"
          >
            <option value="all">All results</option>
            <option value="pass">Pass</option>
            <option value="fail">Fail</option>
          </select>
        </div>
        <div className="flex items-end gap-2">
          <Button type="submit">Apply</Button>
          <Button type="button" variant="ghost" asChild>
            <Link href="/records">Clear</Link>
          </Button>
        </div>
      </form>

      <p aria-live="polite" className="text-muted-foreground text-sm">
        {total === 0
          ? "0 records"
          : `Showing ${(query.page - 1) * 50 + 1}–${Math.min(query.page * 50, total)} of ${total} records.`}
      </p>

      {rows.length === 0 ? (
        <div className="border-border bg-card rounded-lg border px-6 py-10 text-center">
          <p className="text-sm font-medium">No records match these filters.</p>
          <p className="text-muted-foreground mt-1 text-sm">
            Clear the filters to see all attempts.
          </p>
        </div>
      ) : (
        <>
          <TableShell caption="Exam records">
            <thead className="bg-surface-subtle">
              <tr className="border-border border-b text-left">
                <th scope="col" className="px-3 py-3 font-medium">
                  Exam date
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Student
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Exam type and subject
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Attempt
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Result
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Status
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Submitted
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-border hover:bg-muted/40 border-b last:border-b-0">
                  <td className="px-3 py-3 whitespace-nowrap">
                    {formatDateDisplay(row.examDate)}
                  </td>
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
                    <span className="text-muted-foreground block text-xs">{row.subjectName}</span>
                  </td>
                  <td className="px-3 py-3">{row.attemptNo}</td>
                  <td className="px-3 py-3">
                    <ResultBadge result={row.result} score={row.score} />
                  </td>
                  <td className="px-3 py-3">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="text-muted-foreground px-3 py-3 text-xs whitespace-nowrap">
                    {formatTimestampBangkok(row.submittedAt)}
                  </td>
                  <td className="px-3 py-3 text-right">
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/verification/${row.id}`}>Open</Link>
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </TableShell>

          {totalPages > 1 ? (
            <nav aria-label="Pagination" className="flex items-center justify-between gap-3">
              <Button variant="outline" size="sm" asChild={query.page > 1} disabled={query.page <= 1}>
                {query.page > 1 ? (
                  <Link href={pageHref(query.page - 1)} rel="prev">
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
                Page {query.page} of {totalPages}
              </p>
              <Button
                variant="outline"
                size="sm"
                asChild={query.page < totalPages}
                disabled={query.page >= totalPages}
              >
                {query.page < totalPages ? (
                  <Link href={pageHref(query.page + 1)} rel="next">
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
