import "server-only";

import { and, eq } from "drizzle-orm";

import { students, systemSettings, users } from "@/db/schema";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { writeAudit } from "@/modules/audit/audit.service";
import { hashPassword } from "@/modules/auth/password";
import type { SessionUser } from "@/modules/auth/guards";

import { STUDENT_PORTAL_SETTING_KEY, STUDENT_SUBMISSION_SETTING_KEY } from "./portal-settings";
import type { StudentAccountCreateInput, StudentAccountPasswordInput } from "./portal.schema";

export type StudentPortalAccount = {
  id: string;
  email: string;
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: Date | null;
};

export async function findStudentAccount(studentId: string): Promise<StudentPortalAccount | null> {
  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      isActive: users.isActive,
      mustChangePassword: users.mustChangePassword,
      lastLoginAt: users.lastLoginAt,
    })
    .from(users)
    .where(and(eq(users.studentId, studentId), eq(users.role, "student")))
    .limit(1);

  return rows[0] ?? null;
}

/**
 * Persists the global student portal switch and its audit entry in one transaction.
 * `system_settings` is the authoritative source; `STUDENT_PORTAL_ENABLED` only supplies
 * the default before the first write (DC-006).
 */
export async function setStudentPortalEnabled(
  enabled: boolean,
  actor: SessionUser,
  requestId: string,
): Promise<void> {
  await db.transaction(async (tx) => {
    const existing = await tx
      .select({ value: systemSettings.value })
      .from(systemSettings)
      .where(eq(systemSettings.key, STUDENT_PORTAL_SETTING_KEY))
      .limit(1);

    const beforeValue = existing[0]?.value;
    const before = typeof beforeValue === "boolean" ? beforeValue : null;

    await tx
      .insert(systemSettings)
      .values({
        key: STUDENT_PORTAL_SETTING_KEY,
        value: enabled,
        updatedBy: actor.id,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: systemSettings.key,
        set: { value: enabled, updatedBy: actor.id, updatedAt: new Date() },
      });

    await writeAudit(tx, {
      requestId,
      actorUserId: actor.id,
      actorRole: actor.role,
      action: "settings.student_portal_changed",
      entityType: "system_setting",
      entityId: STUDENT_PORTAL_SETTING_KEY,
      summary: enabled ? "Enabled student sign-in" : "Disabled student sign-in",
      before: { enabled: before },
      after: { enabled },
    });
  });
}

/**
 * Persists the student self-submission switch and its audit entry in one transaction
 * (DC-012). The database setting is authoritative; the env flag only supplies the default
 * before the first administrator write.
 */
export async function setStudentSubmissionEnabled(
  enabled: boolean,
  actor: SessionUser,
  requestId: string,
): Promise<void> {
  await db.transaction(async (tx) => {
    const existing = await tx
      .select({ value: systemSettings.value })
      .from(systemSettings)
      .where(eq(systemSettings.key, STUDENT_SUBMISSION_SETTING_KEY))
      .limit(1);

    const beforeValue = existing[0]?.value;
    const before = typeof beforeValue === "boolean" ? beforeValue : null;

    await tx
      .insert(systemSettings)
      .values({
        key: STUDENT_SUBMISSION_SETTING_KEY,
        value: enabled,
        updatedBy: actor.id,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: systemSettings.key,
        set: { value: enabled, updatedBy: actor.id, updatedAt: new Date() },
      });

    await writeAudit(tx, {
      requestId,
      actorUserId: actor.id,
      actorRole: actor.role,
      action: "settings.student_submission_changed",
      entityType: "system_setting",
      entityId: STUDENT_SUBMISSION_SETTING_KEY,
      summary: enabled ? "Enabled student self-submission" : "Disabled student self-submission",
      before: { enabled: before },
      after: { enabled },
    });
  });
}

/**
 * Creates the one login linked to a student record. The account is always the `student`
 * role, is linked by `student_id`, and must change the temporary password at first
 * sign-in (BR-053, DC-006).
 */
