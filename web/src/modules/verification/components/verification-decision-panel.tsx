"use client";

import { useActionState, useEffect, useState } from "react";
import { CheckCircle2, RotateCcw, Undo2 } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/app/submit-button";
import { fieldError, idleFormState, type FormState } from "@/lib/form-state";
import { todayInBangkok } from "@/lib/dates";
import {
  approveAttemptAction,
  reopenAttemptAction,
  resubmitAttemptAction,
  returnAttemptAction,
} from "@/modules/attempts/attempts.actions";

type AttemptSummary = {
  id: string;
  version: number;
  status: "awaiting_verification" | "verified" | "returned";
  examDate: string;
  result: "pass" | "fail";
  score: number | null;
};

function useRefreshOnSuccess(state: FormState, attemptId: string): void {
  useEffect(() => {
    if (state.status === "success") {
      window.location.assign(`/verification/${attemptId}?updated=1`);
    }
  }, [state.status, attemptId]);
}

function Feedback({ state }: { state: FormState }) {
  if (state.status === "success") {
    return (
      <p role="status" className="text-success text-sm">
        Decision recorded.
      </p>
    );
  }

  if (state.status !== "error") return null;

  return (
    <Alert variant="destructive">
      <AlertDescription>
        <p className="font-medium">{state.message}</p>
        {state.requestId ? (
          <p className="text-muted-foreground mt-1 font-mono text-xs">Request {state.requestId}</p>
        ) : null}
      </AlertDescription>
    </Alert>
  );
}

function ApproveForm({ attempt }: { attempt: AttemptSummary }) {
  const [state, action] = useActionState(approveAttemptAction, idleFormState);
  useRefreshOnSuccess(state, attempt.id);

  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="attemptId" value={attempt.id} />
      <input type="hidden" name="version" value={attempt.version} />

      <fieldset className="grid gap-3">
        <legend className="text-sm font-medium">Document checks</legend>
        <p className="text-muted-foreground text-xs">
          All three checks are required before the result is approved.
        </p>

        <div className="grid gap-2">
          {[
            { name: "checkIdentity", label: "The slip belongs to the recorded student" },
            { name: "checkSubjectDate", label: "The subject and exam date match the slip" },
            { name: "checkResult", label: "The recorded result matches the slip" },
          ].map((item) => (
            <div key={item.name} className="flex items-start gap-2">
              <Checkbox id={item.name} name={item.name} />
              <Label htmlFor={item.name} className="leading-5 font-normal">
                {item.label}
              </Label>
            </div>
          ))}
        </div>

        {["checkIdentity", "checkSubjectDate", "checkResult"].map((field) =>
          fieldError(state, field) ? (
            <p key={field} role="alert" className="text-destructive text-xs">
              {fieldError(state, field)}
            </p>
          ) : null,
        )}
      </fieldset>

      <Feedback state={state} />

      <SubmitButton pendingLabel="Approving...">
        <CheckCircle2 aria-hidden="true" />
        Approve result
      </SubmitButton>
    </form>
  );
}

function ReturnForm({ attempt }: { attempt: AttemptSummary }) {
  const [state, action] = useActionState(returnAttemptAction, idleFormState);
  useRefreshOnSuccess(state, attempt.id);

  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="attemptId" value={attempt.id} />
      <input type="hidden" name="version" value={attempt.version} />

      <div className="grid gap-1.5">
        <Label htmlFor="return-reason">Reason for return</Label>
        <Textarea
          id="return-reason"
          name="reason"
          rows={3}
          required
          maxLength={500}
          aria-invalid={fieldError(state, "reason") ? true : undefined}
          placeholder="Tell the student exactly what needs correcting."
        />
        {fieldError(state, "reason") ? (
          <p className="text-destructive text-xs">{fieldError(state, "reason")}</p>
        ) : null}
      </div>

      <Feedback state={state} />

      <SubmitButton pendingLabel="Returning...">
        <Undo2 aria-hidden="true" />
        Return for correction
      </SubmitButton>
    </form>
  );
}

function ReopenForm({ attempt }: { attempt: AttemptSummary }) {
  const [state, action] = useActionState(reopenAttemptAction, idleFormState);
  const [open, setOpen] = useState(false);
  useRefreshOnSuccess(state, attempt.id);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="border-border bg-background hover:bg-muted inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium"
      >
        <RotateCcw aria-hidden="true" className="size-4" />
        Reopen verified result
      </button>
    );
  }

  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="attemptId" value={attempt.id} />
      <input type="hidden" name="version" value={attempt.version} />
      <div className="grid gap-1.5">
        <Label htmlFor="reopen-reason">Reason for reopening</Label>
        <Textarea
          id="reopen-reason"
          name="reason"
          rows={3}
          required
          maxLength={500}
          aria-invalid={fieldError(state, "reason") ? true : undefined}
        />
        {fieldError(state, "reason") ? (
          <p className="text-destructive text-xs">{fieldError(state, "reason")}</p>
        ) : null}
      </div>
      <Feedback state={state} />
      <div className="flex gap-2">
        <SubmitButton pendingLabel="Reopening...">Reopen result</SubmitButton>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="border-border bg-background hover:bg-muted h-10 rounded-md border px-4 text-sm font-medium"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

