"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { fieldError, idleFormState } from "@/lib/form-state";
import { deleteSubmissionAction, restoreSubmissionAction } from "../deleted-submissions.actions";

export function SubmissionDeletionDialog(props: {
  attemptId: string;
  version: number;
  operation: "delete" | "restore";
}): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const isDeletion = props.operation === "delete";
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={isDeletion ? "destructive" : "outline"}>
          {isDeletion ? "Delete submission" : "Restore submission"}
        </Button>
      </DialogTrigger>
      {open && <SubmissionDeletionForm {...props} />}
    </Dialog>
  );
}

function SubmissionDeletionForm({
  attemptId,
  version,
  operation,
}: {
  attemptId: string;
  version: number;
  operation: "delete" | "restore";
}): React.JSX.Element {
  const isDeletion = operation === "delete";
  const [state, action, pending] = useActionState(
    isDeletion ? deleteSubmissionAction : restoreSubmissionAction,
    idleFormState,
  );
  const reasonId = useId();
  const reasonRef = useRef<HTMLTextAreaElement>(null);
  const reasonError = fieldError(state, "reason");

  useEffect(() => {
    if (state.status === "success") {
      window.location.assign(
        isDeletion ? "/deleted-submissions?deleted=1" : `/verification/${attemptId}?restored=1`,
      );
    } else if (reasonError) {
      reasonRef.current?.focus();
    }
  }, [state.status, reasonError, isDeletion, attemptId]);

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{isDeletion ? "Delete submission?" : "Restore submission?"}</DialogTitle>
        <DialogDescription>
          {isDeletion
            ? "This removes the submission from verification, progress and reports. Administrators can review its files and restore it later."
            : "This returns the submission to its previous status and includes it in your records and reports again."}
        </DialogDescription>
      </DialogHeader>
      <form action={action} className="grid gap-4">
        <input type="hidden" name="attemptId" value={attemptId} />
        <input type="hidden" name="version" value={version} />
        {isDeletion && (
          <div className="grid gap-2">
            <Label htmlFor={reasonId}>
              Reason for deletion <span aria-hidden="true">*</span>
            </Label>
            <Textarea
              ref={reasonRef}
              id={reasonId}
              name="reason"
              rows={3}
              required
              maxLength={1000}
              aria-invalid={Boolean(reasonError)}
              aria-describedby={`${reasonId}-hint${reasonError ? ` ${reasonId}-error` : ""}`}
            />
            <p id={`${reasonId}-hint`} className="text-xs text-muted-foreground">
              The reason is recorded in the audit log.
            </p>
            {reasonError && (
              <p id={`${reasonId}-error`} className="text-xs text-destructive">
                {reasonError}
              </p>
            )}
          </div>
        )}
        {state.status === "error" && (
          <p role="alert" className="text-sm text-destructive">
            {state.message}
          </p>
        )}
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={pending}>
              Cancel
            </Button>
          </DialogClose>
          <Button type="submit" variant={isDeletion ? "destructive" : "default"} disabled={pending}>
            {pending
              ? isDeletion
                ? "Deleting…"
                : "Restoring…"
              : isDeletion
                ? "Confirm deletion"
                : "Confirm restore"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
