import { headers } from "next/headers";
import { forbidden, redirect } from "next/navigation";

import { AppSidebar } from "@/components/app/app-sidebar";
import { BreadcrumbProvider } from "@/components/app/breadcrumb-context";
import { TopBar } from "@/components/app/top-bar";
import { requireUser } from "@/modules/auth/guards";
import { can } from "@/modules/auth/policy";
import { isStudentSubmissionEnabled } from "@/modules/student-portal/portal-settings";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const headerList = await headers();
  const pathname = headerList.get("x-pathname") ?? "";

  if (user.mustChangePassword && pathname !== "/settings/profile") {
    redirect("/settings/profile?force=1");
  }
  if (pathname === "/deleted-submissions" && !can(user.role, "attempts:manage-deleted")) {
    forbidden();
  }

  const studentSubmission = user.role === "student" && (await isStudentSubmissionEnabled());

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-foreground focus:ring-2 focus:ring-ring"
      >
        Skip to main content
      </a>

      <div className="flex min-h-screen">
        {!user.mustChangePassword && (
          <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] lg:block">
            <AppSidebar role={user.role} studentSubmission={studentSubmission} />
          </aside>
        )}

        <div className={user.mustChangePassword ? "flex min-w-0 flex-1 flex-col" : "flex min-w-0 flex-1 flex-col lg:pl-[248px]"}>
          <BreadcrumbProvider>
            {!user.mustChangePassword && (
              <TopBar
                name={user.name}
                email={user.email}
                role={user.role}
                studentSubmission={studentSubmission}
              />
            )}
            <main id="main" tabIndex={-1} className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
              <div className="mx-auto w-full max-w-[1200px]">{children}</div>
            </main>
          </BreadcrumbProvider>
        </div>
      </div>
    </div>
  );
}