function ResubmitForm({ attempt }: { attempt: AttemptSummary }) {
  const [state, action] = useActionState(resubmitAttemptAction, idleFormState);
  useRefreshOnSuccess(state, attempt.id);

  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="attemptId" value={attempt.id} />
      <input type="hidden" name="version" value={attempt.version} />

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="grid gap-1.5">
          <Label htmlFor="correction-date">Corrected exam date</Label>
          <Input
            id="correction-date"
            name="examDate"
            type="date"
            required
            max={todayInBangkok()}
            defaultValue={attempt.examDate}
            aria-invalid={fieldError(state, "examDate") ? true : undefined}
          />
          {fieldError(state, "examDate") ? (
            <p className="text-destructive text-xs">{fieldError(state, "examDate")}</p>
          ) : null}
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="correction-result">Corrected result</Label>
          <select
            id="correction-result"
            name="result"
            defaultValue={attempt.result}
            className="border-input bg-background h-10 rounded-md border px-3 text-sm"
          >
            <option value="pass">Pass</option>
            <option value="fail">Fail</option>
          </select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="correction-score">Corrected score (%)</Label>
          <Input
            id="correction-score"
            name="score"
            type="number"
            min={0}
            max={100}
            step="0.01"
            defaultValue={attempt.score ?? ""}
            aria-invalid={fieldError(state, "score") ? true : undefined}
          />
          {fieldError(state, "score") ? (
            <p className="text-destructive text-xs">{fieldError(state, "score")}</p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="correction-note">Correction note</Label>
        <Textarea
          id="correction-note"
          name="correctionNote"
          rows={3}
          required
          maxLength={1000}
          aria-invalid={fieldError(state, "correctionNote") ? true : undefined}
          placeholder="Explain what was corrected. The previous values are kept in the revision history."
        />
        {fieldError(state, "correctionNote") ? (
          <p className="text-destructive text-xs">{fieldError(state, "correctionNote")}</p>
        ) : null}
      </div>

      <Feedback state={state} />

      <SubmitButton pendingLabel="Resubmitting...">Resubmit for verification</SubmitButton>
    </form>
  );
}

export function VerificationDecisionPanel({
  attempt,
  isAdmin,
}: {
  attempt: AttemptSummary;
  isAdmin: boolean;
}) {
  return (
    <div className="grid gap-5">
      {attempt.status === "awaiting_verification" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <section aria-labelledby="approve-heading" className="border-border bg-card grid gap-3 rounded-lg border p-5">
            <div>
              <h2 id="approve-heading" className="text-base font-semibold">
                Approve
              </h2>
              <p className="text-muted-foreground mt-1 text-sm">
                Confirms the slip and counts a pass as verified progress.
              </p>
            </div>
            <ApproveForm attempt={attempt} />
          </section>

          <section aria-labelledby="return-heading" className="border-border bg-card grid gap-3 rounded-lg border p-5">
            <div>
              <h2 id="return-heading" className="text-base font-semibold">
                Return for correction
              </h2>
              <p className="text-muted-foreground mt-1 text-sm">
                Sends the record back with a reason. One in-app notification is created.
              </p>
            </div>
            <ReturnForm attempt={attempt} />
          </section>
        </div>
      ) : null}

      {attempt.status === "returned" ? (
        <section className="border-border bg-card grid gap-3 rounded-lg border p-5">
          <div>
            <h2 className="text-base font-semibold">Correct and resubmit</h2>
            <p className="text-muted-foreground mt-1 text-sm">
              Staff may correct a returned record in Phase 1. The previous values and slip
              reference are kept as a revision.
            </p>
          </div>
          <ResubmitForm attempt={attempt} />
        </section>
      ) : null}

      {attempt.status === "verified" && isAdmin ? (
        <section className="border-border bg-card grid gap-3 rounded-lg border p-5">
          <div>
            <h2 className="text-base font-semibold">Administrator reopen</h2>
            <p className="text-muted-foreground mt-1 text-sm">
              Returns a verified record to the queue. The verified state is preserved in the
              revision history.
            </p>
          </div>
          <ReopenForm attempt={attempt} />
        </section>
      ) : null}
    </div>
  );
}
