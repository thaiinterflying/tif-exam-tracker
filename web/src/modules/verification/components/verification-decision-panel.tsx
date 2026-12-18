"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, RotateCcw, Undo2 } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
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

import { ALLOWED_SLIP_MIME_TYPES } from "@/modules/slips/constants";
import { uploadResultSlip, type UploadedSlip } from "@/modules/slips/upload-client";

type CorrectionOptions = {
  categories: {
    code: string;
    name: string;
    subjects: { id: string; code: string; name: string }[];
  }[];
  categoryCode: string;
  subjectId: string;
  attemptNo: number;
  hasSlip: boolean;
};

type AttemptSummary = {
  id: string;
  version: number;
  status: "awaiting_verification" | "verified" | "returned";
  examDate: string;
  result: "pass" | "fail";
  score: number | null;
};

function useRefreshOnSuccess(state: FormState, attemptId: string, isStudent = false): void {
  useEffect(() => {
    if (state.status === "success") {
      window.location.assign(
        isStudent ? "/my/progress?resubmitted=1" : `/verification/${attemptId}?updated=1`,
      );
    }
  }, [state.status, attemptId, isStudent]);
}

function Feedback({ state }: { state: FormState }) {
  if (state.status === "success") {
    return (
      <p role="status" className="text-sm text-success">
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
          <p className="mt-1 font-mono text-xs text-muted-foreground">Request {state.requestId}</p>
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
        <p className="text-xs text-muted-foreground">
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
            <p key={field} role="alert" className="text-xs text-destructive">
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
          <p className="text-xs text-destructive">{fieldError(state, "reason")}</p>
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
        className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-border bg-background px-4 text-sm font-medium hover:bg-muted"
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
          <p className="text-xs text-destructive">{fieldError(state, "reason")}</p>
        ) : null}
      </div>
      <Feedback state={state} />
      <div className="flex gap-2">
        <SubmitButton pendingLabel="Reopening...">Reopen result</SubmitButton>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="h-10 rounded-md border border-border bg-background px-4 text-sm font-medium hover:bg-muted"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export function ResubmitForm({
  attempt,
  correction,
  isStudent = false,
}: {
  attempt: AttemptSummary;
  correction: CorrectionOptions;
  isStudent?: boolean;
}): React.JSX.Element {
  const [state, action, isPending] = useActionState(resubmitAttemptAction, idleFormState);
  const [categoryCode, setCategoryCode] = useState(correction.categoryCode);
  const [subjectId, setSubjectId] = useState(correction.subjectId);
  const [upload, setUpload] = useState<UploadedSlip | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const subjects =
    correction.categories.find((category) => category.code === categoryCode)?.subjects ?? [];
  useRefreshOnSuccess(state, attempt.id, isStudent);
  async function replaceSlip(file: File): Promise<void> {
    setUpload(null);
    setUploadError(null);
    setProgress(0);
    try {
      setUpload(await uploadResultSlip(file, setProgress, isStudent ? attempt.id : undefined));
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "The upload could not be completed.");
      if (fileInput.current) fileInput.current.value = "";
    } finally {
      setProgress(null);
    }
  }

  const categoryError = fieldError(state, "categoryCode");
  const subjectError = fieldError(state, "subjectId");
  const attemptError = fieldError(state, "attemptNo");
  const slipError =
    uploadError ??
    (state.status === "error"
      ? Object.entries(state.fieldErrors ?? {}).find(([field]) =>
          field.startsWith("replacementSlip"),
        )?.[1][0]
      : undefined);
  const selectClass =
    "border-input bg-background h-10 w-full min-w-0 truncate rounded-md border px-3 text-sm";

  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="attemptId" value={attempt.id} />
      <input type="hidden" name="version" value={attempt.version} />

      {upload && (
        <>
          <input type="hidden" name="uploadPath" value={upload.path} />
          <input type="hidden" name="uploadFilename" value={upload.filename} />
          <input type="hidden" name="uploadMimeType" value={upload.mimeType} />
          <input type="hidden" name="uploadSize" value={upload.size} />
        </>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="grid min-w-0 gap-1.5">
          <Label htmlFor="correction-category">Corrected exam type</Label>
          <select
            id="correction-category"
            name="categoryCode"
            required
            value={categoryCode}
            className={selectClass}
            aria-invalid={Boolean(categoryError)}
            aria-describedby={categoryError ? "correction-category-error" : undefined}
            onChange={(event) => {
              setCategoryCode(event.target.value);
              setSubjectId(
                event.target.value === correction.categoryCode ? correction.subjectId : "",
              );
            }}
          >
            {correction.categories.map((category) => (
              <option key={category.code} value={category.code}>
                {category.code} — {category.name}
              </option>
            ))}
          </select>
          {categoryError && (
            <p id="correction-category-error" className="text-xs text-destructive">
              {categoryError}
            </p>
          )}
        </div>
        <div className="grid min-w-0 gap-1.5">
          <Label htmlFor="correction-subject">Corrected subject</Label>
          <select
            id="correction-subject"
            name="subjectId"
            required
            value={subjectId}
            className={selectClass}
            aria-invalid={Boolean(subjectError)}
            aria-describedby={subjectError ? "correction-subject-error" : undefined}
            onChange={(event) => setSubjectId(event.target.value)}
          >
            <option value="">Choose a subject</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.code} — {subject.name}
              </option>
            ))}
          </select>
          {subjectError && (
            <p id="correction-subject-error" className="text-xs text-destructive">
              {subjectError}
            </p>
          )}
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="correction-attempt">Corrected attempt number</Label>
          <Input
            id="correction-attempt"
            name="attemptNo"
            type="number"
            min={1}
            max={99}
            step={1}
            required
            defaultValue={correction.attemptNo}
            aria-invalid={Boolean(attemptError)}
            aria-describedby={attemptError ? "correction-attempt-error" : undefined}
          />
          {attemptError && (
            <p id="correction-attempt-error" className="text-xs text-destructive">
              {attemptError}
            </p>
          )}
        </div>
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
            <p className="text-xs text-destructive">{fieldError(state, "examDate")}</p>
          ) : null}
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="correction-result">Corrected result</Label>
          <select
            id="correction-result"
            name="result"
            defaultValue={attempt.result}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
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
            <p className="text-xs text-destructive">{fieldError(state, "score")}</p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="correction-note">Correction note{isStudent ? " (optional)" : ""}</Label>
        <Textarea
          id="correction-note"
          name="correctionNote"
          rows={3}
          required={!isStudent}
          maxLength={1000}
          aria-invalid={fieldError(state, "correctionNote") ? true : undefined}
          placeholder="Explain what was corrected. The previous values are kept in the revision history."
        />
        {fieldError(state, "correctionNote") ? (
          <p className="text-xs text-destructive">{fieldError(state, "correctionNote")}</p>
        ) : null}
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="correction-slip">
          Replace Result Slip{correction.hasSlip ? " (optional)" : " (required)"}
        </Label>
        <Input
          ref={fileInput}
          id="correction-slip"
          type="file"
          accept={ALLOWED_SLIP_MIME_TYPES.join(",")}
          aria-describedby={`correction-slip-hint${slipError ? " correction-slip-error" : ""}`}
          aria-invalid={Boolean(slipError)}
          disabled={progress !== null || isPending}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void replaceSlip(file);
            else setUpload(null);
          }}
        />
        <p id="correction-slip-hint" className="text-xs text-muted-foreground">
          PDF, PNG, JPEG, WebP or GIF up to 10 MiB.{" "}
          {correction.hasSlip
            ? "Leave blank to keep the current slip."
            : "A slip is required to resubmit."}
        </p>
        <p className="text-sm text-muted-foreground" role="status">
          {progress !== null
            ? `Uploading ${progress}%`
            : upload
              ? `${upload.filename} uploaded`
              : ""}
        </p>
        {(upload || uploadError) && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="justify-self-start"
            disabled={isPending}
            onClick={() => {
              if (fileInput.current) fileInput.current.value = "";
              setUpload(null);
              setUploadError(null);
            }}
          >
            Clear replacement
          </Button>
        )}
        {slipError && (
          <p id="correction-slip-error" role="alert" className="text-sm text-destructive">
            {slipError}
          </p>
        )}
      </div>
      <Feedback state={state} />

      <div
        className={
          isStudent
            ? "sticky bottom-0 flex flex-wrap gap-2 border-t border-border bg-card py-3"
            : undefined
        }
      >
        <SubmitButton
          pendingLabel="Resubmitting..."
          disabled={
            !subjectId ||
            progress !== null ||
            Boolean(uploadError) ||
            (!correction.hasSlip && !upload)
          }
        >
          Resubmit for verification
        </SubmitButton>
        {isStudent && (
          <Button variant="outline" asChild>
            <Link href="/my/progress">Cancel</Link>
          </Button>
        )}
      </div>
    </form>
  );
}

