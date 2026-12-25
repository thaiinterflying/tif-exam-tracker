"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";

import { FormField } from "@/components/app/form-field";
import { SubmitButton } from "@/components/app/submit-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { fieldError, idleFormState, type FormState } from "@/lib/form-state";
import {
  createCourseAction,
  deleteCourseAction,
  updateCourseAction,
} from "@/modules/courses/courses.actions";
import type { CourseRow } from "@/modules/courses/courses.repository";

function ErrorFeedback({ state }: { state: FormState }) {
  if (state.status !== "error") return null;
  return (
    <Alert variant="destructive">
      <AlertDescription>
        <p className="font-medium">{state.message ?? "The course could not be saved."}</p>
        {state.requestId ? (
          <p className="text-muted-foreground mt-1 font-mono text-xs">Request {state.requestId}</p>
        ) : null}
      </AlertDescription>
    </Alert>
  );
}

function useFocusFirstInvalid(
  formRef: React.RefObject<HTMLFormElement | null>,
  state: FormState,
): void {
  useEffect(() => {
    if (state.status !== "error") return;
    const firstInvalid = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    firstInvalid?.focus();
  }, [formRef, state]);
}

function CourseFormFields({
  state,
  idPrefix,
  defaults,
}: {
  state: FormState;
  idPrefix: string;
  defaults: { code: string; name: string; sortOrder: number; isActive: boolean };
}) {
  const codeError = fieldError(state, "code");
  const nameError = fieldError(state, "name");
  const sortError = fieldError(state, "sortOrder");

  return (
    <>
      <FormField
        id={`${idPrefix}-code`}
        label="Course code"
        required
        hint="Used as the internal identifier in student records (up to 120 characters)."
        error={codeError}
      >
        <Input
          id={`${idPrefix}-code`}
          name="code"
          defaultValue={defaults.code}
          required
          maxLength={120}
          autoComplete="off"
          aria-invalid={codeError ? true : undefined}
          aria-describedby={codeError ? `${idPrefix}-code-error` : `${idPrefix}-code-hint`}
        />
      </FormField>

      <FormField
        id={`${idPrefix}-name`}
        label="Course name"
        required
        hint="Displayed in dropdowns, student profiles, and reports."
        error={nameError}
      >
        <Input
          id={`${idPrefix}-name`}
          name="name"
          defaultValue={defaults.name}
          required
          maxLength={120}
          autoComplete="off"
          aria-invalid={nameError ? true : undefined}
          aria-describedby={nameError ? `${idPrefix}-name-error` : `${idPrefix}-name-hint`}
        />
      </FormField>

      <FormField
        id={`${idPrefix}-sort`}
        label="Sort order"
        hint="Lower numbers appear first in the course dropdown."
        error={sortError}
      >
        <Input
          id={`${idPrefix}-sort`}
          name="sortOrder"
          type="number"
          min={0}
          max={9999}
          step={1}
          defaultValue={defaults.sortOrder}
          aria-invalid={sortError ? true : undefined}
          aria-describedby={sortError ? `${idPrefix}-sort-error` : `${idPrefix}-sort-hint`}
        />
      </FormField>

      <div className="flex items-start gap-2">
        <Checkbox
          id={`${idPrefix}-active`}
          name="isActive"
          defaultChecked={defaults.isActive}
        />
        <Label htmlFor={`${idPrefix}-active`} className="leading-5 font-normal">
          Active — available when creating or editing students
        </Label>
      </div>
    </>
  );
}

