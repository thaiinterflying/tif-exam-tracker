import type { Metadata } from "next";
import { PageHeader } from "@/components/app/page-header";
import { formatDateDisplay, formatTimestampBangkok } from "@/lib/dates";
import { requireUser } from "@/modules/auth/guards";
import { findAccountById } from "@/modules/accounts/accounts.repository";
import { ChangePasswordForm } from "@/modules/accounts/components/change-password-form";

export const metadata: Metadata = { title: "My profile" };
export const dynamic = "force-dynamic";

const ROLE_LABELS: Record<string, string> = {
  admin: "Administrator",
  staff: "Staff",
  student: "Student",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function ProfilePage({ searchParams }: { searchParams: SearchParams }) {
  const actor = await requireUser("/settings/profile");
  const params = await searchParams;
  const forced = actor.mustChangePassword || params.force === "1";
  const account = await findAccountById(actor.id);

  return (
    <div className="grid gap-6">
      {forced ? (
        <div
          role="status"
          className="border-warning-border bg-warning-surface text-warning rounded-md border px-4 py-3 text-sm"
        >
          You must change your password before using the rest of the workspace.
        </div>
      ) : null}

      <PageHeader
        title="My profile"
        description="Your account details and password. Sign out from the account menu in the header."
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section aria-labelledby="account-details" className="border-border bg-card rounded-lg border p-5">
          <h2 id="account-details" className="text-base font-semibold">
            Account
          </h2>
          <dl className="mt-4 grid gap-3 text-sm">
            <div>
              <dt className="text-muted-foreground text-xs">Name</dt>
              <dd className="font-medium">{actor.name}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Email</dt>
              <dd className="font-medium">{actor.email}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Role</dt>
              <dd className="font-medium">{ROLE_LABELS[actor.role] ?? actor.role}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Last login</dt>
              <dd className="font-medium">
                {account?.lastLoginAt
                  ? formatTimestampBangkok(account.lastLoginAt)
                  : "Never"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Account created</dt>
              <dd className="font-medium">
                {account ? formatDateDisplay(account.createdAt.toISOString().slice(0, 10)) : "Not recorded"}
              </dd>
            </div>
          </dl>
          <p className="text-muted-foreground mt-4 border-t pt-3 text-xs">
            Your password hash is never displayed. If you have lost access, ask an administrator
            to reset the account.
          </p>
        </section>

        <section aria-labelledby="password-heading" className="border-border bg-card rounded-lg border p-5">
          <h2 id="password-heading" className="text-base font-semibold">
            Change password
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Passwords are hashed with Argon2id. Nobody can read your password.
          </p>
          <div className="mt-4">
            <ChangePasswordForm forced={forced} />
          </div>
        </section>
      </div>
    </div>
  );
}
