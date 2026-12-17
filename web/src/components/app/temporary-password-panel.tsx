"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

/**
 * Shown after an administrator issues a temporary password. The value exists only in this
 * browser session, so the dialog must not close before the administrator can copy it.
 */
export function TemporaryPasswordPanel({ title, password }: { title: string; password: string }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copyToClipboard() {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      setFailed(false);
    } catch {
      setCopied(false);
      setFailed(true);
    }
  }

  return (
    <div className="grid gap-4">
      <div
        role="status"
        className="rounded-md border border-success-border bg-success-surface px-4 py-3 text-sm text-success"
      >
        <p className="font-medium">{title}</p>
        <p className="mt-1">
          Copy this temporary password now. It will not be shown again after you close this dialog.
        </p>
      </div>

      <div className="grid gap-1.5">
        <p className="text-sm font-medium">Temporary password</p>
        <div className="flex items-stretch gap-2">
          <code className="flex h-10 min-w-0 flex-1 items-center overflow-x-auto rounded-md border border-input bg-surface-subtle px-3 font-mono text-sm">
            {password}
          </code>
          <Button type="button" variant="outline" onClick={copyToClipboard}>
            {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
        {failed ? (
          <p role="alert" className="text-xs text-destructive">
            The password could not be copied automatically. Select it and copy it manually.
          </p>
        ) : null}
        <span aria-live="polite" className="sr-only">
          {copied ? "Temporary password copied." : ""}
        </span>
      </div>

      <p className="text-xs text-muted-foreground">
        The account holder must choose a new password at their first sign-in.
      </p>
    </div>
  );
}
