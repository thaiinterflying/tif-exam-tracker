"use client";

import { useEffect } from "react";

import { ErrorState } from "@/components/app/error-state";
import { Button } from "@/components/ui/button";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(
      JSON.stringify({
        level: "error",
        msg: "route.error",
        digest: error.digest ?? null,
        timestamp: new Date().toISOString(),
      }),
    );
  }, [error]);

  return (
    <ErrorState
      title="Something went wrong"
      description="The request could not be completed. Try again or contact an administrator."
      requestId={error.digest}
      action={
        <Button type="button" onClick={reset}>
          Try again
        </Button>
      }
    />
  );
}
