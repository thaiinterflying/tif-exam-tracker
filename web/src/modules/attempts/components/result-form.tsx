"use client";

import { useActionState, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { FileCheck2, Upload } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/app/submit-button";
import { fieldError, idleFormState } from "@/lib/form-state";
import { formatDateDisplay, todayInBangkok } from "@/lib/dates";
import {
  getStudentAttemptContextAction,
  createAttemptAction,
  createOwnAttemptAction,
} from "@/modules/attempts/attempts.actions";
import type { StudentAttemptContext } from "@/modules/attempts/attempts.service";
import { ALLOWED_SLIP_MIME_TYPES, MAX_SLIP_BYTES } from "@/modules/slips/constants";

type UploadResult = {
  path: string;
  filename: string;
  mimeType: string;
  size: number;
};

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MiB`;
  return `${Math.ceil(bytes / 1024)} KiB`;
}

export function ResultForm({
  students = [],
  initialStudentNumber,
  mode = "staff",
  initialContext,
}: {
  students?: { studentNumber: string; fullName: string }[];
  initialStudentNumber?: string;
  mode?: "staff" | "student";
  initialContext?: StudentAttemptContext;
}) {
  const isStudentMode = mode === "student";
  const [state, formAction] = useActionState(
    isStudentMode ? createOwnAttemptAction : createAttemptAction,
    idleFormState,
  );
  const initialCategory = initialContext?.categories[0];
  const initialSubject = initialCategory?.subjects[0];
  const [studentNumber, setStudentNumber] = useState(
    initialStudentNumber ?? initialContext?.student.studentNumber ?? "",
  );
  const [context, setContext] = useState<StudentAttemptContext | null>(initialContext ?? null);
  const [contextError, setContextError] = useState<string | null>(null);
  const [categoryCode, setCategoryCode] = useState(initialCategory?.code ?? "");
  const [subjectId, setSubjectId] = useState(initialSubject?.id ?? "");
  const [attemptNo, setAttemptNo] = useState(
    initialSubject?.nextAttemptNo ? String(initialSubject.nextAttemptNo) : "",
  );
  const [upload, setUpload] = useState<UploadResult | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isLoading, startLoading] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    formRef.current?.setAttribute("data-hydrated", "true");
  }, []);

  useEffect(() => {
    if (state.status !== "success") return;

    if (isStudentMode) {
      window.location.assign("/my/progress?submitted=1");
      return;
    }

    const data = state.data;
    if (
      typeof data === "object" &&
      data !== null &&
      "studentNumber" in data &&
      typeof (data as { studentNumber?: unknown }).studentNumber === "string"
    ) {
      const number = (data as { studentNumber: string }).studentNumber;
      window.location.assign(`/students/${encodeURIComponent(number)}?submitted=1`);
    }
  }, [state.status, state.data, isStudentMode]);

  const category = useMemo(
    () => context?.categories.find((item) => item.code === categoryCode) ?? null,
    [context, categoryCode],
  );

  const subject = useMemo(
    () => category?.subjects.find((item) => item.id === subjectId) ?? null,
    [category, subjectId],
  );

  function loadContext(nextStudent: string): void {
    setStudentNumber(nextStudent);
    setContext(null);
    setCategoryCode("");
    setSubjectId("");
    setAttemptNo("");
    setContextError(null);

    if (!nextStudent) return;

    startLoading(async () => {
      const result = await getStudentAttemptContextAction(nextStudent);
      if (result.ok) {
        setContext(result.data);
        const firstCategory = result.data.categories[0];
        if (firstCategory) {
          setCategoryCode(firstCategory.code);
          const firstSubject = firstCategory.subjects[0];
          if (firstSubject) {
            setSubjectId(firstSubject.id);
            setAttemptNo(firstSubject.nextAttemptNo ? String(firstSubject.nextAttemptNo) : "");
          }
        }
      } else {
        setContextError(result.error.message);
      }
    });
  }

  function selectCategory(code: string): void {
    setCategoryCode(code);
    setSubjectId("");
    setAttemptNo("");
    const nextCategory = context?.categories.find((item) => item.code === code);
    const firstSubject = nextCategory?.subjects[0];
    if (firstSubject) {
      setSubjectId(firstSubject.id);
      setAttemptNo(firstSubject.nextAttemptNo ? String(firstSubject.nextAttemptNo) : "");
    }
  }

  function selectSubject(id: string): void {
    setSubjectId(id);
    const selected = category?.subjects.find((item) => item.id === id);
    setAttemptNo(selected?.nextAttemptNo ? String(selected.nextAttemptNo) : "");
  }

  async function uploadFile(file: File): Promise<void> {
    setUploadError(null);
    setUpload(null);

    if (!(ALLOWED_SLIP_MIME_TYPES as readonly string[]).includes(file.type)) {
      setUploadError("Choose a PDF, PNG, JPEG, WebP or GIF file.");
      return;
    }

    if (file.size > MAX_SLIP_BYTES) {
      setUploadError("The file must be 10 MiB or smaller.");
      return;
    }

    try {
      setUploadProgress(0);
      const response = await fetch("/api/slips/upload-url", { method: "POST" });
      if (!response.ok) throw new Error("The upload could not be started.");

      const payload = (await response.json()) as {
        path: string;
        signedUrl: string;
      };

      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("PUT", payload.signedUrl);
        xhr.setRequestHeader("content-type", file.type);
        xhr.setRequestHeader("x-upsert", "false");
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            setUploadProgress(Math.round((event.loaded / event.total) * 100));
          }
        };
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) resolve();
          else reject(new Error("The upload was rejected."));
        };
        xhr.onerror = () => reject(new Error("The upload was interrupted."));
        xhr.send(file);
      });

      setUpload({
        path: payload.path,
        filename: file.name,
        mimeType: file.type,
        size: file.size,
      });
      setUploadProgress(100);
    } catch (error) {
      setUploadProgress(null);
      setUploadError(error instanceof Error ? error.message : "The upload could not be completed.");
    }
  }

  const canSubmit = upload !== null && context !== null && !isLoading;

  return (
    <form ref={formRef} action={formAction} className="grid gap-5" noValidate>
      {upload ? (
        <>
          <input type="hidden" name="uploadPath" value={upload.path} />
          <input type="hidden" name="uploadFilename" value={upload.filename} />
          <input type="hidden" name="uploadMimeType" value={upload.mimeType} />
          <input type="hidden" name="uploadSize" value={upload.size} />
        </>
      ) : null}

      {state.status === "error" ? (
        <Alert variant="destructive">
          <AlertDescription>
            <p className="font-medium">{state.message ?? "The result could not be saved."}</p>
            {state.requestId ? (
              <p className="mt-1 font-mono text-xs text-muted-foreground">
                Request {state.requestId}
              </p>
            ) : null}
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        {isStudentMode ? (
          <div className="rounded-md border border-border bg-surface-subtle px-4 py-3 sm:col-span-2">
            <p className="text-sm font-medium">
              {context?.student.fullName ?? "Your student record"}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {context?.student.studentNumber ?? "Not linked"} · your own record
            </p>
          </div>
        ) : (
          <div className="grid gap-1.5 sm:col-span-2">
            <Label htmlFor="student">Student</Label>
            <select
              id="student"
              name="studentNumber"
              value={studentNumber}
              required
              onChange={(event) => loadContext(event.target.value)}
              aria-invalid={fieldError(state, "studentNumber") ? true : undefined}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <option value="">Choose a student</option>
              {students.map((student) => (
                <option key={student.studentNumber} value={student.studentNumber}>
                  {student.fullName} · {student.studentNumber}
                </option>
              ))}
            </select>
            {fieldError(state, "studentNumber") ? (
              <p className="text-xs text-destructive">{fieldError(state, "studentNumber")}</p>
            ) : null}
            {isLoading ? (
              <p className="text-xs text-muted-foreground">Loading exam types...</p>
            ) : null}
            {contextError ? (
              <p role="alert" className="text-xs text-destructive">
                {contextError}
              </p>
            ) : null}
            {context && context.categories.length === 0 ? (
              <p className="rounded-md border border-warning-border bg-warning-surface px-3 py-2 text-xs text-warning">
                This student has no assigned exam type. Assign one from the student profile before
                recording an attempt.
              </p>
            ) : null}
          </div>
        )}

        <div className="grid gap-1.5">
          <Label htmlFor="category">Exam type</Label>
          <select
            id="category"
            name="categoryCode"
            value={categoryCode}
            required
            disabled={!context}
            onChange={(event) => selectCategory(event.target.value)}
            aria-invalid={fieldError(state, "categoryCode") ? true : undefined}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-60"
          >
            <option value="">Choose an exam type</option>
            {context?.categories.map((item) => (
              <option key={item.code} value={item.code}>
                {item.code} — {item.name}
              </option>
            ))}
          </select>
          {fieldError(state, "categoryCode") ? (
            <p className="text-xs text-destructive">{fieldError(state, "categoryCode")}</p>
          ) : null}
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="subject">Subject</Label>
          <select
            id="subject"
            name="subjectId"
            value={subjectId}
            required
            disabled={!category}
            onChange={(event) => selectSubject(event.target.value)}
            aria-invalid={fieldError(state, "subjectId") ? true : undefined}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-60"
          >
            <option value="">Choose a subject</option>
            {category?.subjects.map((item) => (
              <option key={item.id} value={item.id}>
                {item.code} — {item.name}
              </option>
            ))}
          </select>
          {fieldError(state, "subjectId") ? (
            <p className="text-xs text-destructive">{fieldError(state, "subjectId")}</p>
          ) : null}
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="examDate">Exam date</Label>
          <Input
            id="examDate"
            name="examDate"
            type="date"
            required
            max={todayInBangkok()}
            min="2000-01-01"
            defaultValue={todayInBangkok()}
            aria-invalid={fieldError(state, "examDate") ? true : undefined}
          />
          {fieldError(state, "examDate") ? (
            <p className="text-xs text-destructive">{fieldError(state, "examDate")}</p>
          ) : null}
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="attemptNo">Attempt number</Label>
          <Input
            id="attemptNo"
            name="attemptNo"
            type="number"
            inputMode="numeric"
            min={1}
            max={99}
            required
            value={attemptNo}
            onChange={(event) => setAttemptNo(event.target.value)}
            aria-invalid={fieldError(state, "attemptNo") ? true : undefined}
            aria-describedby="attempt-hint"
          />
          <p id="attempt-hint" className="text-xs text-muted-foreground">
            Suggested from the subject history; you can correct it.
          </p>
          {fieldError(state, "attemptNo") ? (
            <p className="text-xs text-destructive">{fieldError(state, "attemptNo")}</p>
          ) : null}
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="result">Result</Label>
          <select
            id="result"
            name="result"
            required
            defaultValue="pass"
            className="h-10 rounded-md border border-input bg-background px-3 text-sm focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <option value="pass">Pass</option>
            <option value="fail">Fail</option>
          </select>
          {fieldError(state, "result") ? (
            <p className="text-xs text-destructive">{fieldError(state, "result")}</p>
          ) : null}
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="score">Score (%) — optional</Label>
          <Input
            id="score"
            name="score"
            type="number"
            inputMode="decimal"
            min={0}
            max={100}
            step="0.01"
            aria-invalid={fieldError(state, "score") ? true : undefined}
          />
          {fieldError(state, "score") ? (
            <p className="text-xs text-destructive">{fieldError(state, "score")}</p>
          ) : null}
        </div>

        <div className="grid gap-1.5 sm:col-span-2">
          <Label htmlFor="studentNote">Note — optional</Label>
          <Textarea
            id="studentNote"
            name="studentNote"
            rows={3}
            maxLength={1000}
            placeholder="Context for the reviewer, for example a missing question or a remark from the test centre."
          />
          {fieldError(state, "studentNote") ? (
            <p className="text-xs text-destructive">{fieldError(state, "studentNote")}</p>
          ) : null}
        </div>
      </div>

      <fieldset className="grid gap-3 rounded-lg border border-border p-4">
        <legend className="px-1 text-sm font-medium">Official Result Slip</legend>
        <p className="text-xs text-muted-foreground">
          PDF, PNG, JPEG, WebP or GIF up to 10 MiB. The file is stored privately and is served only
          through a short-lived authorised link.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Input
            id="slip"
            type="file"
            accept={ALLOWED_SLIP_MIME_TYPES.join(",")}
            aria-describedby="slip-status"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void uploadFile(file);
            }}
          />
          {upload ? (
            <span
              id="slip-status"
              className="inline-flex items-center gap-1.5 text-sm text-success"
            >
              <FileCheck2 aria-hidden="true" className="size-4" />
              {upload.filename} · {formatBytes(upload.size)} uploaded
            </span>
          ) : (
            <span id="slip-status" className="text-sm text-muted-foreground">
              {uploadProgress !== null ? `Uploading ${uploadProgress}%` : "No file uploaded yet"}
            </span>
          )}
        </div>
        {uploadError ? (
          <p role="alert" className="text-sm text-destructive">
            {uploadError}
          </p>
        ) : null}
        {fieldError(state, "uploadPath") ? (
          <p className="text-sm text-destructive">{fieldError(state, "uploadPath")}</p>
        ) : null}
      </fieldset>

      <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">
          The record is created as Awaiting verification. A reviewer must approve it before it
          counts as progress.
        </p>
        <SubmitButton
          pendingLabel={isStudentMode ? "Submitting result..." : "Saving result..."}
          disabled={!canSubmit}
        >
          <Upload aria-hidden="true" />
          {isStudentMode ? "Submit for verification" : "Save result"}
        </SubmitButton>
      </div>

      {attemptNo && subject ? (
        <p className="text-xs text-muted-foreground">
          Preview: {context?.student.fullName} · {categoryCode} {subject.code} · attempt {attemptNo}
          .
        </p>
      ) : null}
      <p className="text-xs text-muted-foreground">
        Exam dates are shown as {formatDateDisplay(todayInBangkok())} in Asia/Bangkok.
      </p>
    </form>
  );
}
