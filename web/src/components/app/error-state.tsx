import { TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

export function ErrorState({
  title = "Something went wrong",
  description = "The request could not be completed. Try again.",
  requestId,
  action,
}: {
  title?: string;
  description?: string;
  requestId?: string;
  action?: ReactNode;
}) {
  return (
    <div role="alert" className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
      <span className="bg-destructive-surface text-destructive flex size-12 items-center justify-center rounded-full">
        <TriangleAlert aria-hidden="true" className="size-6" />
      </span>
      <div>
        <p className="text-base font-semibold">{title}</p>
        <p className="text-muted-foreground mt-1 max-w-md text-sm">{description}</p>
        {requestId ? (
          <p className="text-muted-foreground mt-2 font-mono text-xs">Request {requestId}</p>
        ) : null}
      </div>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}
