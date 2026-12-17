import { Check, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function ResultBadge({
  result,
  score,
  className,
}: {
  result: "pass" | "fail" | "Pass" | "Fail";
  score?: number | string | null;
  className?: string;
}) {
  const isPass = result === "pass" || result === "Pass";
  const Icon = isPass ? Check : X;
  const label = isPass ? "Pass" : "Fail";
  const suffix = score === null || score === undefined || score === "" ? "" : ` · ${score}%`;

  return (
    <Badge
      variant="outline"
      className={cn(
        isPass
          ? "border-success-border bg-success-surface text-success"
          : "border-destructive-border bg-destructive-surface text-destructive",
        className,
      )}
    >
      <Icon aria-hidden="true" />
      {label}
      {suffix}
    </Badge>
  );
}
