import type { Metadata } from "next";
import Link from "next/link";
import { Download } from "lucide-react";

import { PageHeader } from "@/components/app/page-header";
import { ResultBadge } from "@/components/app/result-badge";
import { StatusBadge } from "@/components/app/status-badge";
import { TableShell } from "@/components/app/table-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { formatDateDisplay, isValidMonthKey } from "@/lib/dates";
import { requireRole } from "@/modules/auth/guards";
import {
  currentMonthKey,
  getMonthKpis,
  listComplianceRows,
  listMonthlyPreview,
  listReportCategories,
} from "@/modules/reporting/reporting.repository";
import {
  COMPLIANCE_STATE_LABELS,
  filterComplianceRows,
  getCatalogueVersion,
} from "@/modules/reporting/reporting.service";

export const metadata: Metadata = { title: "Reports" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

const stateOptions = [
  { value: "at_risk", label: "At risk" },
  { value: "all", label: "All states" },
  { value: "overdue", label: "Overdue" },
  { value: "due_30", label: "Due within 30 days" },
  { value: "due_90", label: "Due within 90 days" },
  { value: "in_progress", label: "In progress" },
  { value: "not_started", label: "Not started" },
  { value: "completed", label: "Completed within window" },
  { value: "mer_pending", label: "Deadline rule pending" },
] as const;

export default async function ReportsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireRole("admin", "staff");
  const params = await searchParams;
  const tab = first(params.tab) === "compliance" ? "compliance" : "monthly";
  const month = isValidMonthKey(first(params.month) ?? "") ? first(params.month)! : null;
  const category = first(params.category) ?? "";
  const state = first(params.state) ?? "at_risk";
  const page = Math.max(1, Number(first(params.page) ?? 1) || 1);

  const [catalogueVersion, categories] = await Promise.all([
    getCatalogueVersion(),
    listReportCategories(),
  ]);

  return (
    <div className="grid gap-5">
      <PageHeader
        title="Reports"
        description="Export the fixed monthly report or review deadline compliance. Every export is audited."
      />

      <div className="border-border flex gap-4 border-b" role="tablist" aria-label="Report type">
        <Link
          href="/reports"
          role="tab"
          aria-selected={tab === "monthly"}
          className={cn(
            "-mb-px border-b-2 px-1 py-2.5 text-sm font-medium",
            tab === "monthly"
              ? "border-accent-line text-foreground"
              : "text-muted-foreground hover:text-foreground border-transparent",
          )}
        >
          Monthly report
        </Link>
        <Link
          href="/reports?tab=compliance"
          role="tab"
          aria-selected={tab === "compliance"}
          className={cn(
            "-mb-px border-b-2 px-1 py-2.5 text-sm font-medium",
            tab === "compliance"
              ? "border-accent-line text-foreground"
              : "text-muted-foreground hover:text-foreground border-transparent",
          )}
        >
          Deadline compliance
        </Link>
      </div>

      {tab === "monthly" ? (
        <MonthlyTab month={month} page={page} catalogueVersion={catalogueVersion} />
      ) : (
        <ComplianceTab
          category={category}
          state={state}
          categories={categories}
          catalogueVersion={catalogueVersion}
        />
      )}
    </div>
  );
}

