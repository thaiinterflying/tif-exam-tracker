"use server";

import { toFormState, type FormState } from "@/lib/form-state";
import { requireActionRole } from "@/modules/auth/guards";
import { runAction } from "@/modules/shared/action-wrapper";

import {
  createStudentAccount,
  resetStudentAccountPassword,
  setStudentAccountActive,
} from "./portal-accounts.service";
import {
  studentAccountActiveSchema,
  studentAccountCreateSchema,
  studentAccountPasswordSchema,
} from "./portal.schema";

/**
 * Portal account mutations return form state and let the client refresh the dynamic
 * profile. Revalidating inside the action remounts the dialog and swallows the success
 * state, which leaves the dialog open after the write has committed.
 */
export async function createStudentAccountAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const result = await runAction({
    name: "student_account.create",
    authorize: async () => {
      const user = await requireActionRole("admin");
      return { actorId: user.id };
    },
    execute: async ({ requestId }) => {
      const user = await requireActionRole("admin");
      const parsed = studentAccountCreateSchema.safeParse({
        studentNumber: String(formData.get("studentNumber") ?? ""),
        email: String(formData.get("email") ?? ""),
        password: String(formData.get("password") ?? ""),
        confirmPassword: String(formData.get("confirmPassword") ?? ""),
      });
      if (!parsed.success) throw parsed.error;

      return createStudentAccount(parsed.data, user, requestId);
    },
  });

  return toFormState(result);
}

export async function resetStudentAccountPasswordAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const studentNumber = String(formData.get("studentNumber") ?? "");

  const result = await runAction({
    name: "student_account.reset_password",
    authorize: async () => {
      const user = await requireActionRole("admin");
      return { actorId: user.id };
    },
    execute: async ({ requestId }) => {
      const user = await requireActionRole("admin");
      const parsed = studentAccountPasswordSchema.safeParse({
        userId: String(formData.get("userId") ?? ""),
        studentNumber,
        password: String(formData.get("password") ?? ""),
        confirmPassword: String(formData.get("confirmPassword") ?? ""),
      });
      if (!parsed.success) throw parsed.error;

      await resetStudentAccountPassword(parsed.data, user, requestId);
      return { studentNumber };
    },
  });

  return toFormState(result);
}

export async function setStudentAccountActiveAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const studentNumber = String(formData.get("studentNumber") ?? "");

  const result = await runAction({
    name: "student_account.set_active",
    authorize: async () => {
      const user = await requireActionRole("admin");
      return { actorId: user.id };
    },
    execute: async ({ requestId }) => {
      const user = await requireActionRole("admin");
      const parsed = studentAccountActiveSchema.safeParse({
        userId: String(formData.get("userId") ?? ""),
        studentNumber,
        active: String(formData.get("active") ?? ""),
      });
      if (!parsed.success) throw parsed.error;

      await setStudentAccountActive(
        parsed.data.userId,
        parsed.data.active === "true",
        studentNumber,
        user,
        requestId,
      );
      return { studentNumber, active: parsed.data.active === "true" };
    },
  });

  return toFormState(result);
}
