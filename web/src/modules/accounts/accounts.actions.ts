"use server";

import { revalidatePath } from "next/cache";

import { toFormState, type FormState } from "@/lib/form-state";
import { AppError } from "@/lib/errors";
import { runAction } from "@/modules/shared/action-wrapper";
import { requireActionRole, requireActionUser } from "@/modules/auth/guards";

import {
  accountActiveSchema,
  accountCreateSchema,
  accountResetPasswordSchema,
  accountRoleSchema,
  ownPasswordSchema,
} from "./accounts.schema";
import {
  changeAccountRole,
  changeOwnPassword,
  createAccount,
  resetAccountPassword,
  setAccountActive,
} from "./accounts.service";

export async function createAccountAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const result = await runAction({
    name: "account.create",
    authorize: async () => {
      const user = await requireActionRole("admin");
      return { actorId: user.id };
    },
    execute: async ({ requestId }) => {
      const user = await requireActionRole("admin");
      const parsed = accountCreateSchema.safeParse({
        name: String(formData.get("name") ?? ""),
        email: String(formData.get("email") ?? ""),
        role: String(formData.get("role") ?? ""),
        password: String(formData.get("password") ?? ""),
      });
      if (!parsed.success) throw parsed.error;
      return createAccount(parsed.data, user, requestId);
    },
  });

  if (result.ok) revalidatePath("/settings/accounts");

  return toFormState(result);
}

export async function resetAccountPasswordAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const result = await runAction({
    name: "account.reset_password",
    authorize: async () => {
      const user = await requireActionRole("admin");
      return { actorId: user.id };
    },
    execute: async ({ requestId }) => {
      const user = await requireActionRole("admin");
      const parsed = accountResetPasswordSchema.safeParse({
        userId: String(formData.get("userId") ?? ""),
        password: String(formData.get("password") ?? ""),
      });
      if (!parsed.success) throw parsed.error;
      await resetAccountPassword(parsed.data.userId, parsed.data.password, user, requestId);
      return { userId: parsed.data.userId };
    },
  });

  return toFormState(result);
}

export async function changeAccountRoleAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const result = await runAction({
    name: "account.change_role",
    authorize: async () => {
      const user = await requireActionRole("admin");
      return { actorId: user.id };
    },
    execute: async ({ requestId }) => {
      const user = await requireActionRole("admin");
      const parsed = accountRoleSchema.safeParse({
        userId: String(formData.get("userId") ?? ""),
        role: String(formData.get("role") ?? ""),
      });
      if (!parsed.success) throw parsed.error;
      await changeAccountRole(parsed.data.userId, parsed.data.role, user, requestId);
      return { userId: parsed.data.userId };
    },
  });

  if (result.ok) revalidatePath("/settings/accounts");

  return toFormState(result);
}

export async function setAccountActiveAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const result = await runAction({
    name: "account.set_active",
    authorize: async () => {
      const user = await requireActionRole("admin");
      return { actorId: user.id };
    },
    execute: async ({ requestId }) => {
      const user = await requireActionRole("admin");
      const parsed = accountActiveSchema.safeParse({
        userId: String(formData.get("userId") ?? ""),
        active: String(formData.get("active") ?? ""),
      });
      if (!parsed.success) throw parsed.error;
      await setAccountActive(
        parsed.data.userId,
        parsed.data.active === "true",
        user,
        requestId,
      );
      return { userId: parsed.data.userId };
    },
  });

  if (result.ok) revalidatePath("/settings/accounts");

  return toFormState(result);
}

export async function changeOwnPasswordAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const result = await runAction({
    name: "account.change_own_password",
    authorize: async () => {
      const user = await requireActionUser();
      return { actorId: user.id };
    },
    execute: async ({ requestId }) => {
      const user = await requireActionUser();
      const parsed = ownPasswordSchema.safeParse({
        currentPassword: String(formData.get("currentPassword") ?? ""),
        newPassword: String(formData.get("newPassword") ?? ""),
        confirmPassword: String(formData.get("confirmPassword") ?? ""),
      });
      if (!parsed.success) throw parsed.error;
      if (parsed.data.newPassword !== parsed.data.confirmPassword) {
        throw new AppError("VALIDATION_ERROR", "Check the highlighted fields.", {
          fieldErrors: { confirmPassword: ["The passwords do not match."] },
        });
      }
      await changeOwnPassword(
        parsed.data.currentPassword,
        parsed.data.newPassword,
        user,
        requestId,
      );
      return { changed: true };
    },
  });

  if (result.ok) revalidatePath("/settings/profile");

  return toFormState(result);
}
