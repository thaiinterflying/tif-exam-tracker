"use client";

import { useState, useTransition } from "react";
import { ExternalLink, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getSlipUrlAction } from "@/modules/slips/slips.actions";

export function SlipLinkButton({
  attemptId,
  revisionId,
  label = "Open result slip",
}: {
  attemptId: string;
  revisionId?: string;
  label?: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="grid gap-1">
      <Button
        type="button"
        variant="outline"
        disabled={isPending}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            const result = await getSlipUrlAction(attemptId, revisionId);
            if (result.ok) {
              window.open(result.data.url, "_blank", "noopener,noreferrer");
            } else {
              setError(result.error.message);
            }
          });
        }}
      >
        {isPending ? (
          <Loader2 aria-hidden="true" className="animate-spin" />
        ) : (
          <ExternalLink aria-hidden="true" />
        )}
        {isPending ? "Preparing link..." : label}
      </Button>
      {error ? (
        <p role="alert" className="text-destructive text-xs">
          {error}
        </p>
      ) : null}
    </div>
  );
}
