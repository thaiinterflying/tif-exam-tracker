import "server-only";

import { cache } from "react";
import { eq } from "drizzle-orm";
import { forbidden, redirect } from "next/navigation";

import { users } from "@/db/schema";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import type { ActionError } from "@/lib/action-result";
import { isStudentPortalEnabled } from "@/modules/student-portal/portal-settings";

import { auth } from "./index";
import { isAppRole, type AppRole } from "./roles";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: AppRole;
  mustChangePassword: boolean;
  isActive: boolean;
  studentId: string | null;
};

/**
 * Re-reads the account from the database on every request so a deactivated account or a
 * changed role takes effect immediately (BR-032/BR-049). `cache()` deduplicates the read
 * within one server render or action invocation.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;

  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      role: users.role,
      isActive: users.isActive,
      mustChangePassword: users.mustChangePassword,
      studentId: users.studentId,
    })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);

  const user = rows[0];
  if (!user || !user.isActive || !isAppRole(user.role)) return null;
  if (user.role === "student" && !(await isStudentPortalEnabled())) return null;

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    isActive: user.isActive,
    mustChangePassword: user.mustChangePassword,
    studentId: user.studentId,
  };
});

/** Page guard: anonymous visitors are sent to sign-in with an internal callback URL. */
export async function requireUser(callbackUrl = "/dashboard"): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    const safe =
      callbackUrl.startsWith("/") && !callbackUrl.startsWith("//") ? callbackUrl : "/dashboard";
    redirect(`/sign-in?callbackUrl=${encodeURIComponent(safe)}`);
  }
  return user;
}

/**
 * Student page guard. Anonymous or expired sessions go to the dedicated student sign-in
 * page rather than the staff page (DC-013); a non-student session is forbidden.
 */
export async function requireStudent(callbackUrl = "/my/progress"): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    const safe =
      callbackUrl.startsWith("/") && !callbackUrl.startsWith("//") ? callbackUrl : "/my/progress";
    redirect(`/student/sign-in?callbackUrl=${encodeURIComponent(safe)}`);
  }
  if (user.role !== "student") forbidden();
  return user;
}

/** Page guard for role-restricted routes. Renders the 403 screen for wrong roles. */
export async function requireRole(...roles: AppRole[]): Promise<SessionUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) forbidden();
  return user;
}

/** Action guard: returns a typed ActionResult error instead of redirecting. */
export function actionAuthError(user: SessionUser | null, requestId: string): ActionError | null {
  if (user) return null;
  return {
    code: "UNAUTHENTICATED",
    message: "Your session has ended. Sign in again.",
    requestId,
  };
}

export function actionRoleError(
  user: SessionUser,
  roles: readonly AppRole[],
  requestId: string,
): ActionError | null {
  if (roles.includes(user.role)) return null;
  return {
    code: "FORBIDDEN",
    message: "You do not have permission to perform this action.",
    requestId,
  };
}

export function assertRole(user: SessionUser, roles: readonly AppRole[]): void {
  if (!roles.includes(user.role)) {
    throw new AppError("FORBIDDEN", "You do not have permission to perform this action.");
  }
}

/** Server-action guard: throws a typed AppError instead of redirecting. */
export async function requireActionUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AppError("UNAUTHENTICATED", "Your session has ended. Sign in again.");
  }
  return user;
}

export async function requireActionRole(...roles: AppRole[]): Promise<SessionUser> {
  const user = await requireActionUser();
  if (!roles.includes(user.role)) {
    throw new AppError("FORBIDDEN", "You do not have permission to perform this action.");
  }
  return user;
}
