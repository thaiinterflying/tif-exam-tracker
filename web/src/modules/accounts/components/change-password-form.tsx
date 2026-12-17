"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";

import { PasswordInput } from "@/components/app/password-input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/app/submit-button";
import { fieldError, idleFormState } from "@/lib/form-state";
import { changeOwnPasswordAction } from "@/modules/accounts/accounts.actions";

export function ChangePasswordForm({ forced }: { forced: boolean }) {
  const [state, action] = useActionState(changeOwnPasswordAction, idleFormState);
  const router = useRouter();

  useEffect(() => {
    if (state.status === "success") router.refresh();
  }, [state.status, router]);

  return (
    <form action={action} className="grid gap-4" noValidate>
      {state.status === "success" ? (
        <div
          role="status"
          className="border-success-border bg-success-surface text-success rounded-md border px-3 py-2 text-sm"
        >
          Password changed. {forced ? "Full access is now available." : ""}
        </div>
      ) : null}

      {state.status === "error" ? (
        <Alert variant="destructive">
          <AlertDescription>
            <p className="font-medium">{state.message}</p>
            {state.requestId ? (
              <p className="text-muted-foreground mt-1 font-mono text-xs">
                Request {state.requestId}
              </p>
            ) : null}
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-1.5">
        <Label htmlFor="currentPassword">Current password</Label>
        <PasswordInput
          id="currentPassword"
          name="currentPassword"
          required
          autoComplete="current-password"
          aria-invalid={fieldError(state, "currentPassword") ? true : undefined}
        />
        {fieldError(state, "currentPassword") ? (
          <p className="text-destructive text-xs">{fieldError(state, "currentPassword")}</p>
        ) : null}
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="newPassword">New password</Label>
        <PasswordInput
          id="newPassword"
          name="newPassword"
          required
          minLength={12}
          maxLength={128}
          autoComplete="new-password"
          aria-invalid={fieldError(state, "newPassword") ? true : undefined}
          aria-describedby="password-policy"
        />
        <p id="password-policy" className="text-muted-foreground text-xs">
          At least 12 characters. It must not equal your email or name.
        </p>
        {fieldError(state, "newPassword") ? (
          <p className="text-destructive text-xs">{fieldError(state, "newPassword")}</p>
        ) : null}
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="confirmPassword">Confirm new password</Label>
        <PasswordInput
          id="confirmPassword"
          name="confirmPassword"
          required
          minLength={12}
          maxLength={128}
          autoComplete="new-password"
          aria-invalid={fieldError(state, "confirmPassword") ? true : undefined}
        />
        {fieldError(state, "confirmPassword") ? (
          <p className="text-destructive text-xs">{fieldError(state, "confirmPassword")}</p>
        ) : null}
      </div>

      <SubmitButton pendingLabel="Changing password...">Change password</SubmitButton>
    </form>
  );
}
