"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Power, UserPlus, Wand2 } from "lucide-react";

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
  createStudentAccountAction,
  resetStudentAccountPasswordAction,
  setStudentAccountActiveAction,
} from "../portal.actions";

export type PortalAccountView = {
  id: string;
  email: string;
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
};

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

function CreatePortalAccountDialog({
  studentNumber,
  studentEmail,
  open,
  onClose,
}: {
  studentNumber: string;
  studentEmail: string;
  open: boolean;
  onClose: () => void;
}) {
  const [state, action, isPending] = useActionState(createStudentAccountAction, idleFormState);
  useRefreshOnSuccess(state);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);
  const [revealSignal, setRevealSignal] = useState(0);
  const [submittedPassword, setSubmittedPassword] = useState("");

  useEffect(() => {
    if (!open) setSubmittedPassword("");
  }, [open]);

  function generate() {
    const generated = generatePassword();
    if (passwordRef.current) passwordRef.current.value = generated;
    if (confirmRef.current) confirmRef.current.value = generated;
    setRevealSignal((current) => current + 1);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? null : onClose())}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Create portal account</DialogTitle>
          <DialogDescription>
            The student signs in with this email and temporary password, then must choose a new
            password at first sign-in.
          </DialogDescription>
        </DialogHeader>
        {!isPending && state.status === "success" && submittedPassword ? (
          <>
            <TemporaryPasswordPanel title="Portal account created" password={submittedPassword} />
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
            <input type="hidden" name="studentNumber" value={studentNumber} />
            <div className="grid gap-1.5">
              <Label htmlFor="portal-email">Email</Label>
              <Input
                id="portal-email"
                name="email"
                type="email"
                required
                maxLength={254}
                defaultValue={studentEmail}
                autoComplete="off"
              />
              {fieldError(state, "email") ? (
                <p className="text-xs text-destructive">{fieldError(state, "email")}</p>
              ) : null}
            </div>
            <div className="grid gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="portal-password">Temporary password</Label>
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
                id="portal-password"
                name="password"
                revealSignal={revealSignal}
                required
                minLength={12}
                maxLength={128}
                autoComplete="new-password"
              />
              <p className="text-xs text-muted-foreground">
                At least 12 characters. It must not equal the email address.
              </p>
              {fieldError(state, "password") ? (
                <p className="text-xs text-destructive">{fieldError(state, "password")}</p>
              ) : null}
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="portal-password-confirm">Confirm temporary password</Label>
              <PasswordInput
                ref={confirmRef}
                id="portal-password-confirm"
                name="confirmPassword"
                revealSignal={revealSignal}
                required
                minLength={12}
                maxLength={128}
                autoComplete="new-password"
              />
              {fieldError(state, "confirmPassword") ? (
                <p className="text-xs text-destructive">{fieldError(state, "confirmPassword")}</p>
              ) : null}
            </div>
            <ErrorFeedback state={state} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <SubmitButton pendingLabel="Creating...">Create portal account</SubmitButton>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ResetPortalPasswordDialog({
  userId,
  studentNumber,
  studentName,
  open,
  onClose,
}: {
  userId: string;
  studentNumber: string;
  studentName: string;
  open: boolean;
  onClose: () => void;
}) {
  const [state, action, isPending] = useActionState(
    resetStudentAccountPasswordAction,
    idleFormState,
  );
  useRefreshOnSuccess(state);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);
  const [revealSignal, setRevealSignal] = useState(0);
  const [submittedPassword, setSubmittedPassword] = useState("");

  useEffect(() => {
    if (!open) setSubmittedPassword("");
  }, [open]);

  function generate() {
    const generated = generatePassword();
    if (passwordRef.current) passwordRef.current.value = generated;
    if (confirmRef.current) confirmRef.current.value = generated;
    setRevealSignal((current) => current + 1);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? null : onClose())}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Reset portal password</DialogTitle>
          <DialogDescription>
            Set a temporary password for {studentName}. The student must change it at the next
            sign-in.
          </DialogDescription>
        </DialogHeader>
        {!isPending && state.status === "success" && submittedPassword ? (
          <>
            <TemporaryPasswordPanel title="Portal password reset" password={submittedPassword} />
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
            <input type="hidden" name="studentNumber" value={studentNumber} />
            <div className="grid gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="portal-reset-password">Temporary password</Label>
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
                id="portal-reset-password"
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
            <div className="grid gap-1.5">
              <Label htmlFor="portal-reset-confirm">Confirm temporary password</Label>
              <PasswordInput
                ref={confirmRef}
                id="portal-reset-confirm"
                name="confirmPassword"
                revealSignal={revealSignal}
                required
                minLength={12}
                maxLength={128}
                autoComplete="new-password"
              />
              {fieldError(state, "confirmPassword") ? (
                <p className="text-xs text-destructive">{fieldError(state, "confirmPassword")}</p>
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

function PortalAccountActiveDialog({
  userId,
  studentNumber,
  studentName,
  active,
  open,
  onClose,
}: {
  userId: string;
  studentNumber: string;
  studentName: string;
  active: boolean;
  open: boolean;
  onClose: () => void;
}) {
  const [state, action] = useActionState(setStudentAccountActiveAction, idleFormState);
  useCloseOnSuccess(state, onClose);

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? null : onClose())}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>
            {active ? "Deactivate portal account" : "Reactivate portal account"}
          </DialogTitle>
          <DialogDescription>
            {active
              ? `${studentName} will lose student portal access on the next request. The account and its history remain.`
              : `${studentName} will be able to sign in again with the existing password.`}
          </DialogDescription>
        </DialogHeader>
        <form action={action} className="grid gap-4">
          <input type="hidden" name="userId" value={userId} />
          <input type="hidden" name="studentNumber" value={studentNumber} />
          <input type="hidden" name="active" value={active ? "false" : "true"} />
          <ErrorFeedback state={state} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <SubmitButton pendingLabel="Working..." variant={active ? "destructive" : "default"}>
              {active ? "Deactivate access" : "Reactivate access"}
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function StudentAccountActions({
  studentNumber,
  studentName,
  studentEmail,
  account,
  studentActive,
}: {
  studentNumber: string;
  studentName: string;
  studentEmail: string;
  account: PortalAccountView | null;
  studentActive: boolean;
}) {
  const [dialog, setDialog] = useState<"create" | "reset" | "active" | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  return (
    <div className="flex flex-wrap gap-2" data-hydrated={hydrated ? "true" : "false"}>
      {account ? (
        <>
          <Button type="button" variant="outline" onClick={() => setDialog("reset")}>
            <KeyRound aria-hidden="true" />
            Reset password
          </Button>
          <Button
            type="button"
            variant={account.isActive ? "outline" : "default"}
            onClick={() => setDialog("active")}
          >
            <Power aria-hidden="true" />
            {account.isActive ? "Deactivate access" : "Reactivate access"}
          </Button>
        </>
      ) : (
        <Button
          type="button"
          onClick={() => setDialog("create")}
          disabled={!studentActive}
          title={
            studentActive ? undefined : "Restore the student before creating a portal account."
          }
        >
          <UserPlus aria-hidden="true" />
          Create portal account
        </Button>
      )}

      <CreatePortalAccountDialog
        studentNumber={studentNumber}
        studentEmail={studentEmail}
        open={dialog === "create"}
        onClose={() => setDialog(null)}
      />
      {account ? (
        <>
          <ResetPortalPasswordDialog
            userId={account.id}
            studentNumber={studentNumber}
            studentName={studentName}
            open={dialog === "reset"}
            onClose={() => setDialog(null)}
          />
          <PortalAccountActiveDialog
            userId={account.id}
            studentNumber={studentNumber}
            studentName={studentName}
            active={account.isActive}
            open={dialog === "active"}
            onClose={() => setDialog(null)}
          />
        </>
      ) : null}
    </div>
  );
}
