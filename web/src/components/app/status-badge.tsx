import { Archive, Check, Clock, RotateCcw } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type AttemptStatus = "awaiting_verification" | "verified" | "returned";
export type StudentStatus = "active" | "archived";

type Status = AttemptStatus | StudentStatus;

const config: Record<Status, { label: string; icon: typeof Check; className: string }> = {
  awaiting_verification: {
    label: "Awaiting verification",
    icon: Clock,
    className: "border-warning-border bg-warning-surface text-warning",
  },
  verified: {
    label: "Verified",
    icon: Check,
    className: "border-success-border bg-success-surface text-success",
  },
  returned: {
    label: "Returned",
    icon: RotateCcw,
    className: "border-destructive-border bg-destructive-surface text-destructive",
  },
  active: {
    label: "Active",
    icon: Check,
    className: "border-success-border bg-success-surface text-success",
  },
  archived: {
    label: "Archived",
    icon: Archive,
    className: "border-border bg-surface-sunken text-muted-foreground",
  },
};

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  const item = config[status];
  const Icon = item.icon;

  return (
    <Badge variant="outline" className={cn(item.className, className)}>
      <Icon aria-hidden="true" />
      {item.label}
    </Badge>
  );
}
