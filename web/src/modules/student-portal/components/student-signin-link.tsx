"use client";

import Link from "next/link";
import { Check, Copy, LogIn } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

export function StudentSignInLink() {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copyLink() {
    try {
      const url = new URL("/student/sign-in", window.location.origin).toString();
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button asChild className="w-full sm:w-auto">
        <Link href="/student/sign-in">
          <LogIn aria-hidden="true" />
          Open student sign-in
        </Link>
      </Button>
      <Button type="button" variant="outline" onClick={copyLink} className="w-full sm:w-auto">
        {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        {copied ? "Copied" : "Copy link"}
      </Button>
      <span aria-live="polite" className="sr-only">
        {copied ? "Student sign-in link copied." : ""}
      </span>
    </div>
  );
}
