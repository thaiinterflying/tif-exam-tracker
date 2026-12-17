"use client";

import { useActionState, useEffect, useId, useRef } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormField } from "@/components/app/form-field";
import { SubmitButton } from "@/components/app/submit-button";
import { fieldError, idleFormState, type FormState } from "@/lib/form-state";
import type { LookupCategory, LookupCourse } from "@/modules/students/students.repository";

export type StudentFormDefaults = {
  studentNumber?: string;
  fullName?: string;
  email?: string;
  courseCode?: string;
  aspeqUsername?: string;
  examTypeCodes?: string[];
};

export function StudentForm({
  mode,
  action,
  courses,
  categories,
  defaults = {},
  onCancel,
  onSuccess,
  redirectToProfileOnSuccess = false,
}: {
  mode: "create" | "edit";
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  courses: LookupCourse[];
  categories: LookupCategory[];
  defaults?: StudentFormDefaults;
  onCancel?: () => void;
  onSuccess?: () => void;
  redirectToProfileOnSuccess?: boolean;
}) {
  const [state, formAction] = useActionState(action, idleFormState);
  const formRef = useRef<HTMLFormElement>(null);
  const idPrefix = useId();

  useEffect(() => {
    formRef.current?.setAttribute("data-hydrated", "true");
  }, []);

  useEffect(() => {
    if (state.status !== "error") return;
    const firstInvalid = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    firstInvalid?.focus();
  }, [state]);

  useEffect(() => {
    if (state.status !== "success") return;
    onSuccess?.();

    if (redirectToProfileOnSuccess) {
      const data = state.data;
      if (
        typeof data === "object" &&
        data !== null &&
        "studentNumber" in data &&
        typeof (data as { studentNumber?: unknown }).studentNumber === "string"
      ) {
        const number = (data as { studentNumber: string }).studentNumber;
        window.location.assign(`/students/${encodeURIComponent(number)}?created=1`);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.status]);

  const selectedTypes = new Set(defaults.examTypeCodes ?? []);
  const examTypeError = fieldError(state, "examTypeCodes");

  return (
    <form ref={formRef} action={formAction} className="grid gap-5" noValidate>
      {mode === "edit" ? (
        <input type="hidden" name="studentNumber" value={defaults.studentNumber ?? ""} />
      ) : null}

      {state.status === "error" ? (
        <Alert variant="destructive">
          <AlertDescription>
            <p className="font-medium">{state.message ?? "The form could not be saved."}</p>
            {state.requestId ? (
              <p className="text-muted-foreground mt-1 font-mono text-xs">
                Request {state.requestId}
              </p>
            ) : null}
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id={`${idPrefix}-number`}
          label="Student number"
          required={mode === "create"}
          error={fieldError(state, "studentNumber")}
          hint={mode === "edit" ? "The student number cannot be changed." : undefined}
        >
          <Input
            id={`${idPrefix}-number`}
            name="studentNumber"
            defaultValue={defaults.studentNumber}
            readOnly={mode === "edit"}
            required={mode === "create"}
            autoComplete="off"
            maxLength={32}
            aria-invalid={fieldError(state, "studentNumber") ? true : undefined}
            aria-describedby={
              fieldError(state, "studentNumber") ? `${idPrefix}-number-error` : undefined
            }
            className={mode === "edit" ? "bg-surface-sunken" : undefined}
          />
        </FormField>

        <FormField
          id={`${idPrefix}-name`}
          label="Full name"
          required
          error={fieldError(state, "fullName")}
        >
          <Input
            id={`${idPrefix}-name`}
            name="fullName"
            defaultValue={defaults.fullName}
            required
            autoComplete="name"
            maxLength={120}
            aria-invalid={fieldError(state, "fullName") ? true : undefined}
            aria-describedby={
              fieldError(state, "fullName") ? `${idPrefix}-name-error` : undefined
            }
          />
        </FormField>

        <FormField
          id={`${idPrefix}-email`}
          label="Email"
          required
          error={fieldError(state, "email")}
        >
          <Input
            id={`${idPrefix}-email`}
            name="email"
            type="email"
            defaultValue={defaults.email}
            required
            autoComplete="email"
            maxLength={254}
            aria-invalid={fieldError(state, "email") ? true : undefined}
            aria-describedby={fieldError(state, "email") ? `${idPrefix}-email-error` : undefined}
          />
        </FormField>

        <FormField
          id={`${idPrefix}-course`}
          label="Course"
          required
          error={fieldError(state, "courseCode")}
        >
          <select
            id={`${idPrefix}-course`}
            name="courseCode"
            defaultValue={defaults.courseCode ?? ""}
            required
            aria-invalid={fieldError(state, "courseCode") ? true : undefined}
            aria-describedby={
              fieldError(state, "courseCode") ? `${idPrefix}-course-error` : undefined
            }
            className="border-input bg-background focus-visible:border-ring focus-visible:ring-ring h-10 rounded-md border px-3 text-sm focus-visible:ring-2 focus-visible:outline-none"
          >
            <option value="">Choose a course</option>
            {courses.map((course) => (
              <option key={course.code} value={course.code}>
                {course.name}
              </option>
            ))}
          </select>
        </FormField>

        <FormField
          id={`${idPrefix}-aspeq`}
          label="ASPEQ username"
          error={fieldError(state, "aspeqUsername")}
          hint="Optional. Used to match the official ASPEQ record."
          className="sm:col-span-2"
        >
          <Input
            id={`${idPrefix}-aspeq`}
            name="aspeqUsername"
            defaultValue={defaults.aspeqUsername}
            autoComplete="off"
            maxLength={60}
            aria-invalid={fieldError(state, "aspeqUsername") ? true : undefined}
          />
        </FormField>
      </div>

      <fieldset
        aria-describedby={examTypeError ? `${idPrefix}-exam-type-error` : undefined}
        aria-invalid={examTypeError ? true : undefined}
      >
        <legend className="text-sm font-medium">
          Exam types <span className="text-destructive">*</span>
        </legend>
        <p className="text-muted-foreground mt-1 text-xs">
          Each exam type has its own 18-month completion window.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {categories.map((category) => {
            const fieldId = `${idPrefix}-type-${category.code.replace(/[^A-Za-z0-9]/g, "-")}`;
            return (
              <div key={category.code} className="flex items-start gap-2">
                <Checkbox
                  id={fieldId}
                  name="examTypeCodes"
                  value={category.code}
                  defaultChecked={selectedTypes.has(category.code)}
                />
                <Label htmlFor={fieldId} className="leading-5 font-normal">
                  <span className="font-medium">{category.code}</span>
                  <span className="text-muted-foreground"> — {category.name}</span>
                </Label>
              </div>
            );
          })}
        </div>
        {examTypeError ? (
          <p id={`${idPrefix}-exam-type-error`} role="alert" className="text-destructive mt-2 text-xs">
            {examTypeError}
          </p>
        ) : null}
      </fieldset>

      <div className="border-border flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="border-border bg-background hover:bg-muted h-10 rounded-md border px-4 text-sm font-medium"
          >
            Cancel
          </button>
        ) : null}
        <SubmitButton pendingLabel={mode === "create" ? "Creating..." : "Saving..."}>
          {mode === "create" ? "Create student profile" : "Save changes"}
        </SubmitButton>
      </div>
    </form>
  );
}
