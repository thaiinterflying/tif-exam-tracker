"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, ShieldCheck, UserPlus, UserX, Wand2 } from "lucide-react";

import { PasswordInput } from "@/components/app/password-input";
import { TemporaryPasswordPanel } from "@/components/app/temporary-password-panel";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/app/submit-button";
import { fieldError, idleFormState, type FormState } from "@/lib/form-state";
import { generatePassword } from "@/lib/password-generator";
import {
  changeAccountRoleAction,
  createAccountAction,
  resetAccountPasswordAction,
  setAccountActiveAction,
} from "@/modules/accounts/accounts.actions";

function useCloseOnSuccess(state: FormState, close: () => void): void {
  const router = useRouter();
  useEffect(() => {
    if (state.status === "success") {
      close();
      router.refresh();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.status]);
}

function useRefreshOnSuccess(state: FormState): void {
  const router = useRouter();
  useEffect(() => {
    if (state.status === "success") router.refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.status]);
}

function ErrorFeedback({ state }: { state: FormState }) {
  if (state.status !== "error") return null;
  return (
    <Alert variant="destructive">
      <AlertDescription>
        <p className="font-medium">{state.message}</p>
        {state.requestId ? (
          <p className="mt-1 font-mono text-xs text-muted-foreground">Request {state.requestId}</p>
        ) : null}
      </AlertDescription>
    </Alert>
  );
}

export function CreateAccountDialog() {
  const [open, setOpen] = useState(false);
  const [state, action, isPending] = useActionState(createAccountAction, idleFormState);
  useRefreshOnSuccess(state);
  const passwordRef = useRef<HTMLInputElement>(null);
  const [revealSignal, setRevealSignal] = useState(0);
  const [submittedPassword, setSubmittedPassword] = useState("");

  useEffect(() => {
    if (!open) setSubmittedPassword("");
  }, [open]);

  function generate() {
    const generated = generatePassword();
    if (passwordRef.current) passwordRef.current.value = generated;
    setRevealSignal((current) => current + 1);
  }

  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>
        <UserPlus aria-hidden="true" />
        Create account
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Create account</DialogTitle>
            <DialogDescription>
              The account holder must change this temporary password at first sign-in.
            </DialogDescription>
          </DialogHeader>
          {!isPending && state.status === "success" && submittedPassword ? (
            <>
              <TemporaryPasswordPanel title="Account created" password={submittedPassword} />
              <DialogFooter>
                <Button type="button" onClick={() => setOpen(false)}>
                  Done
                </Button>
              </DialogFooter>
            </>
          ) : (
            <form
              action={action}
              className="grid gap-4"
              onSubmit={(event) => {
                const data = new FormData(event.currentTarget);
                setSubmittedPassword(String(data.get("password") ?? ""));
              }}
            >
              <div className="grid gap-1.5">
                <Label htmlFor="account-name">Name</Label>
                <Input id="account-name" name="name" required maxLength={120} autoComplete="off" />
                {fieldError(state, "name") ? (
                  <p className="text-xs text-destructive">{fieldError(state, "name")}</p>
                ) : null}
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="account-email">Email</Label>
                <Input
                  id="account-email"
                  name="email"
                  type="email"
                  required
                  maxLength={254}
                  autoComplete="off"
                />
                {fieldError(state, "email") ? (
                  <p className="text-xs text-destructive">{fieldError(state, "email")}</p>
                ) : null}
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="account-role">Role</Label>
                <select
                  id="account-role"
                  name="role"
                  defaultValue="staff"
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="staff">Staff</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>
              <div className="grid gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="account-password">Temporary password</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1.5 px-2 text-xs"
                    aria-label="Generate temporary password"
                    onClick={generate}
                  >
                    <Wand2 aria-hidden="true" className="size-3.5" />
                    Generate
                  </Button>
                </div>
                <PasswordInput
                  ref={passwordRef}
                  id="account-password"
                  name="password"
                  revealSignal={revealSignal}
                  required
                  minLength={12}
                  maxLength={128}
                  autoComplete="new-password"
                />
                <p className="text-xs text-muted-foreground">
                  At least 12 characters. It must not equal the email or name.
                </p>
                {fieldError(state, "password") ? (
                  <p className="text-xs text-destructive">{fieldError(state, "password")}</p>
                ) : null}
              </div>
              <ErrorFeedback state={state} />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <SubmitButton pendingLabel="Creating...">Create account</SubmitButton>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function ResetPasswordDialog({
  userId,
  name,
  open,
  onClose,
}: {
  userId: string;
  name: string;
  open: boolean;
  onClose: () => void;
}) {
  const [state, action, isPending] = useActionState(resetAccountPasswordAction, idleFormState);
  useRefreshOnSuccess(state);
  const passwordRef = useRef<HTMLInputElement>(null);
  const [revealSignal, setRevealSignal] = useState(0);
  const [submittedPassword, setSubmittedPassword] = useState("");

  useEffect(() => {
    if (!open) setSubmittedPassword("");
  }, [open]);

  function generate() {
    const generated = generatePassword();
    if (passwordRef.current) passwordRef.current.value = generated;
    setRevealSignal((current) => current + 1);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? null : onClose())}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Reset password</DialogTitle>
          <DialogDescription>
            Set a temporary password for {name}. The account must change it at the next sign-in.
          </DialogDescription>
        </DialogHeader>
        {!isPending && state.status === "success" && submittedPassword ? (
          <>
            <TemporaryPasswordPanel title="Password reset" password={submittedPassword} />
            <DialogFooter>
              <Button type="button" onClick={onClose}>
                Done
              </Button>
            </DialogFooter>
          </>
        ) : (
          <form
            action={action}
            className="grid gap-4"
            onSubmit={(event) => {
              const data = new FormData(event.currentTarget);
              setSubmittedPassword(String(data.get("password") ?? ""));
            }}
          >
            <input type="hidden" name="userId" value={userId} />
            <div className="grid gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="reset-password">Temporary password</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1.5 px-2 text-xs"
                  aria-label="Generate temporary password"
                  onClick={generate}
                >
                  <Wand2 aria-hidden="true" className="size-3.5" />
                  Generate
                </Button>
              </div>
              <PasswordInput
                ref={passwordRef}
                id="reset-password"
                name="password"
                revealSignal={revealSignal}
                required
                minLength={12}
                maxLength={128}
                autoComplete="new-password"
              />
              <p className="text-xs text-muted-foreground">At least 12 characters.</p>
              {fieldError(state, "password") ? (
                <p className="text-xs text-destructive">{fieldError(state, "password")}</p>
              ) : null}
            </div>
            <ErrorFeedback state={state} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <SubmitButton pendingLabel="Resetting...">Reset password</SubmitButton>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function RoleDialog({
  userId,
  name,
  role,
  open,
  onClose,
}: {
  userId: string;
  name: string;
  role: "admin" | "staff";
  open: boolean;
  onClose: () => void;
}) {
  const [state, action] = useActionState(changeAccountRoleAction, idleFormState);
  useCloseOnSuccess(state, onClose);

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? null : onClose())}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>Change role</DialogTitle>
          <DialogDescription>
            Change the role for {name}. At least one active administrator must remain.
          </DialogDescription>
        </DialogHeader>
        <form action={action} className="grid gap-4">
          <input type="hidden" name="userId" value={userId} />
          <div className="grid gap-1.5">
            <Label htmlFor="role-select">Role</Label>
            <select
              id="role-select"
              name="role"
              defaultValue={role}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="staff">Staff</option>
              <option value="admin">Administrator</option>
            </select>
          </div>
          <ErrorFeedback state={state} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <SubmitButton pendingLabel="Saving...">Save role</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ActiveDialog({
  userId,
  name,
  active,
  open,
  onClose,
}: {
  userId: string;
  name: string;
  active: boolean;
  open: boolean;
  onClose: () => void;
}) {
  const [state, action] = useActionState(setAccountActiveAction, idleFormState);
  useCloseOnSuccess(state, onClose);

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? null : onClose())}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>{active ? "Deactivate account" : "Reactivate account"}</DialogTitle>
          <DialogDescription>
            {active
              ? `${name} will lose access on the next request. The account and its history remain.`
              : `${name} will be able to sign in again with the existing password.`}
          </DialogDescription>
        </DialogHeader>
        <form action={action} className="grid gap-4">
          <input type="hidden" name="userId" value={userId} />
          <input type="hidden" name="active" value={active ? "false" : "true"} />
          <ErrorFeedback state={state} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <SubmitButton pendingLabel="Working...">
              {active ? "Deactivate account" : "Reactivate account"}
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AccountRowActions({
  userId,
  name,
  role,
  active,
  isSelf,
}: {
  userId: string;
  name: string;
  role: "admin" | "staff" | "student";
  active: boolean;
  isSelf: boolean;
}) {
  const [dialog, setDialog] = useState<"reset" | "role" | "active" | null>(null);

  return (
    <div className="flex flex-wrap justify-end gap-1.5">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setDialog("reset")}
        aria-label={`Reset password for ${name}`}
      >
        <KeyRound aria-hidden="true" />
        Reset
      </Button>
      {role !== "student" && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setDialog("role")}
          disabled={isSelf}
          title={isSelf ? "You cannot change your own role." : undefined}
          aria-label={`Change role for ${name}`}
        >
          <ShieldCheck aria-hidden="true" />
          Role
        </Button>
      )}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setDialog("active")}
        disabled={isSelf}
        title={isSelf ? "You cannot deactivate your own account." : undefined}
        aria-label={`${active ? "Deactivate" : "Reactivate"} ${name}`}
      >
        <UserX aria-hidden="true" />
        {active ? "Deactivate" : "Reactivate"}
      </Button>

      <ResetPasswordDialog
        userId={userId}
        name={name}
        open={dialog === "reset"}
        onClose={() => setDialog(null)}
      />
      {role !== "student" && (
        <RoleDialog
          userId={userId}
          name={name}
          role={role}
          open={dialog === "role"}
          onClose={() => setDialog(null)}
        />
      )}
      <ActiveDialog
        userId={userId}
        name={name}
        active={active}
        open={dialog === "active"}
        onClose={() => setDialog(null)}
      />
    </div>
  );
}
