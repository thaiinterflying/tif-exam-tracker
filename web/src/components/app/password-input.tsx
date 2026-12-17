"use client";

import type { ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type PasswordInputProps = Omit<ComponentProps<"input">, "type"> & {
  /** Increment to reveal the field, for example after generating a password. */
  revealSignal?: number;
};

/**
 * Password field with a show/hide control. The input keeps its `name` and `id`, so the
 * surrounding form and label work unchanged. Increment `revealSignal` after generating a
 * password to show the value without an extra click; mounting with a signal already set
 * does not force the field open.
 */
export function PasswordInput({ id, className, revealSignal, ...props }: PasswordInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [visible, setVisible] = useState(false);
  const lastRevealSignal = useRef(revealSignal ?? 0);

  useEffect(() => {
    const signal = revealSignal ?? 0;
    if (signal > 0 && signal !== lastRevealSignal.current) setVisible(true);
    lastRevealSignal.current = signal;
  }, [revealSignal]);

  return (
    <div className="relative">
      <Input
        {...props}
        id={inputId}
        type={visible ? "text" : "password"}
        className={cn("pr-11", className)}
      />
      <button
        type="button"
        className="absolute top-1/2 right-1.5 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        aria-controls={inputId}
        onClick={() => setVisible((current) => !current)}
      >
        {visible ? (
          <EyeOff aria-hidden="true" className="size-4" />
        ) : (
          <Eye aria-hidden="true" className="size-4" />
        )}
      </button>
    </div>
  );
}
