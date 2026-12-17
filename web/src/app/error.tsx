"use client";

import { ErrorState } from "@/components/app/error-state";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main
      id="main"
      className="bg-background text-foreground flex min-h-screen items-center justify-center px-4"
    >
      <ErrorState
        description="The request could not be completed. Try again or contact an administrator."
        requestId={error.digest}
        action={<Button onClick={reset}>Try again</Button>}
      />
    </main>
  );
}
