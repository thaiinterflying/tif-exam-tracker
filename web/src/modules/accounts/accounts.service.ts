import { eq } from "drizzle-orm";

import { users } from "@/db/schema";
import { db } from "@/lib/db";
import { AppError, hasDatabaseCode } from "@/lib/errors";
import { writeAudit } from "@/modules/audit/audit.service";
import type { SessionUser } from "@/modules/auth/guards";
import { hashPassword, verifyPassword } from "@/modules/auth/password";
import { validatePasswordPolicy } from "@/modules/auth/password-policy";

import type { AccountCreateInput } from "./accounts.schema";
import { countActiveAdmins, findAccountById } from "./accounts.repository";

function passwordErrors(password: string, email: string, name: string): never | void {
  const errors = validatePasswordPolicy(password, email, name);
  if (errors.length > 0) {
    throw new AppError("VALIDATION_ERROR", "Check the highlighted fields.", {
      fieldErrors: { password: errors },
    });
  }
}

async function assertLastAdminInvariant(
  targetRole: string,
  targetActive: boolean,
  action: "demote" | "deactivate",
): Promise<void> {
  if (targetRole !== "admin" || !targetActive) return;
  const activeAdmins = await countActiveAdmins();
  if (activeAdmins <= 1) {
    throw new AppError(
      "CONFLICT",
      `The last active administrator cannot be ${action === "demote" ? "demoted" : "deactivated"}.`,
    );
  }
}

export async function createAccount(
  input: AccountCreateInput,
  actor: SessionUser,
  requestId: string,
): Promise<{ userId: string }> {
  passwordErrors(input.password, input.email, input.name);

  try {
    const created = await db.transaction(async (tx) => {
      const existing = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, input.email))
        .limit(1);

      if (existing.length > 0) {
        throw new AppError("VALIDATION_ERROR", "Check the highlighted fields.", {
          fieldErrors: { email: ["This email address is already in use."] },
        });
      }

      const inserted = await tx
        .insert(users)
        .values({
          name: input.name,
          email: input.email,
          passwordHash: await hashPassword(input.password),
          role: input.role,
          isActive: true,
          mustChangePassword: true,
          createdBy: actor.id,
        })
        .returning({ id: users.id });

      const user = inserted[0];
      if (!user) throw new Error("The account was not created.");

      await writeAudit(tx, {
        requestId,
        actorUserId: actor.id,
        actorRole: actor.role,
        action: "account.created",
        entityType: "user",
        entityId: user.id,
        summary: `Created ${input.role} account`,
        after: { role: input.role, isActive: true, mustChangePassword: true },
      });

      return { userId: user.id };
    });

    return created;
  } catch (error) {
    if (hasDatabaseCode(error) && error.code === "23505") {
      throw new AppError("VALIDATION_ERROR", "Check the highlighted fields.", {
        fieldErrors: { email: ["This email address is already in use."] },
      });
    }
    throw error;
  }
}

export async function resetAccountPassword(
  userId: string,
  password: string,
  actor: SessionUser,
  requestId: string,
): Promise<void> {
  const target = await findAccountById(userId);
  if (!target) throw new AppError("NOT_FOUND", "The account does not exist.");
  passwordErrors(password, target.email, target.name);

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({
        passwordHash: await hashPassword(password),
        mustChangePassword: true,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));

    await writeAudit(tx, {
      requestId,
      actorUserId: actor.id,
      actorRole: actor.role,
      action: "account.password_reset",
      entityType: "user",
      entityId: userId,
      summary: "Reset an account password and forced a change at next sign-in",
    });
  });
}

export async function changeAccountRole(
  userId: string,
  role: "admin" | "staff",
  actor: SessionUser,
  requestId: string,
): Promise<void> {
  if (actor.id === userId) {
    throw new AppError("CONFLICT", "You cannot change your own role.");
  }

  const target = await findAccountById(userId);
  if (!target) throw new AppError("NOT_FOUND", "The account does not exist.");

  if (target.role === "student") {
    throw new AppError("FORBIDDEN", "Student account roles cannot be changed.");
  }

  if (target.role === "admin" && role !== "admin") {
    await assertLastAdminInvariant(target.role, target.isActive, "demote");
  }

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ role, updatedAt: new Date() })
      .where(eq(users.id, userId));

    await writeAudit(tx, {
      requestId,
      actorUserId: actor.id,
      actorRole: actor.role,
      action: "account.role_changed",
      entityType: "user",
      entityId: userId,
      summary: "Changed an account role",
      before: { role: target.role },
      after: { role },
    });
  });
}

export async function setAccountActive(
  userId: string,
  active: boolean,
  actor: SessionUser,
  requestId: string,
): Promise<void> {
  if (actor.id === userId) {
    throw new AppError("CONFLICT", "You cannot deactivate your own account.");
  }

  const target = await findAccountById(userId);
  if (!target) throw new AppError("NOT_FOUND", "The account does not exist.");

  if (!active && target.role === "admin") {
    await assertLastAdminInvariant(target.role, target.isActive, "deactivate");
  }

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ isActive: active, updatedAt: new Date() })
      .where(eq(users.id, userId));

    await writeAudit(tx, {
      requestId,
      actorUserId: actor.id,
      actorRole: actor.role,
      action: active ? "account.reactivated" : "account.deactivated",
      entityType: "user",
      entityId: userId,
      summary: active ? "Reactivated an account" : "Deactivated an account",
      before: { isActive: target.isActive },
      after: { isActive: active },
    });
  });
}

export async function changeOwnPassword(
  currentPassword: string,
  newPassword: string,
  actor: SessionUser,
  requestId: string,
): Promise<void> {
  const account = await findAccountById(actor.id);
  if (!account) throw new AppError("NOT_FOUND", "The account does not exist.");

  const valid = await verifyPassword(account.passwordHash, currentPassword);
  if (!valid) {
    throw new AppError("VALIDATION_ERROR", "Check the highlighted fields.", {
      fieldErrors: { currentPassword: ["The current password is incorrect."] },
    });
  }

  if (currentPassword === newPassword) {
    throw new AppError("VALIDATION_ERROR", "Check the highlighted fields.", {
      fieldErrors: { newPassword: ["Choose a password different from the current one."] },
    });
  }

  passwordErrors(newPassword, account.email, account.name);

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({
        passwordHash: await hashPassword(newPassword),
        mustChangePassword: false,
        updatedAt: new Date(),
      })
      .where(eq(users.id, actor.id));

    await writeAudit(tx, {
      requestId,
      actorUserId: actor.id,
      actorRole: actor.role,
      action: "account.password_changed",
      entityType: "user",
      entityId: actor.id,
      summary: "Changed their own password",
    });
  });
}
