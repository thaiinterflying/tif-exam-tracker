import type { Metadata } from "next";
import Link from "next/link";
import { ShieldX } from "lucide-react";

import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Access denied",
  robots: { index: false, follow: false },
};

// The CSP nonce is issued per request by middleware. A prerendered page keeps the
// build-time script tags without a nonce, so 'strict-dynamic' blocks every chunk and
// React never hydrates. Render this route per request.
export const dynamic = "force-dynamic";

export default function ForbiddenPage() {
  return (
    <main className="bg-background flex min-h-screen items-center justify-center px-6">
      <div className="max-w-md text-center">
        <span className="bg-destructive-surface text-destructive mx-auto flex size-12 items-center justify-center rounded-full">
          <ShieldX aria-hidden="true" className="size-6" />
        </span>
        <p className="text-muted-foreground mt-4 text-xs font-semibold tracking-[0.16em] uppercase">
          403
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Access denied</h1>
        <p className="text-muted-foreground mt-2 text-sm">
          Your account does not have permission to open this page. Return to your workspace or
          ask an administrator for access.
        </p>
        <Button asChild className="mt-6">
          <Link href="/dashboard">Back to dashboard</Link>
        </Button>
      </div>
    </main>
  );
}
