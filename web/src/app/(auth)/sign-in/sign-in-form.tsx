"use client";

import { ArrowRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { useActionState, useEffect, useId, useRef, useState } from "react";

import { SubmitButton } from "@/components/app/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signInAction, type SignInState } from "@/modules/auth/actions";

const initialState: SignInState = {};

export function SignInForm({
  callbackUrl,
  audience = "staff",
}: {
  callbackUrl: string;
  audience?: "staff" | "student";
}) {
  const [state, formAction] = useActionState(signInAction, initialState);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const emailId = useId();
  const passwordId = useId();
  const errorId = `${emailId}-error`;
  const errorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (state.error) {
      errorRef.current?.focus();
    }
  }, [state.error]);

  return (
    <form action={formAction} className="mt-6 grid gap-4" noValidate>
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <input type="hidden" name="audience" value={audience} />

      {state.error ? (
        <p
          ref={errorRef}
          id={errorId}
          role="alert"
          tabIndex={-1}
          className="rounded-lg border border-destructive-border bg-destructive-surface px-3.5 py-2.5 text-sm text-destructive outline-none"
        >
          {state.error}
        </p>
      ) : null}

      <div className="grid gap-1.5">
        <Label htmlFor={emailId} className="text-[13px] font-semibold">
          Email
        </Label>
        <div className="relative">
          <Mail
            aria-hidden="true"
            strokeWidth={1.8}
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id={emailId}
            name="email"
            type="email"
            autoComplete="username"
            inputMode="email"
            required
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={state.error ? true : undefined}
            aria-describedby={state.error ? errorId : undefined}
            placeholder={audience === "student" ? "Student email" : "name@tif.ac.th"}
            className="h-12 rounded-lg pl-11 text-[15px]"
          />
        </div>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor={passwordId} className="text-[13px] font-semibold">
          Password
        </Label>
        <div className="relative">
          <Lock
            aria-hidden="true"
            strokeWidth={1.8}
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id={passwordId}
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            maxLength={128}
            aria-invalid={state.error ? true : undefined}
            aria-describedby={state.error ? errorId : undefined}
            placeholder="Enter your password"
            className="h-12 rounded-lg pr-12 pl-11 text-[15px]"
          />
          <button
            type="button"
            className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            onClick={() => setShowPassword((current) => !current)}
          >
            {showPassword ? (
              <EyeOff aria-hidden="true" className="size-4" />
            ) : (
              <Eye aria-hidden="true" className="size-4" />
            )}
          </button>
        </div>
      </div>

      <SubmitButton
        pendingLabel="Signing in..."
        className="mt-1 h-12 w-full gap-2 rounded-lg bg-primary text-[15px] font-semibold text-primary-foreground hover:bg-primary-hover"
      >
        <span>Sign in</span>
        <ArrowRight aria-hidden="true" className="size-4" />
      </SubmitButton>
    </form>
  );
}
