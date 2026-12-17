import type { Metadata } from "next";
import Link from "next/link";
import { CalendarClock, FilePlus2, Plus, ShieldCheck } from "lucide-react";

import { PageHeader } from "@/components/app/page-header";
import { ResultBadge } from "@/components/app/result-badge";
import { StatusBadge } from "@/components/app/status-badge";
import { TableShell } from "@/components/app/table-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDateDisplay, isValidMonthKey } from "@/lib/dates";
import { requireRole } from "@/modules/auth/guards";
import { can } from "@/modules/auth/policy";
import {
  currentMonthKey,
  getMonthKpis,
  listComplianceRows,
  listRecentAttempts,
} from "@/modules/reporting/reporting.repository";
import { filterComplianceRows } from "@/modules/reporting/reporting.service";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function DashboardPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireRole("admin", "staff");
  const params = await searchParams;
  const rawMonth = typeof params.month === "string" ? params.month : "";
  const month = isValidMonthKey(rawMonth) ? rawMonth : currentMonthKey();

  const [kpis, recent, compliance] = await Promise.all([
    getMonthKpis(month),
    listRecentAttempts(10),
    listComplianceRows(),
  ]);

  const atRisk = filterComplianceRows(compliance, "at_risk").slice(0, 5);
  const firstName = user.name.split(" ")[0] ?? user.name;

  return (
    <div className="grid gap-6">
      <PageHeader
        title={`Good to see you, ${firstName}`}
        description="Track CAAT knowledge-exam progress, verification work and completion windows."
        actions={
          <>
            {can(user.role, "attempts:create") ? (
              <Button asChild>
                <Link href="/results/new">
                  <Plus aria-hidden="true" />
                  Submit result
                </Link>
              </Button>
            ) : null}
            {can(user.role, "attempts:verify") ? (
              <Button asChild variant="outline">
                <Link href="/verification">
                  <ShieldCheck aria-hidden="true" />
                  Verification
                </Link>
              </Button>
            ) : null}
          </>
        }
      />

      <form method="get" className="border-border bg-card flex flex-wrap items-end gap-3 rounded-lg border p-4">
        <div className="grid gap-1.5">
          <Label htmlFor="dashboard-month">Exam month</Label>
          <Input id="dashboard-month" name="month" type="month" defaultValue={month} />
        </div>
        <Button type="submit" variant="outline">Apply</Button>
        <Button type="button" variant="ghost" asChild>
          <Link href="/dashboard">Current month</Link>
        </Button>
      </form>

      <section aria-label="Key figures" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Attempts recorded" value={kpis.attempts} hint={month} />
        <Kpi label="Students with attempts" value={kpis.students} hint={month} />
        <Kpi label="Verified passes" value={kpis.verifiedPasses} hint={month} />
        <Kpi label="Awaiting verification" value={kpis.awaiting} />
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section aria-labelledby="recent-heading" className="grid content-start gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 id="recent-heading" className="text-lg font-semibold">Recent attempts</h2>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/records">Open records</Link>
            </Button>
          </div>

          {recent.length === 0 ? (
            <div className="border-border bg-card flex flex-col items-center gap-2 rounded-lg border px-6 py-10 text-center">
              <FilePlus2 aria-hidden="true" className="text-muted-foreground size-8" />
              <p className="text-sm font-medium">No attempts have been recorded yet.</p>
              <p className="text-muted-foreground text-sm">
                Submit a result to start the tracking history.
              </p>
            </div>
          ) : (
            <TableShell caption="Recent attempts">
              <thead className="bg-surface-subtle">
                <tr className="border-border border-b text-left">
                  <th scope="col" className="px-3 py-2.5 font-medium">Exam date</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Student</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Exam</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Result</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((row) => (
                  <tr key={row.id} className="border-border border-b last:border-b-0">
                    <td className="px-3 py-2.5 whitespace-nowrap">{formatDateDisplay(row.examDate)}</td>
                    <td className="px-3 py-2.5">
                      <Link
                        href={`/students/${encodeURIComponent(row.studentNumber)}`}
                        className="font-medium underline-offset-4 hover:underline"
                      >
                        {row.studentName}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="font-medium">{row.categoryCode} · {row.subjectCode}</span>
                      <span className="text-muted-foreground block text-xs">Attempt {row.attemptNo}</span>
                    </td>
                    <td className="px-3 py-2.5">
                      <ResultBadge result={row.result} score={row.score} />
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={row.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableShell>
          )}
        </section>

        <section aria-labelledby="risk-heading" className="grid content-start gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 id="risk-heading" className="text-lg font-semibold">Deadline attention</h2>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/reports?tab=compliance">Open compliance</Link>
            </Button>
          </div>

          {atRisk.length === 0 ? (
            <div className="border-border bg-card rounded-lg border px-5 py-8 text-center">
              <CalendarClock aria-hidden="true" className="text-muted-foreground mx-auto size-8" />
              <p className="mt-2 text-sm font-medium">No student is at risk right now.</p>
              <p className="text-muted-foreground mt-1 text-sm">
                Overdue and approaching windows will appear here.
              </p>
            </div>
          ) : (
            <ul className="border-border bg-card divide-border divide-y rounded-lg border">
              {atRisk.map((row) => (
                <li key={`${row.studentNumber}:${row.categoryCode}`} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <Link
                      href={`/students/${encodeURIComponent(row.studentNumber)}`}
                      className="block truncate text-sm font-medium underline-offset-4 hover:underline"
                    >
                      {row.studentName}
                    </Link>
                    <p className="text-muted-foreground text-xs">
                      {row.categoryCode} · deadline{" "}
                      {row.deadline ? formatDateDisplay(row.deadline) : "Not started"}
                    </p>
                  </div>
                  <span className={row.state === "overdue" ? "text-destructive text-xs font-medium" : "text-warning text-xs font-medium"}>
                    {row.daysRemaining !== null && row.daysRemaining < 0
                      ? `${Math.abs(row.daysRemaining)} days overdue`
                      : `${row.daysRemaining ?? 0} days`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function Kpi({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div className="border-border bg-card rounded-lg border p-4">
      <p className="text-muted-foreground text-xs font-medium">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      {hint ? <p className="text-muted-foreground mt-1 text-xs">Exam month {hint}</p> : null}
    </div>
  );
}
