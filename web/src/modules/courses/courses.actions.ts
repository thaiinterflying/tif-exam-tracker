"use server";

import { revalidatePath } from "next/cache";

import { toFormState, type FormState } from "@/lib/form-state";
import { requireActionRole } from "@/modules/auth/guards";
import { runAction } from "@/modules/shared/action-wrapper";

import { courseCreateSchema, courseDeleteSchema, courseUpdateSchema } from "./courses.schema";
import { createCourse, deleteCourse, updateCourse } from "./courses.service";

function revalidateCourseViews(): void {
  revalidatePath("/settings/courses");
  revalidatePath("/students");
  revalidatePath("/students/new");
  revalidatePath("/records");
  revalidatePath("/dashboard");
  revalidatePath("/reports");
  revalidatePath("/results/new");
}

function checkboxValue(formData: FormData, name: string): boolean {
  const value = formData.get(name);
  return value === "on" || value === "true";
}

export async function createCourseAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const result = await runAction({
    name: "course.create",
    authorize: async () => {
      const user = await requireActionRole("admin");
      return { actorId: user.id };
    },
    execute: async ({ requestId }) => {
      const user = await requireActionRole("admin");
      const parsed = courseCreateSchema.safeParse({
        code: String(formData.get("code") ?? ""),
        name: String(formData.get("name") ?? ""),
        sortOrder: String(formData.get("sortOrder") ?? "0"),
        isActive: checkboxValue(formData, "isActive"),
      });
      if (!parsed.success) throw parsed.error;
      return createCourse(parsed.data, user, requestId);
    },
  });

  if (result.ok) revalidateCourseViews();

  return toFormState(result);
}

export async function updateCourseAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const result = await runAction({
    name: "course.update",
    authorize: async () => {
      const user = await requireActionRole("admin");
      return { actorId: user.id };
    },
    execute: async ({ requestId }) => {
      const user = await requireActionRole("admin");
      const parsed = courseUpdateSchema.safeParse({
        originalCode: String(formData.get("originalCode") ?? ""),
        code: String(formData.get("code") ?? ""),
        name: String(formData.get("name") ?? ""),
        sortOrder: String(formData.get("sortOrder") ?? "0"),
        isActive: checkboxValue(formData, "isActive"),
      });
      if (!parsed.success) throw parsed.error;
      return updateCourse(parsed.data, user, requestId);
    },
  });

  if (result.ok) revalidateCourseViews();

  return toFormState(result);
}

export async function deleteCourseAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const result = await runAction({
    name: "course.delete",
    authorize: async () => {
      const user = await requireActionRole("admin");
      return { actorId: user.id };
    },
    execute: async ({ requestId }) => {
      const user = await requireActionRole("admin");
      const parsed = courseDeleteSchema.safeParse({
        code: String(formData.get("code") ?? ""),
      });
      if (!parsed.success) throw parsed.error;
      return deleteCourse(parsed.data.code, user, requestId);
    },
  });

  if (result.ok) revalidateCourseViews();

  return toFormState(result);
}
