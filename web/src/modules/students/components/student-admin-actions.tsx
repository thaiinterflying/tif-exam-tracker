"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, Pencil, RotateCcw } from "lucide-react";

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
import { SubmitButton } from "@/components/app/submit-button";
import { idleFormState } from "@/lib/form-state";
import { setStudentArchivedAction } from "@/modules/students/students.actions";
import { StudentForm, type StudentFormDefaults } from "@/modules/students/components/student-form";
import { updateStudentAction } from "@/modules/students/students.actions";
import type { LookupCategory, LookupCourse } from "@/modules/students/students.repository";

export function EditStudentDialog({
  studentNumber,
  defaults,
  courses,
  categories,
}: {
  studentNumber: string;
  defaults: StudentFormDefaults;
  courses: LookupCourse[];
  categories: LookupCategory[];
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        <Pencil aria-hidden="true" />
        Edit
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[640px]">
          <DialogHeader>
            <DialogTitle>Edit student</DialogTitle>
            <DialogDescription>
              Update the profile and exam types for {defaults.fullName ?? studentNumber}.
            </DialogDescription>
          </DialogHeader>
          <StudentForm
            mode="edit"
            action={updateStudentAction}
            courses={courses}
            categories={categories}
            defaults={defaults}
            onCancel={() => setOpen(false)}
            onSuccess={() => {
              setOpen(false);
              router.refresh();
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

export function ArchiveStudentDialog({
  studentNumber,
  studentName,
  archived,
}: {
  studentNumber: string;
  studentName: string;
  archived: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState(setStudentArchivedAction, idleFormState);
  const router = useRouter();

  useEffect(() => {
    if (state.status === "success") {
      setOpen(false);
      router.refresh();
    }
  }, [state.status, router]);

  return (
    <>
      <Button type="button" variant={archived ? "outline" : "outline"} onClick={() => setOpen(true)}>
        {archived ? <RotateCcw aria-hidden="true" /> : <Archive aria-hidden="true" />}
        {archived ? "Restore" : "Archive"}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>{archived ? "Restore student" : "Archive student"}</DialogTitle>
            <DialogDescription>
              {archived
                ? `${studentName} will return to the active student list. History is unchanged.`
                : `${studentName} will be removed from active lists and dashboard counts. The record and its history remain readable and can be restored.`}
            </DialogDescription>
          </DialogHeader>
          <form action={formAction} className="grid gap-4">
            <input type="hidden" name="studentNumber" value={studentNumber} />
            <input type="hidden" name="archived" value={archived ? "false" : "true"} />
            {state.status === "error" ? (
              <Alert variant="destructive">
                <AlertDescription>{state.message}</AlertDescription>
              </Alert>
            ) : null}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <SubmitButton pendingLabel="Working...">
                {archived ? "Restore student" : "Archive student"}
              </SubmitButton>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function StudentAdminActions({
  studentNumber,
  studentName,
  archived,
  defaults,
  courses,
  categories,
}: {
  studentNumber: string;
  studentName: string;
  archived: boolean;
  defaults: StudentFormDefaults;
  courses: LookupCourse[];
  categories: LookupCategory[];
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {!archived ? (
        <EditStudentDialog
          studentNumber={studentNumber}
          defaults={defaults}
          courses={courses}
          categories={categories}
        />
      ) : null}
      <ArchiveStudentDialog
        studentNumber={studentNumber}
        studentName={studentName}
        archived={archived}
      />
    </div>
  );
}
