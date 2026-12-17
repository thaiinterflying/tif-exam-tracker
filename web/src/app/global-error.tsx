"use client";

import "./globals.css";

import { ErrorState } from "@/components/app/error-state";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <main className="bg-background text-foreground flex min-h-screen items-center justify-center px-4">
          <ErrorState
            description="The application could not render this page. Try again or contact an administrator."
            requestId={error.digest}
            action={<Button onClick={reset}>Try again</Button>}
          />
        </main>
      </body>
    </html>
  );
}