function CreateCourseForm({
  defaultSortOrder,
  onDone,
  onCancel,
}: {
  defaultSortOrder: number;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [state, action] = useActionState(createCourseAction, idleFormState);
  const formRef = useRef<HTMLFormElement>(null);
  const idPrefix = useId();
  const router = useRouter();

  useFocusFirstInvalid(formRef, state);

  useEffect(() => {
    if (state.status === "success") {
      onDone();
      router.refresh();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.status]);

  return (
    <form ref={formRef} action={action} className="grid gap-4" noValidate>
      <ErrorFeedback state={state} />
      <CourseFormFields
        state={state}
        idPrefix={idPrefix}
        defaults={{ code: "", name: "", sortOrder: defaultSortOrder, isActive: true }}
      />
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <SubmitButton pendingLabel="Creating...">Create course</SubmitButton>
      </DialogFooter>
    </form>
  );
}

export function CreateCourseDialog({ nextSortOrder }: { nextSortOrder: number }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>
        <Plus aria-hidden="true" />
        Add course
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Add course</DialogTitle>
            <DialogDescription>
              Create a training course that can be assigned to students.
            </DialogDescription>
          </DialogHeader>
          {open ? (
            <CreateCourseForm
              defaultSortOrder={nextSortOrder}
              onDone={() => setOpen(false)}
              onCancel={() => setOpen(false)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function EditCourseForm({
  course,
  onDone,
  onCancel,
}: {
  course: CourseRow;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [state, action] = useActionState(updateCourseAction, idleFormState);
  const formRef = useRef<HTMLFormElement>(null);
  const idPrefix = useId();
  const router = useRouter();

  useFocusFirstInvalid(formRef, state);

  useEffect(() => {
    if (state.status === "success") {
      onDone();
      router.refresh();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.status]);

  return (
    <form ref={formRef} action={action} className="grid gap-4" noValidate>
      <input type="hidden" name="originalCode" value={course.code} />
      <ErrorFeedback state={state} />
      <CourseFormFields
        state={state}
        idPrefix={idPrefix}
        defaults={{
          code: course.code,
          name: course.name,
          sortOrder: course.sortOrder,
          isActive: course.isActive,
        }}
      />
      {course.studentCount > 0 ? (
        <p className="text-muted-foreground text-xs">
          Changing the course code updates all {course.studentCount} assigned{" "}
          {course.studentCount === 1 ? "student" : "students"} automatically.
        </p>
      ) : null}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <SubmitButton pendingLabel="Saving...">Save changes</SubmitButton>
      </DialogFooter>
    </form>
  );
}

function DeleteCourseForm({
  course,
  onDone,
  onCancel,
}: {
  course: CourseRow;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [state, action] = useActionState(deleteCourseAction, idleFormState);
  const router = useRouter();

  useEffect(() => {
    if (state.status === "success") {
      onDone();
      router.refresh();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.status]);

  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="code" value={course.code} />
      <ErrorFeedback state={state} />
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <SubmitButton variant="destructive" pendingLabel="Deleting...">
          Delete course
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}

export function CourseRowActions({ course }: { course: CourseRow }) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const inUse = course.studentCount > 0;

  return (
    <div className="flex items-center justify-end gap-1.5">
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-label={`Edit ${course.name}`}
        onClick={() => setEditOpen(true)}
      >
        <Pencil aria-hidden="true" />
        Edit
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        aria-label={`Delete ${course.name}`}
        disabled={inUse}
        title={
          inUse
            ? `Cannot delete while ${course.studentCount} student${course.studentCount === 1 ? " is" : "s are"} assigned. Deactivate instead.`
            : undefined
        }
        onClick={() => setDeleteOpen(true)}
        className="text-destructive hover:bg-destructive-surface hover:text-destructive"
      >
        <Trash2 aria-hidden="true" />
        Delete
      </Button>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Edit course</DialogTitle>
            <DialogDescription>Update details for {course.name}.</DialogDescription>
          </DialogHeader>
          {editOpen ? (
            <EditCourseForm
              course={course}
              onDone={() => setEditOpen(false)}
              onCancel={() => setEditOpen(false)}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Delete course</DialogTitle>
            <DialogDescription>
              Permanently remove <span className="font-medium">{course.name}</span> (
              <span className="font-mono">{course.code}</span>)? This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {deleteOpen ? (
            <DeleteCourseForm
              course={course}
              onDone={() => setDeleteOpen(false)}
              onCancel={() => setDeleteOpen(false)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
