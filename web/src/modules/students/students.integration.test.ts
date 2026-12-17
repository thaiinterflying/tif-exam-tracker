import { and, eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { auditLog, studentExamTypes, students } from "@/db/schema";
import { db } from "@/lib/db";
import {
  createStudent,
  getStudentProfile,
  setStudentArchived,
  updateStudent,
} from "@/modules/students/students.service";
import { closeDatabase, resetDatabase } from "@/test/db";
import { createStudentFixture, createUserFixture, seedLookups } from "@/test/fixtures";

beforeEach(async () => {
  await resetDatabase();
  await seedLookups();
});

afterAll(async () => {
  await closeDatabase();
});

describe("student registry integration", () => {
  it("creates a student, assigns exam types and writes an audit row", async () => {
    const admin = await createUserFixture("admin");

    const result = await createStudent(
      {
        studentNumber: "S-2026-001",
        fullName: "Anan Example",
        email: "anan@example.com",
        courseCode: "CPL",
        examTypeCodes: ["CPL(A)"],
      },
      admin,
      "req-create",
    );

    expect(result.studentNumber).toBe("S-2026-001");

    const rows = await db
      .select()
      .from(students)
      .where(eq(students.studentNumber, "S-2026-001"));
    expect(rows).toHaveLength(1);
    expect(rows[0]?.status).toBe("active");

    const types = await db
      .select()
      .from(studentExamTypes)
      .where(eq(studentExamTypes.studentId, rows[0]!.id));
    expect(types.map((row) => row.categoryCode)).toEqual(["CPL(A)"]);

    const audit = await db
      .select()
      .from(auditLog)
      .where(and(eq(auditLog.action, "student.created"), eq(auditLog.requestId, "req-create")));
    expect(audit).toHaveLength(1);
    expect(audit[0]?.entityId).toBe(rows[0]!.id);
  });

  it("rejects a duplicate student number with a field error", async () => {
    const admin = await createUserFixture("admin");
    await createStudentFixture(["CPL(A)"]);

    await expect(
      createStudent(
        {
          studentNumber: "S-2026-002",
          fullName: "First Student",
          email: "first@example.com",
          courseCode: "CPL",
          examTypeCodes: ["CPL(A)"],
        },
        admin,
        "req-1",
      ),
    ).resolves.toBeDefined();

    await expect(
      createStudent(
        {
          studentNumber: "S-2026-002",
          fullName: "Second Student",
          email: "second@example.com",
          courseCode: "CPL",
          examTypeCodes: ["CPL(A)"],
        },
        admin,
        "req-2",
      ),
    ).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      fieldErrors: { studentNumber: ["This student number is already in use."] },
    });
  });

  it("rejects a duplicate email case-insensitively", async () => {
    const admin = await createUserFixture("admin");
    await createStudentFixture(["CPL(A)"], { email: "taken@example.com" });

    await expect(
      createStudent(
        {
          studentNumber: "S-2026-003",
          fullName: "Third Student",
          email: "TAKEN@example.com",
          courseCode: "CPL",
          examTypeCodes: ["CPL(A)"],
        },
        admin,
        "req-3",
      ),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("archives and restores a student without deleting history", async () => {
    const admin = await createUserFixture("admin");
    const student = await createStudentFixture(["CPL(A)"]);

    await setStudentArchived(student.studentNumber, true, admin, "req-archive");
    const archived = await db
      .select()
      .from(students)
      .where(eq(students.id, student.id));
    expect(archived[0]?.status).toBe("archived");
    expect(archived[0]?.archivedAt).not.toBeNull();

    await setStudentArchived(student.studentNumber, false, admin, "req-restore");
    const restored = await db
      .select()
      .from(students)
      .where(eq(students.id, student.id));
    expect(restored[0]?.status).toBe("active");
    expect(restored[0]?.archivedAt).toBeNull();

    const audit = await db.select().from(auditLog);
    expect(audit.map((row) => row.action)).toEqual(
      expect.arrayContaining(["student.archived", "student.restored"]),
    );
  });

  it("replaces exam types on update and keeps the student number immutable", async () => {
    const admin = await createUserFixture("admin");
    const student = await createStudentFixture(["CPL(A)"]);

    await updateStudent(
      student.studentNumber,
      {
        fullName: "Updated Name",
        email: student.email,
        courseCode: "CPL",
        examTypeCodes: ["CPL(A)", "MER"],
      },
      admin,
      "req-update",
    );

    const refetched = await db
      .select({ studentNumber: students.studentNumber, fullName: students.fullName })
      .from(students)
      .where(eq(students.id, student.id));
    expect(refetched[0]?.studentNumber).toBe(student.studentNumber);
    expect(refetched[0]?.fullName).toBe("Updated Name");

    const types = await db
      .select({ code: studentExamTypes.categoryCode })
      .from(studentExamTypes)
      .where(eq(studentExamTypes.studentId, student.id));
    expect(new Set(types.map((row) => row.code))).toEqual(new Set(["CPL(A)", "MER"]));
  });

  it("computes the profile window and verified progress", async () => {
    const student = await createStudentFixture(["CPL(A)"]);
    const { createAttemptFixture, subjectId } = await import("@/test/fixtures");
    const airLaw = await subjectId("010");
    const meteorology = await subjectId("050");

    await createAttemptFixture({
      studentId: student.id,
      subjectId: airLaw,
      status: "verified",
      result: "pass",
      examDate: "2026-10-20",
    });
    await createAttemptFixture({
      studentId: student.id,
      subjectId: meteorology,
      status: "awaiting_verification",
      result: "pass",
      examDate: "2026-11-01",
    });

    const profile = await getStudentProfile(student.studentNumber);
    expect(profile).not.toBeNull();
    const section = profile!.sections.find((item) => item.code === "CPL(A)");
    expect(section?.firstExamDate).toBe("2026-10-20");
    expect(section?.deadline).toBe("2028-04-30");
    expect(section?.verifiedPasses).toBe(1);
    expect(section?.totalSubjects).toBe(2);
    expect(section?.progress.windowStatus).toBe("in_progress");
    expect(section?.provisional).toBe(false);
  });
});
