import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { z } from "zod";

import { PageHeader } from "@/components/app/page-header";
import { TableShell } from "@/components/app/table-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatTimestampBangkok } from "@/lib/dates";
import { requireRole } from "@/modules/auth/guards";
import { listAuditEntries } from "@/modules/audit/audit.service";

export const metadata: Metadata = { title: "Audit log" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export default async function AuditPage({ searchParams }: { searchParams: SearchParams }) {
  await requireRole("admin");
  const raw = await searchParams;
  const page = Math.max(1, Number(first(raw.page) ?? 1) || 1);
  const query = first(raw.q) ?? "";
  const entityType = first(raw.entityType) ?? "";
  const entityId = z.string().uuid().safeParse(first(raw.entityId)).data;
  const action = first(raw.action) ?? "";
  const from = first(raw.from) ?? "";
  const to = first(raw.to) ?? "";

  const { rows, total } = await listAuditEntries({
    page,
    pageSize: 50,
    query,
    entityType: entityType || undefined,
    entityId,
    action: action || undefined,
    from: from || undefined,
    to: to || undefined,
  });

  const totalPages = Math.max(1, Math.ceil(total / 50));

  function pageHref(nextPage: number): string {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (entityType) params.set("entityType", entityType);
    if (entityId) params.set("entityId", entityId);
    if (action) params.set("action", action);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (nextPage > 1) params.set("page", String(nextPage));
    return `/audit${params.size > 0 ? `?${params.toString()}` : ""}`;
  }

  return (
    <div className="grid gap-5">
      <PageHeader
        title="Audit log"
        description="Append-only record of every mutation and export. Rows cannot be edited or deleted."
      />

      <form
        method="get"
        className="border-border bg-card grid gap-3 rounded-lg border p-4 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_160px_180px_150px_150px_auto]"
      >
        {entityId && <input type="hidden" name="entityId" value={entityId} />}
        <div className="grid gap-1.5">
          <Label htmlFor="audit-q">Search summary</Label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
            />
            <Input
              id="audit-q"
              name="q"
              type="search"
              defaultValue={query}
              placeholder="At least 2 characters"
              className="pl-9"
            />
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="audit-entity">Entity</Label>
          <select
            id="audit-entity"
            name="entityType"
            defaultValue={entityType}
            className="border-input bg-background h-10 rounded-md border px-3 text-sm"
          >
            <option value="">All entities</option>
            <option value="user">User</option>
            <option value="student">Student</option>
            <option value="exam_attempt">Exam attempt</option>
            <option value="report">Report</option>
          </select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="audit-action">Action contains</Label>
          <Input id="audit-action" name="action" defaultValue={action} placeholder="student.created" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="audit-from">From</Label>
          <Input id="audit-from" name="from" type="date" defaultValue={from} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="audit-to">To</Label>
          <Input id="audit-to" name="to" type="date" defaultValue={to} />
        </div>
        <div className="flex items-end gap-2">
          <Button type="submit">Apply</Button>
          <Button variant="ghost" asChild>
            <Link href="/audit">Clear</Link>
          </Button>
        </div>
      </form>

      <p aria-live="polite" className="text-muted-foreground text-sm">
        {total === 0 ? "0 entries" : `${total} entries.`}
      </p>

      {rows.length === 0 ? (
        <div className="border-border bg-card rounded-lg border px-6 py-10 text-center">
          <p className="text-sm font-medium">No audit entries match these filters.</p>
        </div>
      ) : (
        <>
          <TableShell caption="Audit entries">
            <thead className="bg-surface-subtle">
              <tr className="border-border border-b text-left">
                <th scope="col" className="px-3 py-3 font-medium">Time (Asia/Bangkok)</th>
                <th scope="col" className="px-3 py-3 font-medium">Actor</th>
                <th scope="col" className="px-3 py-3 font-medium">Action</th>
                <th scope="col" className="px-3 py-3 font-medium">Entity</th>
                <th scope="col" className="px-3 py-3 font-medium">Summary</th>
                <th scope="col" className="px-3 py-3 font-medium">Request</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-border border-b last:border-b-0">
                  <td className="px-3 py-3 text-xs whitespace-nowrap">
                    {formatTimestampBangkok(row.createdAt)}
                  </td>
                  <td className="px-3 py-3">
                    <span>{row.actorName ?? "System"}</span>
                    <span className="text-muted-foreground block text-xs">{row.actorRole ?? "–"}</span>
                  </td>
                  <td className="px-3 py-3 font-mono text-xs">{row.action}</td>
                  <td className="px-3 py-3 text-xs">
                    <span className="font-medium">{row.entityType}</span>
                    <span className="text-muted-foreground block font-mono">
                      {row.entityId.length > 12 ? `${row.entityId.slice(0, 12)}…` : row.entityId}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-sm">
                    {row.summary}
                    {row.entityType === "exam_attempt" && (row.before || row.after) && (
                      <details className="mt-1">
                        <summary className="cursor-pointer text-primary">View changes</summary>
                        {row.before && <div className="mt-2">Before<pre className="max-w-80 overflow-auto whitespace-pre-wrap">{JSON.stringify(row.before, null, 2)}</pre></div>}
                        {row.after && <div className="mt-2">After<pre className="max-w-80 overflow-auto whitespace-pre-wrap">{JSON.stringify(row.after, null, 2)}</pre></div>}
                      </details>
                    )}
                  </td>
                  <td className="text-muted-foreground px-3 py-3 font-mono text-xs">
                    {row.requestId.slice(0, 12)}…
                  </td>
                </tr>
              ))}
            </tbody>
          </TableShell>

          {totalPages > 1 ? (
            <nav aria-label="Pagination" className="flex items-center justify-between gap-3">
              <Button variant="outline" size="sm" asChild={page > 1} disabled={page <= 1}>
                {page > 1 ? (
                  <Link href={pageHref(page - 1)} rel="prev">Previous</Link>
                ) : (
                  <span>Previous</span>
                )}
              </Button>
              <p className="text-muted-foreground text-sm">
                Page {page} of {totalPages}
              </p>
              <Button variant="outline" size="sm" asChild={page < totalPages} disabled={page >= totalPages}>
                {page < totalPages ? (
                  <Link href={pageHref(page + 1)} rel="next">Next</Link>
                ) : (
                  <span>Next</span>
                )}
              </Button>
            </nav>
          ) : null}
        </>
      )}

      <p className="text-muted-foreground text-xs">
        A database trigger rejects updates and deletes on the audit table. Email addresses are not
        shown; actors are identified by name and role.
      </p>
    </div>
  );
}