async function MonthlyTab({
  month,
  page,
  catalogueVersion,
}: {
  month: string | null;
  page: number;
  catalogueVersion: string;
}) {
  const [kpis, { rows, total }] = await Promise.all([
    getMonthKpis(month),
    listMonthlyPreview(month, page),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / 25));
  const downloadHref = `/api/reports/monthly${month ? `?month=${month}` : ""}`;

  return (
    <div className="grid gap-5">
      <form method="get" className="border-border bg-card flex flex-wrap items-end gap-3 rounded-lg border p-4">
        <div className="grid gap-1.5">
          <Label htmlFor="report-month">Month</Label>
          <Input id="report-month" name="month" type="month" defaultValue={month ?? ""} />
        </div>
        <Button type="submit">Apply month</Button>
        <Button type="button" variant="ghost" asChild>
          <Link href="/reports">All months</Link>
        </Button>
        <p className="text-muted-foreground text-xs">
          Leave the month empty to export all months.
        </p>
      </form>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Attempts recorded" value={kpis.attempts} />
        <Kpi label={month ? "Students with attempts" : "Active students"} value={kpis.students} />
        <Kpi label="Verified passes" value={kpis.verifiedPasses} />
        <Kpi label="Awaiting verification" value={kpis.awaiting} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm">
          Preview of the first 25 rows. The export contains the full scope and is sorted by exam
          date, student number, subject and attempt.
        </p>
        <Button asChild>
          <a href={downloadHref}>
            <Download aria-hidden="true" />
            Download CSV
          </a>
        </Button>
      </div>

      {rows.length === 0 ? (
        <div className="border-border bg-card rounded-lg border px-6 py-10 text-center">
          <p className="text-sm font-medium">
            No attempts were recorded in this month. The export will contain headers only.
          </p>
        </div>
      ) : (
        <>
          <TableShell caption="Monthly report preview">
            <thead className="bg-surface-subtle">
              <tr className="border-border border-b text-left">
                <th scope="col" className="px-3 py-3 font-medium">Exam date</th>
                <th scope="col" className="px-3 py-3 font-medium">Student</th>
                <th scope="col" className="px-3 py-3 font-medium">Exam</th>
                <th scope="col" className="px-3 py-3 font-medium">Attempt</th>
                <th scope="col" className="px-3 py-3 font-medium">Result</th>
                <th scope="col" className="px-3 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-border border-b last:border-b-0">
                  <td className="px-3 py-3 whitespace-nowrap">{formatDateDisplay(row.examDate)}</td>
                  <td className="px-3 py-3">
                    <span className="font-medium">{row.studentName}</span>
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
                </tr>
              ))}
            </tbody>
          </TableShell>

          {totalPages > 1 ? (
            <nav aria-label="Pagination" className="flex items-center justify-between gap-3">
              <PageLink
                disabled={page <= 1}
                href={`/reports?${new URLSearchParams({ ...(month ? { month } : {}), page: String(page - 1) }).toString()}`}
                label="Previous"
              />
              <p className="text-muted-foreground text-sm">
                Page {page} of {totalPages}
              </p>
              <PageLink
                disabled={page >= totalPages}
                href={`/reports?${new URLSearchParams({ ...(month ? { month } : {}), page: String(page + 1) }).toString()}`}
                label="Next"
              />
            </nav>
          ) : null}
        </>
      )}

      <p className="text-muted-foreground text-xs">Catalogue version: {catalogueVersion}</p>
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: number }) {
  return (
    <div className="border-border bg-card rounded-lg border p-4">
      <p className="text-muted-foreground text-xs font-medium">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function PageLink({
  href,
  label,
  disabled,
}: {
  href: string;
  label: string;
  disabled: boolean;
}) {
  return (
    <Button variant="outline" size="sm" asChild={!disabled} disabled={disabled}>
      {disabled ? <span>{label}</span> : <Link href={href}>{label}</Link>}
    </Button>
  );
}

async function ComplianceTab({
  category,
  state,
  categories,
  catalogueVersion,
}: {
  category: string;
  state: string;
  categories: { code: string; name: string }[];
  catalogueVersion: string;
}) {
  const rows = await listComplianceRows(category || undefined);
  const filtered = filterComplianceRows(rows, state);
  const visible = filtered.slice(0, 50);
  const downloadQuery = new URLSearchParams();
  if (category) downloadQuery.set("category", category);
  if (state) downloadQuery.set("state", state);

  return (
    <div className="grid gap-5">
      <form method="get" className="border-border bg-card flex flex-wrap items-end gap-3 rounded-lg border p-4">
        <input type="hidden" name="tab" value="compliance" />
        <div className="grid gap-1.5">
          <Label htmlFor="compliance-category">Exam type</Label>
          <select
            id="compliance-category"
            name="category"
            defaultValue={category}
            className="border-input bg-background h-10 rounded-md border px-3 text-sm"
          >
            <option value="">All exam types</option>
            {categories.map((item) => (
              <option key={item.code} value={item.code}>
                {item.code}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="compliance-state">State</Label>
          <select
            id="compliance-state"
            name="state"
            defaultValue={state}
            className="border-input bg-background h-10 rounded-md border px-3 text-sm"
          >
            {stateOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit">Apply filters</Button>
        <Button variant="outline" asChild>
          <a href={`/api/reports/compliance?${downloadQuery.toString()}`}>
            <Download aria-hidden="true" />
            Download CSV
          </a>
        </Button>
      </form>

      <p className="text-muted-foreground text-sm">
        As of {formatDateDisplay(currentMonthKey() + "-01")} · {filtered.length} rows match. MER
        has no automatic deadline and is never classified as overdue.
      </p>

      {filtered.length === 0 ? (
        <div className="border-border bg-card rounded-lg border px-6 py-10 text-center">
          <p className="text-sm font-medium">No students match these compliance filters.</p>
        </div>
      ) : (
        <>
          <TableShell caption="Deadline compliance">
            <thead className="bg-surface-subtle">
              <tr className="border-border border-b text-left">
                <th scope="col" className="px-3 py-3 font-medium">Student</th>
                <th scope="col" className="px-3 py-3 font-medium">Exam type</th>
                <th scope="col" className="px-3 py-3 font-medium">First exam</th>
                <th scope="col" className="px-3 py-3 font-medium">Deadline</th>
                <th scope="col" className="px-3 py-3 font-medium">Days remaining</th>
                <th scope="col" className="px-3 py-3 font-medium">In-window progress</th>
                <th scope="col" className="px-3 py-3 font-medium">State</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => (
                <tr key={`${row.studentNumber}:${row.categoryCode}`} className="border-border border-b last:border-b-0">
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
                  <td className="px-3 py-3">{row.categoryCode}</td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    {row.firstExamDate ? formatDateDisplay(row.firstExamDate) : "Not started"}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    {row.categoryCode === "MER"
                      ? "Rule pending"
                      : row.deadline
                        ? formatDateDisplay(row.deadline)
                        : "Not started"}
                  </td>
                  <td className="px-3 py-3">
                    {row.daysRemaining === null
                      ? "–"
                      : row.daysRemaining < 0
                        ? `${Math.abs(row.daysRemaining)} overdue`
                        : `${row.daysRemaining} days`}
                  </td>
                  <td className="px-3 py-3">
                    {row.verifiedPasses} / {row.totalSubjects} · {row.percent}%
                  </td>
                  <td className="px-3 py-3">
                    <Badge
                      variant="outline"
                      className={cn(
                        row.state === "overdue" && "border-destructive-border bg-destructive-surface text-destructive",
                        row.state === "due_30" && "border-warning-border bg-warning-surface text-warning",
                        row.state === "completed" && "border-success-border bg-success-surface text-success",
                      )}
                    >
                      {COMPLIANCE_STATE_LABELS[row.state]}
                    </Badge>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/students/${encodeURIComponent(row.studentNumber)}`}>
                        Open profile
                      </Link>
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </TableShell>
          {filtered.length > visible.length ? (
            <p className="text-muted-foreground text-xs">
              Showing the first 50 rows. The export contains all {filtered.length} rows.
            </p>
          ) : null}
        </>
      )}

      <p className="text-muted-foreground text-xs">Catalogue version: {catalogueVersion}</p>
    </div>
  );
}
