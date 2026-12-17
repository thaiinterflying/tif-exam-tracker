import type { Metadata } from "next";
import Link from "next/link";
import { FilePlus2, GraduationCap, Power, Search } from "lucide-react";

import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { TableShell } from "@/components/app/table-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatTimestampBangkok } from "@/lib/dates";
import { requireRole } from "@/modules/auth/guards";
import { accountCounts, listAccounts } from "@/modules/accounts/accounts.repository";
import { accountListQuerySchema } from "@/modules/accounts/accounts.schema";
import {
  AccountRowActions,
  CreateAccountDialog,
} from "@/modules/accounts/components/accounts-admin";
import {
  isStudentPortalEnabled,
  isStudentSubmissionEnabled,
} from "@/modules/student-portal/portal-settings";

export const metadata: Metadata = { title: "Accounts" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

const ROLE_LABELS: Record<string, string> = {
  admin: "Administrator",
  staff: "Staff",
  student: "Student",
};

export default async function AccountsPage({ searchParams }: { searchParams: SearchParams }) {
  const actor = await requireRole("admin");
  const raw = await searchParams;
  const parsed = accountListQuerySchema.safeParse({
    q: first(raw.q),
    role: first(raw.role),
    status: first(raw.status),
    page: first(raw.page),
  });
  const query = parsed.success ? parsed.data : accountListQuerySchema.parse({});
  const portalStatus = first(raw.portal);
  const submissionStatus = first(raw.submission);

  const [{ rows, total }, counts, portalEnabled, submissionEnabled] = await Promise.all([
    listAccounts(query),
    accountCounts(),
    isStudentPortalEnabled(),
    isStudentSubmissionEnabled(),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / 25));

  function pageHref(page: number): string {
    const params = new URLSearchParams();
    if (query.q) params.set("q", query.q);
    if (query.role !== "all") params.set("role", query.role);
    if (query.status !== "all") params.set("status", query.status);
    if (page > 1) params.set("page", String(page));
    return `/settings/accounts${params.size > 0 ? `?${params.toString()}` : ""}`;
  }

  return (
    <div className="grid gap-5">
      <PageHeader
        title="Accounts"
        description="Provision and control staff and administrator access. At least one active administrator must remain."
        actions={<CreateAccountDialog />}
      />

      {submissionStatus === "enabled" || submissionStatus === "disabled" ? (
        <div
          role="status"
          className="rounded-md border border-success-border bg-success-surface px-4 py-3 text-sm text-success"
        >
          Student self-submission is now {submissionStatus}.
        </div>
      ) : submissionStatus === "error" ? (
        <div
          role="alert"
          className="rounded-md border border-destructive-border bg-destructive-surface px-4 py-3 text-sm text-destructive"
        >
          The student self-submission setting could not be changed. Try again.
        </div>
      ) : null}

      {portalStatus === "enabled" || portalStatus === "disabled" ? (
        <div
          role="status"
          className="rounded-md border border-success-border bg-success-surface px-4 py-3 text-sm text-success"
        >
          Student sign-in is now {portalStatus}.
        </div>
      ) : portalStatus === "error" ? (
        <div
          role="alert"
          className="rounded-md border border-destructive-border bg-destructive-surface px-4 py-3 text-sm text-destructive"
        >
          The student portal setting could not be changed. Try again.
        </div>
      ) : null}

      <section
        aria-labelledby="student-portal-heading"
        className="rounded-lg border border-border bg-card p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h2
              id="student-portal-heading"
              className="flex items-center gap-2 text-base font-semibold"
            >
              <GraduationCap aria-hidden="true" className="size-4" />
              Student portal
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Allow students to sign in and use their own portal. Student accounts are created
              from the student profile and can access only their own record.
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Turning this off blocks new student sign-ins and ends student access on the next
              request. Staff and administrator access is unaffected.
            </p>
          </div>
          <div className="flex flex-col items-start gap-2 sm:items-end">
            <Badge
              variant="outline"
              className={
                portalEnabled
                  ? "border-success-border bg-success-surface text-success"
                  : "border-border bg-surface-sunken text-muted-foreground"
              }
            >
              {portalEnabled ? "Sign-in enabled" : "Sign-in disabled"}
            </Badge>
            <form
              action="/api/settings/student-portal"
              method="post"
              className="flex flex-col items-start gap-2 sm:items-end"
            >
              <input type="hidden" name="enabled" value={String(!portalEnabled)} />
              <Button type="submit" variant={portalEnabled ? "outline" : "default"}>
                <Power aria-hidden="true" />
                {portalEnabled ? "Disable student sign-in" : "Enable student sign-in"}
              </Button>
              <p className="text-xs text-muted-foreground">
                {portalEnabled ? "Students can currently sign in." : "Students cannot sign in."}
              </p>
            </form>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="student-submission-heading"
        className="rounded-lg border border-border bg-card p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h2
              id="student-submission-heading"
              className="flex items-center gap-2 text-base font-semibold"
            >
              <FilePlus2 aria-hidden="true" className="size-4" />
              Student self-submission
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Allow students to submit their own exam results with an official Result Slip.
              Submissions enter the verification queue and never count as progress until staff or an
              administrator approves them.
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Requires student sign-in. The student record is always taken from the signed-in
              account, never from the form.
            </p>
            {!portalEnabled && submissionEnabled ? (
              <p className="mt-2 text-xs text-warning">
                Student sign-in is disabled, so students cannot submit until it is enabled.
              </p>
            ) : null}
          </div>
          <div className="flex flex-col items-start gap-2 sm:items-end">
            <Badge
              variant="outline"
              className={
                submissionEnabled
                  ? "border-success-border bg-success-surface text-success"
                  : "border-border bg-surface-sunken text-muted-foreground"
              }
            >
              {submissionEnabled ? "Submission enabled" : "Submission disabled"}
            </Badge>
            <form
              action="/api/settings/student-submission"
              method="post"
              className="flex flex-col items-start gap-2 sm:items-end"
            >
              <input type="hidden" name="enabled" value={String(!submissionEnabled)} />
              <Button type="submit" variant={submissionEnabled ? "outline" : "default"}>
                <Power aria-hidden="true" />
                {submissionEnabled ? "Disable self-submission" : "Enable self-submission"}
              </Button>
              <p className="text-xs text-muted-foreground">
                {submissionEnabled
                  ? "Students can currently submit their own results."
                  : "Only staff and administrators can submit results."}
              </p>
            </form>
          </div>
        </div>
      </section>

      <section aria-label="Account totals" className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Active accounts</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{counts.active}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Administrators</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{counts.administrators}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Disabled accounts</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{counts.disabled}</p>
        </div>
      </section>

      <form
        method="get"
        className="grid gap-3 rounded-lg border border-border bg-card p-4 md:grid-cols-[minmax(0,1fr)_170px_170px_auto]"
      >
        <div className="grid gap-1.5">
          <Label htmlFor="account-search">Search</Label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="account-search"
              name="q"
              type="search"
              defaultValue={query.q ?? ""}
              placeholder="Name or email"
              className="pl-9"
            />
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="account-role-filter">Role</Label>
          <select
            id="account-role-filter"
            name="role"
            defaultValue={query.role}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="all">All roles</option>
            <option value="admin">Administrator</option>
            <option value="staff">Staff</option>
            <option value="student">Student</option>
          </select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="account-status-filter">Status</Label>
          <select
            id="account-status-filter"
            name="status"
            defaultValue={query.status}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="all">All</option>
            <option value="active">Active</option>
            <option value="disabled">Disabled</option>
          </select>
        </div>
        <div className="flex items-end gap-2">
          <Button type="submit">Apply</Button>
          <Button variant="ghost" asChild>
            <Link href="/settings/accounts">Clear</Link>
          </Button>
        </div>
      </form>

      <p aria-live="polite" className="text-sm text-muted-foreground">
        {total === 0 ? "0 accounts" : `${total} account${total === 1 ? "" : "s"}.`}
      </p>

      {rows.length === 0 ? (
        <div className="rounded-lg border border-border bg-card px-6 py-10 text-center">
          <p className="text-sm font-medium">No accounts match these filters.</p>
        </div>
      ) : (
        <>
          <TableShell caption="Accounts">
            <thead className="bg-surface-subtle">
              <tr className="border-b border-border text-left">
                <th scope="col" className="px-3 py-3 font-medium">
                  Name and email
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Role
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Status
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Linked student
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Last login
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const isSelf = row.id === actor.id;
                return (
                  <tr key={row.id} className="border-b border-border last:border-b-0">
                    <td className="px-3 py-3">
                      <span className="font-medium">{row.name}</span>
                      <span className="block text-xs text-muted-foreground">{row.email}</span>
                      {isSelf ? (
                        <span className="text-xs text-muted-foreground">This is your account.</span>
                      ) : null}
                    </td>
                    <td className="px-3 py-3">
                      <Badge variant="outline">{ROLE_LABELS[row.role] ?? row.role}</Badge>
                      {row.mustChangePassword ? (
                        <span className="mt-1 block text-xs text-muted-foreground">
                          Password change pending
                        </span>
                      ) : null}
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={row.isActive ? "active" : "archived"} />
                      {!row.isActive ? (
                        <span className="mt-1 block text-xs text-muted-foreground">Disabled</span>
                      ) : null}
                    </td>
                    <td className="px-3 py-3">
                      {row.linkedStudentName ? (
                        <>
                          <span>{row.linkedStudentName}</span>
                          <span className="block font-mono text-xs text-muted-foreground">
                            {row.linkedStudentNumber}
                          </span>
                        </>
                      ) : (
                        <span className="text-muted-foreground">–</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-xs text-muted-foreground">
                      {row.lastLoginAt ? formatTimestampBangkok(row.lastLoginAt) : "Never"}
                    </td>
                    <td className="px-3 py-3">
                      <AccountRowActions
                        userId={row.id}
                        name={row.name}
                        role={row.role}
                        active={row.isActive}
                        isSelf={isSelf}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </TableShell>

          {totalPages > 1 ? (
            <nav aria-label="Pagination" className="flex items-center justify-between gap-3">
              <Button
                variant="outline"
                size="sm"
                asChild={query.page > 1}
                disabled={query.page <= 1}
              >
                {query.page > 1 ? (
                  <Link href={pageHref(query.page - 1)} rel="prev">
                    Previous
                  </Link>
                ) : (
                  <span>Previous</span>
                )}
              </Button>
              <p className="text-sm text-muted-foreground">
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
                  </Link>
                ) : (
                  <span>Next</span>
                )}
              </Button>
            </nav>
          ) : null}
        </>
      )}

      <p className="text-xs text-muted-foreground">
        Self-deactivation and demotion are blocked. The last active administrator cannot be removed.
        A new or reset account must change its password at the next sign-in.
      </p>
    </div>
  );
}
