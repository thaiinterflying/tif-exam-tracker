import { and, eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { auditLog, students, trainingCourses } from "@/db/schema";
import { db } from "@/lib/db";
import { listCoursesWithUsage } from "@/modules/courses/courses.repository";
import { createCourse, deleteCourse, updateCourse } from "@/modules/courses/courses.service";
import { closeDatabase, resetDatabase } from "@/test/db";
import { createStudentFixture, createUserFixture, seedLookups } from "@/test/fixtures";

beforeEach(async () => {
  await resetDatabase();
  await seedLookups();
});

afterAll(async () => {
  await closeDatabase();
});

describe("courses management integration", () => {
  it("creates a course and writes an audit row", async () => {
    const admin = await createUserFixture("admin");

    const result = await createCourse(
      {
        code: "ATPL-INT",
        name: "ATPL Integrated",
        sortOrder: 2,
        isActive: true,
      },
      admin,
      "req-course-create",
    );

    expect(result.code).toBe("ATPL-INT");

    const rows = await db
      .select()
      .from(trainingCourses)
      .where(eq(trainingCourses.code, "ATPL-INT"));
    expect(rows).toHaveLength(1);
    expect(rows[0]?.name).toBe("ATPL Integrated");
    expect(rows[0]?.sortOrder).toBe(2);
    expect(rows[0]?.isActive).toBe(true);

    const audit = await db
      .select()
      .from(auditLog)
      .where(
        and(eq(auditLog.action, "course.created"), eq(auditLog.requestId, "req-course-create")),
      );
    expect(audit).toHaveLength(1);
    expect(audit[0]?.entityId).toBe("ATPL-INT");
  });

  it("rejects creating a duplicate course code", async () => {
    const admin = await createUserFixture("admin");

    await expect(
      createCourse(
        { code: "CPL", name: "Duplicate CPL", sortOrder: 1, isActive: true },
        admin,
        "req-course-dup",
      ),
    ).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      fieldErrors: { code: ["This course code is already in use."] },
    });
  });

  it("updates a course and cascades code renames to assigned students", async () => {
    const admin = await createUserFixture("admin");
    const student = await createStudentFixture(["CPL(A)"]);

    await updateCourse(
      {
        originalCode: "CPL",
        code: "CPL-NEW",
        name: "Commercial Pilot Licence (Updated)",
        sortOrder: 5,
        isActive: false,
      },
      admin,
      "req-course-update",
    );

    const [updatedStudent] = await db
      .select({ courseCode: students.courseCode })
      .from(students)
      .where(eq(students.id, student.id));
    expect(updatedStudent?.courseCode).toBe("CPL-NEW");

    const usage = await listCoursesWithUsage();
    const renamed = usage.find((row) => row.code === "CPL-NEW");
    expect(renamed).toMatchObject({
      code: "CPL-NEW",
      name: "Commercial Pilot Licence (Updated)",
      sortOrder: 5,
      isActive: false,
      studentCount: 1,
    });

    const audit = await db
      .select()
      .from(auditLog)
      .where(
        and(eq(auditLog.action, "course.updated"), eq(auditLog.requestId, "req-course-update")),
      );
    expect(audit).toHaveLength(1);
  });

  it("blocks deleting a course that is assigned to students", async () => {
    const admin = await createUserFixture("admin");
    await createStudentFixture(["CPL(A)"]);

    await expect(deleteCourse("CPL", admin, "req-course-del-blocked")).rejects.toMatchObject({
      code: "CONFLICT",
    });

    const remaining = await db
      .select()
      .from(trainingCourses)
      .where(eq(trainingCourses.code, "CPL"));
    expect(remaining).toHaveLength(1);
  });

  it("deletes an unused course and writes an audit row", async () => {
    const admin = await createUserFixture("admin");

    await createCourse(
      { code: "TEMP", name: "Temporary Course", sortOrder: 9, isActive: false },
      admin,
      "req-course-temp",
    );

    await deleteCourse("TEMP", admin, "req-course-del-ok");

    const remaining = await db
      .select()
      .from(trainingCourses)
      .where(eq(trainingCourses.code, "TEMP"));
    expect(remaining).toHaveLength(0);

    const audit = await db
      .select()
      .from(auditLog)
      .where(
        and(eq(auditLog.action, "course.deleted"), eq(auditLog.requestId, "req-course-del-ok")),
      );
    expect(audit).toHaveLength(1);
  });
});