export async function createStudentAccount(
  input: StudentAccountCreateInput,
  actor: SessionUser,
  requestId: string,
): Promise<{ userId: string; studentNumber: string }> {
  const rows = await db
    .select({
      id: students.id,
      studentNumber: students.studentNumber,
      fullName: students.fullName,
      status: students.status,
    })
    .from(students)
    .where(eq(students.studentNumber, input.studentNumber))
    .limit(1);

  const student = rows[0];
  if (!student) {
    throw new AppError("NOT_FOUND", "The student record does not exist.");
  }

  if (student.status === "archived") {
    throw new AppError("VALIDATION_ERROR", "Restore the student before creating a portal account.");
  }

  const existing = await findStudentAccount(student.id);
  if (existing) {
    throw new AppError("CONFLICT", "This student already has a portal account.");
  }

  const emailOwner = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, input.email))
    .limit(1);

  if (emailOwner.length > 0) {
    throw new AppError("CONFLICT", "An account with this email already exists.", {
      fieldErrors: { email: ["An account with this email already exists."] },
    });
  }

  const passwordHash = await hashPassword(input.password);

  return db.transaction(async (tx) => {
    const inserted = await tx
      .insert(users)
      .values({
        name: student.fullName,
        email: input.email,
        passwordHash,
        role: "student",
        isActive: true,
        mustChangePassword: true,
        studentId: student.id,
        createdBy: actor.id,
      })
      .returning({ id: users.id });

    const insertedRow = inserted[0];
    if (!insertedRow) {
      throw new AppError("INTERNAL", "The portal account could not be created.");
    }

    const userId = insertedRow.id;

    await writeAudit(tx, {
      requestId,
      actorUserId: actor.id,
      actorRole: actor.role,
      action: "student_account.created",
      entityType: "user",
      entityId: userId,
      summary: `Created portal account for ${student.studentNumber}`,
      before: null,
      after: { email: input.email, studentNumber: student.studentNumber },
    });

    return { userId, studentNumber: student.studentNumber };
  });
}

export async function resetStudentAccountPassword(
  input: StudentAccountPasswordInput,
  actor: SessionUser,
  requestId: string,
): Promise<void> {
  const rows = await db
    .select({ id: users.id, role: users.role, studentId: users.studentId })
    .from(users)
    .where(eq(users.id, input.userId))
    .limit(1);

  const account = rows[0];
  if (!account || account.role !== "student" || !account.studentId) {
    throw new AppError("NOT_FOUND", "The portal account does not exist.");
  }

  const passwordHash = await hashPassword(input.password);

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ passwordHash, mustChangePassword: true, updatedAt: new Date() })
      .where(eq(users.id, account.id));

    await writeAudit(tx, {
      requestId,
      actorUserId: actor.id,
      actorRole: actor.role,
      action: "student_account.password_reset",
      entityType: "user",
      entityId: account.id,
      summary: `Reset portal password for ${input.studentNumber}`,
      before: null,
      after: { mustChangePassword: true },
    });
  });
}

export async function setStudentAccountActive(
  userId: string,
  active: boolean,
  studentNumber: string,
  actor: SessionUser,
  requestId: string,
): Promise<void> {
  const rows = await db
    .select({ id: users.id, role: users.role, isActive: users.isActive })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  const account = rows[0];
  if (!account || account.role !== "student") {
    throw new AppError("NOT_FOUND", "The portal account does not exist.");
  }

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ isActive: active, updatedAt: new Date() })
      .where(eq(users.id, account.id));

    await writeAudit(tx, {
      requestId,
      actorUserId: actor.id,
      actorRole: actor.role,
      action: active ? "student_account.activated" : "student_account.deactivated",
      entityType: "user",
      entityId: account.id,
      summary: `${active ? "Activated" : "Deactivated"} portal account for ${studentNumber}`,
      before: { isActive: account.isActive },
      after: { isActive: active },
    });
  });
}
