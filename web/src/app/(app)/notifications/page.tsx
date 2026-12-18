import type { Metadata } from "next";
import Link from "next/link";
import { Bell } from "lucide-react";

import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatTimestampBangkok } from "@/lib/dates";
import { requireUser } from "@/modules/auth/guards";
import { can } from "@/modules/auth/policy";
import { MarkReadButton } from "@/modules/notifications/components/mark-read-button";
import {
  countUnreadOwn,
  listOutbox,
  listOwnNotifications,
} from "@/modules/notifications/notifications.repository";

export const metadata: Metadata = { title: "Notifications" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const TYPE_LABELS: Record<string, string> = {
  result_returned: "Result returned",
  account_created: "Account created",
  password_reset: "Password reset",
  account_role_changed: "Role changed",
  account_deactivated: "Account deactivated",
  system: "System",
};

export default async function NotificationsPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser("/notifications");
  const params = await searchParams;
  const tab = params.tab === "outbox" && can(user.role, "notifications:outbox") ? "outbox" : "own";
  const filter = params.filter === "unread" ? "unread" : "all";
  const page = Math.max(1, Number(typeof params.page === "string" ? params.page : 1) || 1);
  const unreadOnly = filter === "unread";

  const [{ rows, total }, unreadCount] = await Promise.all([
    tab === "outbox"
      ? listOutbox(unreadOnly, page)
      : listOwnNotifications(user.id, unreadOnly, page),
    countUnreadOwn(user.id),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / 25));

  function href(nextTab: string, nextFilter: string, nextPage = 1): string {
    const query = new URLSearchParams();
    if (nextTab === "outbox") query.set("tab", "outbox");
    if (nextFilter === "unread") query.set("filter", "unread");
    if (nextPage > 1) query.set("page", String(nextPage));
    return `/notifications${query.size > 0 ? `?${query.toString()}` : ""}`;
  }

  return (
    <div className="grid gap-5">
      <PageHeader
        title={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"}
        description="Return notices and account notices for your account. Email delivery is not configured in Phase 1."
      />

      <div className="border-border flex gap-4 border-b" role="tablist" aria-label="Notification lists">
        <Link
          href={href("own", filter)}
          role="tab"
          aria-selected={tab === "own"}
          className={cn(
            "-mb-px border-b-2 px-1 py-2.5 text-sm font-medium",
            tab === "own"
              ? "border-accent-line text-foreground"
              : "text-muted-foreground hover:text-foreground border-transparent",
          )}
        >
          My notifications
        </Link>
        {can(user.role, "notifications:outbox") ? (
          <Link
            href={href("outbox", filter)}
            role="tab"
            aria-selected={tab === "outbox"}
            className={cn(
              "-mb-px border-b-2 px-1 py-2.5 text-sm font-medium",
              tab === "outbox"
                ? "border-accent-line text-foreground"
                : "text-muted-foreground hover:text-foreground border-transparent",
            )}
          >
            Student notices
          </Link>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant={filter === "all" ? "default" : "outline"} size="sm" asChild>
          <Link href={href(tab, "all")}>All</Link>
        </Button>
        <Button variant={filter === "unread" ? "default" : "outline"} size="sm" asChild>
          <Link href={href(tab, "unread")}>Unread</Link>
        </Button>
      </div>

      {rows.length === 0 ? (
        <div className="border-border bg-card rounded-lg border">
          <EmptyState
            icon={Bell}
            title={tab === "outbox" ? "No student notices have been created." : "You have no notifications."}
            description={
              tab === "outbox"
                ? "A returned result creates one in-app notice in this list."
                : "Notices addressed to your account appear here."
            }
          />
        </div>
      ) : (
        <ul className="border-border divide-border divide-y rounded-lg border bg-card">
          {rows.map((row) => {
            const unread = row.readAt === null;
            return (
              <li key={row.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{TYPE_LABELS[row.type] ?? row.type}</Badge>
                    {unread ? <Badge variant="outline">Unread</Badge> : null}
                    {row.channel === "email" ? (
                      <span className="text-muted-foreground text-xs">Email not configured</span>
                    ) : (
                      <span className="text-muted-foreground text-xs">In-app only</span>
                    )}
                  </div>
                  <p className="mt-1.5 font-medium">{row.subject}</p>
                  <p className="text-muted-foreground mt-0.5 text-sm">{row.body}</p>
                  <p className="text-muted-foreground mt-1 text-xs">
                    <time dateTime={row.createdAt.toISOString()}>
                      {formatTimestampBangkok(row.createdAt)}
                    </time>
                    {row.studentName ? (
                      <>
                        {" · "}
                        <Link
                          href={`/students/${encodeURIComponent(row.studentNumber ?? "")}`}
                          className="underline-offset-4 hover:underline"
                        >
                          {row.studentName}
                        </Link>
                      </>
                    ) : null}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                  {row.attemptId &&
                  (user.role !== "student" || row.attemptStatus === "returned") ? (
                    <Button variant="ghost" size="sm" asChild>
                      <Link
                        href={
                          user.role === "student"
                            ? `/my/results/${row.attemptId}/correct`
                            : `/verification/${row.attemptId}`
                        }
                      >
                        {user.role === "student" ? "Correct returned result" : "Open result"}
                      </Link>
                    </Button>
                  ) : null}
                  {tab === "own" && unread ? <MarkReadButton notificationId={row.id} /> : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {totalPages > 1 ? (
        <nav aria-label="Pagination" className="flex items-center justify-between gap-3">
          <Button variant="outline" size="sm" asChild={page > 1} disabled={page <= 1}>
            {page > 1 ? (
              <Link href={href(tab, filter, page - 1)} rel="prev">Previous</Link>
            ) : (
              <span>Previous</span>
            )}
          </Button>
          <p className="text-muted-foreground text-sm">Page {page} of {totalPages}</p>
          <Button variant="outline" size="sm" asChild={page < totalPages} disabled={page >= totalPages}>
            {page < totalPages ? (
              <Link href={href(tab, filter, page + 1)} rel="next">Next</Link>
            ) : (
              <span>Next</span>
            )}
          </Button>
        </nav>
      ) : null}

      <p className="text-muted-foreground text-xs">
        Email delivery is not configured. Notices are shown in the application only and no email
        is sent.
      </p>
    </div>
  );
}
