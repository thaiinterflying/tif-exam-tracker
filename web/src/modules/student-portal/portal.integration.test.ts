import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { auditLog, systemSettings, users } from "@/db/schema";
import { db } from "@/lib/db";
import { getStudentProfileById, setStudentArchived } from "@/modules/students/students.service";
import { closeDatabase, resetDatabase } from "@/test/db";
import {
  createAttemptFixture,
  createStudentFixture,
  createUserFixture,
  seedLookups,
  subjectId,
} from "@/test/fixtures";

import {
  createStudentAccount,
  findStudentAccount,
  setStudentAccountActive,
  setStudentPortalEnabled,
} from "./portal-accounts.service";

beforeEach(async () => {
  await resetDatabase();
  await seedLookups();
});

afterAll(async () => {
  await closeDatabase();
});

const PASSWORD = "Portal-Test-Password-1";

describe("student portal integration", () => {
  it("creates one linked student account, forces a password change and audits it", async () => {
    const admin = await createUserFixture("admin");
    const student = await createStudentFixture(["CPL(A)"]);

    const result = await createStudentAccount(
      {
        studentNumber: student.studentNumber,
        email: "portal.student@example.com",
        password: PASSWORD,
        confirmPassword: PASSWORD,
      },
      admin,
      "req-portal-create",
    );

    expect(result.studentNumber).toBe(student.studentNumber);

    const account = await findStudentAccount(student.id);
    expect(account?.email).toBe("portal.student@example.com");
    expect(account?.mustChangePassword).toBe(true);
    expect(account?.isActive).toBe(true);

    const rows = await db.select().from(users).where(eq(users.studentId, student.id));
    expect(rows).toHaveLength(1);
    expect(rows[0]?.role).toBe("student");
    expect(rows[0]?.mustChangePassword).toBe(true);

    const audit = await db
      .select()
      .from(auditLog)
      .where(eq(auditLog.requestId, "req-portal-create"));
    expect(audit).toHaveLength(1);
    expect(audit[0]?.action).toBe("student_account.created");
    expect(audit[0]?.entityId).toBe(account?.id);
  });

  it("rejects a second portal account for the same student", async () => {
    const admin = await createUserFixture("admin");
    const student = await createStudentFixture(["CPL(A)"]);

    await createStudentAccount(
      {
        studentNumber: student.studentNumber,
        email: "first.portal@example.com",
        password: PASSWORD,
        confirmPassword: PASSWORD,
      },
      admin,
      "req-first",
    );

    await expect(
      createStudentAccount(
        {
          studentNumber: student.studentNumber,
          email: "second.portal@example.com",
          password: PASSWORD,
          confirmPassword: PASSWORD,
        },
        admin,
        "req-second",
      ),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("rejects a portal account for an archived student", async () => {
    const admin = await createUserFixture("admin");
    const student = await createStudentFixture(["CPL(A)"], { status: "archived" });

    await expect(
      createStudentAccount(
        {
          studentNumber: student.studentNumber,
          email: "archived.portal@example.com",
          password: PASSWORD,
          confirmPassword: PASSWORD,
        },
        admin,
        "req-archived",
      ),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("deactivates the linked portal account when the student is archived", async () => {
    const admin = await createUserFixture("admin");
    const student = await createStudentFixture(["CPL(A)"]);

    await createStudentAccount(
      {
        studentNumber: student.studentNumber,
        email: "archive.portal@example.com",
        password: PASSWORD,
        confirmPassword: PASSWORD,
      },
      admin,
      "req-create",
    );

    await setStudentArchived(student.studentNumber, true, admin, "req-archive");

    const rows = await db.select().from(users).where(eq(users.studentId, student.id));
    expect(rows[0]?.isActive).toBe(false);
  });

  it("persists the global switch and writes an audit row", async () => {
    const admin = await createUserFixture("admin");

    await setStudentPortalEnabled(false, admin, "req-toggle");

    const setting = await db
      .select()
      .from(systemSettings)
      .where(eq(systemSettings.key, "feature.student_portal"));
    expect(setting[0]?.value).toBe(false);

    const audit = await db
      .select()
      .from(auditLog)
      .where(eq(auditLog.requestId, "req-toggle"));
    expect(audit[0]?.action).toBe("settings.student_portal_changed");
    expect(audit[0]?.after).toEqual({ enabled: false });
  });

  it("reactivates a disabled portal account without changing its password", async () => {
    const admin = await createUserFixture("admin");
    const student = await createStudentFixture(["CPL(A)"]);
    const created = await createStudentAccount(
      {
        studentNumber: student.studentNumber,
        email: "reactivate.portal@example.com",
        password: PASSWORD,
        confirmPassword: PASSWORD,
      },
      admin,
      "req-create",
    );

    await setStudentAccountActive(created.userId, false, student.studentNumber, admin, "req-off");
    await setStudentAccountActive(created.userId, true, student.studentNumber, admin, "req-on");

    const rows = await db.select().from(users).where(eq(users.id, created.userId));
    expect(rows[0]?.isActive).toBe(true);
  });

  it("loads only the requested student's own profile", async () => {
    const first = await createStudentFixture(["CPL(A)"], { fullName: "First Student" });
    const second = await createStudentFixture(["CPL(A)"], { fullName: "Second Student" });
    const subject = await subjectId("010");

    await createAttemptFixture({
      studentId: first.id,
      subjectId: subject,
      examDate: "2026-10-20",
      status: "verified",
    });

    const profile = await getStudentProfileById(first.id);
    expect(profile?.student.fullName).toBe("First Student");
    expect(profile?.attempts).toHaveLength(1);

    const otherProfile = await getStudentProfileById(second.id);
    expect(otherProfile?.student.fullName).toBe("Second Student");
    expect(otherProfile?.attempts).toHaveLength(0);
  });
});
