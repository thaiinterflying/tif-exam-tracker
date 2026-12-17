"use server";

import { revalidatePath } from "next/cache";

import { toFormState, type FormState } from "@/lib/form-state";
import { runAction } from "@/modules/shared/action-wrapper";
import { requireActionRole } from "@/modules/auth/guards";

import { studentCreateSchema, studentUpdateSchema } from "./students.schema";
import {
  createStudent,
  setStudentArchived,
  updateStudent,
} from "./students.service";

function formToObject(formData: FormData) {
  return {
    studentNumber: String(formData.get("studentNumber") ?? ""),
    fullName: String(formData.get("fullName") ?? ""),
    email: String(formData.get("email") ?? ""),
    courseCode: String(formData.get("courseCode") ?? ""),
    aspeqUsername: formData.get("aspeqUsername"),
    examTypeCodes: formData.getAll("examTypeCodes").map(String),
  };
}

export async function createStudentAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const result = await runAction({
    name: "student.create",
    authorize: async () => {
      const user = await requireActionRole("admin");
      return { actorId: user.id };
    },
    execute: async ({ requestId }) => {
      const user = await requireActionRole("admin");
      const parsed = studentCreateSchema.safeParse(formToObject(formData));
      if (!parsed.success) throw parsed.error;
      return createStudent(parsed.data, user, requestId);
    },
  });

  if (result.ok) {
    // The client navigates to the new profile; the profile is dynamic, so no
    // revalidation is needed here and a revalidation would remount the form.
  }

  return toFormState(result);
}

export async function updateStudentAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const studentNumber = String(formData.get("studentNumber") ?? "");
  const result = await runAction({
    name: "student.update",
    authorize: async () => {
      const user = await requireActionRole("admin");
      return { actorId: user.id };
    },
    execute: async ({ requestId }) => {
      const user = await requireActionRole("admin");
      const parsed = studentUpdateSchema.safeParse(formToObject(formData));
      if (!parsed.success) throw parsed.error;
      await updateStudent(studentNumber, parsed.data, user, requestId);
      return { studentNumber };
    },
  });

  if (result.ok) {
    revalidatePath(`/students/${encodeURIComponent(studentNumber)}`);
    revalidatePath("/students");
  }

  return toFormState(result);
}

export async function setStudentArchivedAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const studentNumber = String(formData.get("studentNumber") ?? "");
  const archived = String(formData.get("archived") ?? "true") === "true";

  const result = await runAction({
    name: archived ? "student.archive" : "student.restore",
    authorize: async () => {
      const user = await requireActionRole("admin");
      return { actorId: user.id };
    },
    execute: async ({ requestId }) => {
      const user = await requireActionRole("admin");
      await setStudentArchived(studentNumber, archived, user, requestId);
      return { studentNumber, archived };
    },
  });

  if (result.ok) {
    revalidatePath(`/students/${encodeURIComponent(studentNumber)}`);
    revalidatePath("/students");
  }

  return toFormState(result);
}
