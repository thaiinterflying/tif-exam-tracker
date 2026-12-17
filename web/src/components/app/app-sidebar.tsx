"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { navigationFor } from "@/components/app/nav-items";
import { cn } from "@/lib/utils";
import type { AppRole } from "@/modules/auth/roles";

export function AppSidebar({
  role,
  studentSubmission = false,
}: {
  role: AppRole;
  studentSubmission?: boolean;
}) {
  const pathname = usePathname();
  const items = navigationFor(role, { studentSubmission });
  const workspace = items.filter((item) => item.section === "workspace");
  const administration = items.filter((item) => item.section === "administration");

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex shrink-0 flex-col gap-2 border-b border-sidebar-border px-4 py-3">
        <div className="flex w-full items-center justify-center rounded-md bg-background px-2 py-2">
          <Image
            src="/brand/tif-logo.png"
            alt=""
            width={192}
            height={92}
            priority
            quality={100}
            sizes="192px"
            className="h-auto w-full max-w-[192px] object-contain"
          />
        </div>
        <div className="text-center">
          <p className="text-sm font-semibold">TIF Exam Tracker</p>
          <p className="text-[11px] text-sidebar-foreground/60">Training Standards Division</p>
        </div>
      </div>

      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="grid gap-0.5">
          {workspace.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative flex h-10 items-center gap-3 rounded-md px-3 text-sm transition-colors",
                    "focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none",
                    isActive
                      ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                      : "text-sidebar-foreground/80 hover:bg-sidebar-primary/60 hover:text-sidebar-foreground",
                  )}
                >
                  {isActive ? (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-accent-line"
                    />
                  ) : null}
                  <Icon aria-hidden="true" className="size-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>

        {administration.length > 0 ? (
          <>
            <p className="mt-6 mb-2 px-3 text-[11px] font-semibold tracking-[0.14em] text-sidebar-foreground/50 uppercase">
              Administration
            </p>
            <ul className="grid gap-0.5">
              {administration.map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "relative flex h-10 items-center gap-3 rounded-md px-3 text-sm transition-colors",
                        "focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none",
                        isActive
                          ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                          : "text-sidebar-foreground/80 hover:bg-sidebar-primary/60 hover:text-sidebar-foreground",
                      )}
                    >
                      {isActive ? (
                        <span
                          aria-hidden="true"
                          className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-accent-line"
                        />
                      ) : null}
                      <Icon aria-hidden="true" className="size-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        ) : null}
      </nav>

      <p className="border-t border-sidebar-border px-5 py-4 text-[11px] text-sidebar-foreground/40">
        CAAT knowledge exams
      </p>
    </div>
  );
}
