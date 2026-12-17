import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function TableShell({
  caption,
  children,
  className,
}: {
  caption: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="region"
      aria-label={`${caption} table, scrollable`}
      tabIndex={0}
      className={cn("overflow-x-auto rounded-lg border", className)}
    >
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}
