import type { AppRole } from "./roles";

export type Permission =
  | "students:read"
  | "students:create"
  | "students:update"
  | "students:archive"
  | "attempts:read"
  | "attempts:create"
  | "attempts:create-own"
  | "attempts:verify"
  | "attempts:reopen"
  | "attempts:correct"
  | "attempts:manage-deleted"
  | "slips:read"
  | "slips:upload"
  | "slips:upload-own"
  | "records:read"
  | "reports:export"
  | "catalogue:read"
  | "accounts:manage"
  | "audit:read"
  | "notifications:own"
  | "notifications:outbox"
  | "settings:catalogue-version";

const permissionsByRole: Record<AppRole, readonly Permission[]> = {
  admin: [
    "students:read",
    "students:create",
    "students:update",
    "students:archive",
    "attempts:read",
    "attempts:create",
    "attempts:verify",
    "attempts:reopen",
    "attempts:correct",
    "attempts:manage-deleted",
    "slips:read",
    "slips:upload",
    "records:read",
    "reports:export",
    "catalogue:read",
    "accounts:manage",
    "audit:read",
    "notifications:own",
    "notifications:outbox",
    "settings:catalogue-version",
  ],
  staff: [
    "students:read",
    "attempts:read",
    "attempts:create",
    "attempts:verify",
    "attempts:correct",
    "slips:read",
    "slips:upload",
    "records:read",
    "reports:export",
    "catalogue:read",
    "notifications:own",
    "notifications:outbox",
  ],
  student: [
    "attempts:read",
    "attempts:create-own",
    "slips:read",
    "slips:upload-own",
    "catalogue:read",
    "notifications:own",
  ],
};

export function can(role: AppRole, permission: Permission): boolean {
  return permissionsByRole[role].includes(permission);
}

export function canAny(role: AppRole, permissions: readonly Permission[]): boolean {
  return permissions.some((permission) => can(role, permission));
}

export function isAdmin(role: AppRole): boolean {
  return role === "admin";
}

export function isStaffOrAdmin(role: AppRole): boolean {
  return role === "admin" || role === "staff";
}

/** Landing route per role after sign-in. Students are feature-flagged in Phase 1. */
export function defaultLandingFor(role: AppRole): string {
  return role === "student" ? "/my/progress" : "/dashboard";
}
