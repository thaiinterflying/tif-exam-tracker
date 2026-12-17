import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { users } from "@/db/schema";
import { db } from "@/lib/db";
import {
  changeAccountRole,
  changeOwnPassword,
  createAccount,
  resetAccountPassword,
  setAccountActive,
} from "@/modules/accounts/accounts.service";
import { verifyPassword } from "@/modules/auth/password";
import { closeDatabase, resetDatabase } from "@/test/db";
import {
  createStudentFixture,
  createStudentUserFixture,
  createUserFixture,
  FIXTURE_PASSWORD,
  seedLookups,
} from "@/test/fixtures";

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await closeDatabase();
});

describe("account administration (BR-033, BR-034, BR-053)", () => {
  it("creates an account that must change its password", async () => {
    const admin = await createUserFixture("admin");

    const { userId } = await createAccount(
      {
        name: "New Staff",
        email: "new.staff@tif.ac.th",
        role: "staff",
        password: "Initial-Password-123",
      },
      admin,
      "req-account-create",
    );

    const rows = await db.select().from(users).where(eq(users.id, userId));
    expect(rows[0]?.mustChangePassword).toBe(true);
    expect(rows[0]?.isActive).toBe(true);
    await expect(
      verifyPassword(rows[0]!.passwordHash, "Initial-Password-123"),
    ).resolves.toBe(true);
  });

  it("rejects a duplicate email and a weak password", async () => {
    const admin = await createUserFixture("admin");

    await expect(
      createAccount(
        {
          name: "Duplicate",
          email: admin.email.toUpperCase(),
          role: "staff",
          password: "Initial-Password-123",
        },
        admin,
        "req-account-dup",
      ),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    await expect(
      createAccount(
        {
          name: "Weak Password",
          email: "weak@tif.ac.th",
          role: "staff",
          password: "short",
        },
        admin,
        "req-account-weak",
      ),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("blocks self-deactivation and self role changes", async () => {
    const admin = await createUserFixture("admin");

    await expect(
      setAccountActive(admin.id, false, admin, "req-self-deactivate"),
    ).rejects.toMatchObject({ code: "CONFLICT" });

    await expect(
      changeAccountRole(admin.id, "staff", admin, "req-self-role"),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it.each(["staff", "admin"] as const)("does not change a student account to %s", async (role) => {
    await seedLookups();
    const admin = await createUserFixture("admin");
    const student = await createStudentFixture();
    const target = await createStudentUserFixture(student.id);

    await expect(changeAccountRole(target.id, role, admin, "req-student-role")).rejects.toMatchObject({
      code: "FORBIDDEN",
    });

    const [account] = await db
      .select({ role: users.role, studentId: users.studentId })
      .from(users)
      .where(eq(users.id, target.id));
    expect(account).toEqual({ role: "student", studentId: student.id });
  });

  it("can still promote staff and demote another administrator", async () => {
    const admin = await createUserFixture("admin");
    const target = await createUserFixture("staff");

    await changeAccountRole(target.id, "admin", admin, "req-staff-promote");
    const readRole = () => db.select({ role: users.role }).from(users).where(eq(users.id, target.id));
    await expect(readRole()).resolves.toEqual([{ role: "admin" }]);

    await changeAccountRole(target.id, "staff", admin, "req-admin-demote");
    await expect(readRole()).resolves.toEqual([{ role: "staff" }]);
  });

  it("deactivates another account immediately", async () => {
    const admin = await createUserFixture("admin");
    const target = await createUserFixture("staff");

    await setAccountActive(target.id, false, admin, "req-deactivate");

    const rows = await db.select().from(users).where(eq(users.id, target.id));
    expect(rows[0]?.isActive).toBe(false);
  });

  it("resets a password and forces a change", async () => {
    const admin = await createUserFixture("admin");
    const target = await createUserFixture("staff");

    await resetAccountPassword(target.id, "Reset-Password-456", admin, "req-reset");

    const rows = await db.select().from(users).where(eq(users.id, target.id));
    expect(rows[0]?.mustChangePassword).toBe(true);
    await expect(
      verifyPassword(rows[0]!.passwordHash, "Reset-Password-456"),
    ).resolves.toBe(true);
  });

  it("changes an own password only after verifying the current one", async () => {
    const staff = await createUserFixture("staff");

    await expect(
      changeOwnPassword("wrong-current-password", "Replacement-Password-1", staff, "req-bad"),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    await changeOwnPassword(
      FIXTURE_PASSWORD,
      "Replacement-Password-1",
      staff,
      "req-good",
    );

    const rows = await db.select().from(users).where(eq(users.id, staff.id));
    expect(rows[0]?.mustChangePassword).toBe(false);
    await expect(
      verifyPassword(rows[0]!.passwordHash, "Replacement-Password-1"),
    ).resolves.toBe(true);
  });
});
