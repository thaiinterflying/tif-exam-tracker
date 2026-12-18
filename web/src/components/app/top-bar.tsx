"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, ChevronRight, LogOut, UserRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useBreadcrumbLabel } from "@/components/app/breadcrumb-context";
import { MobileNav } from "@/components/app/mobile-nav";
import { signOutAction } from "@/modules/auth/actions";
import type { AppRole } from "@/modules/auth/roles";

const SEGMENT_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  students: "Students",
  new: "New student",
  results: "Submit result",
  verification: "Verification",
  records: "Records",
  reports: "Reports",
  catalogue: "Catalogue",
  links: "Exam links",
  notifications: "Notifications",
  settings: "Settings",
  accounts: "Accounts",
  profile: "My profile",
  audit: "Audit log",
  review: "Review",
  my: "My progress",
  progress: "My progress",
};

const ROLE_LABELS: Record<AppRole, string> = {
  admin: "Administrator",
  staff: "Staff",
  student: "Student",
};

function breadcrumbTrail(
  pathname: string,
  role: AppRole,
  currentLabel: string | undefined,
): { label: string; href: string }[] {
  const segments = pathname.split("/").filter(Boolean);
  const root =
    role === "student"
      ? { label: "My progress", href: "/my/progress" }
      : { label: "Dashboard", href: "/dashboard" };

  if (segments.length === 0 || pathname === root.href) return [];

  if (pathname === "/deleted-submissions") {
    return [root, { label: "Deleted submissions", href: pathname }];
  }

  if (pathname === "/my/results/new") {
    return [root, { label: "Submit result", href: pathname }];
  }

  if (
    segments.length === 4 &&
    segments[0] === "my" &&
    segments[1] === "results" &&
    segments[3] === "correct"
  ) {
    return [root, { label: "Correct returned result", href: pathname }];
  }

  if (segments.length === 2 && segments[0] === "verification") {
    return [
      root,
      { label: "Verification", href: "/verification" },
      { label: currentLabel ?? "Attempt details", href: pathname },
    ];
  }

  const trail: { label: string; href: string }[] = [root];
  let href = "";

  for (const segment of segments) {
    href += `/${segment}`;
    const label = SEGMENT_LABELS[segment] ?? decodeURIComponent(segment);
    trail.push({ label, href });
  }

  return trail;
}

export function TopBar({
  name,
  email,
  role,
  studentSubmission = false,
}: {
  name: string;
  email: string;
  role: AppRole;
  studentSubmission?: boolean;
}) {
  const pathname = usePathname();
  const currentLabel = useBreadcrumbLabel(pathname);
  const trail = breadcrumbTrail(pathname, role, currentLabel);
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <header className="sticky top-0 z-30 flex h-[72px] items-center gap-3 border-b border-border bg-background/95 px-4 backdrop-blur sm:px-6">
      <MobileNav role={role} studentSubmission={studentSubmission} />

      <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
        {trail.length > 0 ? (
          <ol className="flex items-center gap-1.5 overflow-hidden text-sm text-muted-foreground">
            {trail.map((item, index) => {
              const isCurrent = index === trail.length - 1;
              return (
                <li key={item.href} className="flex min-w-0 items-center gap-1.5">
                  {index > 0 ? (
                    <ChevronRight aria-hidden="true" className="size-3.5 shrink-0 opacity-60" />
                  ) : null}
                  {isCurrent ? (
                    <span aria-current="page" className="truncate font-medium text-foreground">
                      {item.label}
                    </span>
                  ) : (
                    <Link
                      href={item.href}
                      className="truncate underline-offset-4 hover:text-foreground hover:underline"
                    >
                      {item.label}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        ) : (
          <span className="text-sm text-muted-foreground">Workspace</span>
        )}
      </nav>

      <Button variant="ghost" size="icon" asChild>
        <Link href="/notifications" aria-label="Notifications">
          <Bell aria-hidden="true" />
        </Link>
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-10 gap-2 px-2">
            <span
              aria-hidden="true"
              className="flex size-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
            >
              {initials || "?"}
            </span>
            <span className="hidden text-left sm:block">
              <span className="block max-w-40 truncate text-sm font-medium">{name}</span>
              <span className="block text-xs text-muted-foreground">{ROLE_LABELS[role]}</span>
            </span>
            <span className="sr-only">Open account menu</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>
            <span className="block truncate text-sm font-medium text-foreground">{name}</span>
            <span className="block truncate text-xs font-normal">{email}</span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href="/settings/profile" className="cursor-pointer">
              <UserRound aria-hidden="true" />
              My profile
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <form action={signOutAction}>
            <DropdownMenuItem asChild>
              <button type="submit" className="w-full cursor-pointer">
                <LogOut aria-hidden="true" />
                Sign out
              </button>
            </DropdownMenuItem>
          </form>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