export function VerificationDecisionPanel({
  attempt,
  isAdmin,
  correction,
}: {
  attempt: AttemptSummary;
  isAdmin: boolean;
  correction: CorrectionOptions | null;
}) {
  return (
    <div className="grid gap-5">
      {attempt.status === "awaiting_verification" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <section
            aria-labelledby="approve-heading"
            className="grid gap-3 rounded-lg border border-border bg-card p-5"
          >
            <div>
              <h2 id="approve-heading" className="text-base font-semibold">
                Approve
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Confirms the slip and counts a pass as verified progress.
              </p>
            </div>
            <ApproveForm attempt={attempt} />
          </section>

          <section
            aria-labelledby="return-heading"
            className="grid gap-3 rounded-lg border border-border bg-card p-5"
          >
            <div>
              <h2 id="return-heading" className="text-base font-semibold">
                Return for correction
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Sends the record back with a reason. One in-app notification is created.
              </p>
            </div>
            <ReturnForm attempt={attempt} />
          </section>
        </div>
      ) : null}

      {attempt.status === "returned" && correction ? (
        <section className="grid gap-3 rounded-lg border border-border bg-card p-5">
          <div>
            <h2 className="text-base font-semibold">Correct and resubmit</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              The corrected result returns to the verification queue. The previous values and Result
              Slip are kept in the revision history.
            </p>
          </div>
          <ResubmitForm
            key={`${attempt.id}:${attempt.version}`}
            attempt={attempt}
            correction={correction}
          />
        </section>
      ) : null}

      {attempt.status === "verified" && isAdmin ? (
        <section className="grid gap-3 rounded-lg border border-border bg-card p-5">
          <div>
            <h2 className="text-base font-semibold">Administrator reopen</h2>
            <p className="mt-1 text-sm text-muted-foreground">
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
