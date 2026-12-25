import { count, eq } from "drizzle-orm";

import { students, trainingCourses } from "@/db/schema";
import { db } from "@/lib/db";
import { AppError, hasDatabaseCode } from "@/lib/errors";
import { writeAudit } from "@/modules/audit/audit.service";
import type { SessionUser } from "@/modules/auth/guards";

import type { CourseCreateInput, CourseUpdateInput } from "./courses.schema";

const FIELD_ERROR_MESSAGE = "Check the highlighted fields.";

function duplicateCourseError(): AppError {
  return new AppError("VALIDATION_ERROR", FIELD_ERROR_MESSAGE, {
    fieldErrors: { code: ["This course code is already in use."] },
  });
}

function courseInUseError(studentCount: number): AppError {
  return new AppError(
    "CONFLICT",
    `This course cannot be deleted because ${studentCount} student${studentCount === 1 ? " is" : "s are"} assigned to it. Deactivate it instead.`,
  );
}

export async function createCourse(
  input: CourseCreateInput,
  actor: SessionUser,
  requestId: string,
): Promise<{ code: string }> {
  try {
    return await db.transaction(async (tx) => {
      const existing = await tx
        .select({ code: trainingCourses.code })
        .from(trainingCourses)
        .where(eq(trainingCourses.code, input.code))
        .limit(1);

      if (existing.length > 0) throw duplicateCourseError();

      const inserted = await tx
        .insert(trainingCourses)
        .values({
          code: input.code,
          name: input.name,
          sortOrder: input.sortOrder,
          isActive: input.isActive,
        })
        .returning({ code: trainingCourses.code });

      const course = inserted[0];
      if (!course) throw new Error("The course could not be created.");

      await writeAudit(tx, {
        requestId,
        actorUserId: actor.id,
        actorRole: actor.role,
        action: "course.created",
        entityType: "course",
        entityId: course.code,
        summary: `Created course ${course.code}`,
        after: {
          code: input.code,
          name: input.name,
          sortOrder: input.sortOrder,
          isActive: input.isActive,
        },
      });

      return { code: course.code };
    });
  } catch (error) {
    if (hasDatabaseCode(error) && error.code === "23505") {
      throw duplicateCourseError();
    }
    throw error;
  }
}

export async function updateCourse(
  input: CourseUpdateInput,
  actor: SessionUser,
  requestId: string,
): Promise<{ code: string }> {
  try {
    return await db.transaction(async (tx) => {
      const existingRows = await tx
        .select({
          code: trainingCourses.code,
          name: trainingCourses.name,
          sortOrder: trainingCourses.sortOrder,
          isActive: trainingCourses.isActive,
        })
        .from(trainingCourses)
        .where(eq(trainingCourses.code, input.originalCode))
        .limit(1);

      const existing = existingRows[0];
      if (!existing) {
        throw new AppError("NOT_FOUND", "The course does not exist.");
      }

      if (input.code !== input.originalCode) {
        const collision = await tx
          .select({ code: trainingCourses.code })
          .from(trainingCourses)
          .where(eq(trainingCourses.code, input.code))
          .limit(1);

        if (collision.length > 0) throw duplicateCourseError();
      }

      // `students.course_code` uses ON UPDATE CASCADE, so renaming `code` updates
      // referencing student rows automatically inside the same transaction.
      await tx
        .update(trainingCourses)
        .set({
          code: input.code,
          name: input.name,
          sortOrder: input.sortOrder,
          isActive: input.isActive,
          updatedAt: new Date(),
        })
        .where(eq(trainingCourses.code, input.originalCode));

      await writeAudit(tx, {
        requestId,
        actorUserId: actor.id,
        actorRole: actor.role,
        action: "course.updated",
        entityType: "course",
        entityId: input.code,
        summary:
          input.code === input.originalCode
            ? `Updated course ${input.code}`
            : `Updated course ${input.originalCode} to ${input.code}`,
        before: {
          code: existing.code,
          name: existing.name,
          sortOrder: existing.sortOrder,
          isActive: existing.isActive,
        },
        after: {
          code: input.code,
          name: input.name,
          sortOrder: input.sortOrder,
          isActive: input.isActive,
        },
      });

      return { code: input.code };
    });
  } catch (error) {
    if (hasDatabaseCode(error) && error.code === "23505") {
      throw duplicateCourseError();
    }
    throw error;
  }
}

export async function deleteCourse(
  code: string,
  actor: SessionUser,
  requestId: string,
): Promise<{ code: string }> {
  try {
    return await db.transaction(async (tx) => {
      const existingRows = await tx
        .select({
          code: trainingCourses.code,
          name: trainingCourses.name,
          sortOrder: trainingCourses.sortOrder,
          isActive: trainingCourses.isActive,
        })
        .from(trainingCourses)
        .where(eq(trainingCourses.code, code))
        .limit(1);

      const existing = existingRows[0];
      if (!existing) {
        throw new AppError("NOT_FOUND", "The course does not exist.");
      }

      const usageRows = await tx
        .select({ value: count() })
        .from(students)
        .where(eq(students.courseCode, code));

      const studentCount = Number(usageRows[0]?.value ?? 0);
      if (studentCount > 0) {
        throw courseInUseError(studentCount);
      }

      await tx.delete(trainingCourses).where(eq(trainingCourses.code, code));

      await writeAudit(tx, {
        requestId,
        actorUserId: actor.id,
        actorRole: actor.role,
        action: "course.deleted",
        entityType: "course",
        entityId: existing.code,
        summary: `Deleted course ${existing.code}`,
        before: {
          code: existing.code,
          name: existing.name,
          sortOrder: existing.sortOrder,
          isActive: existing.isActive,
        },
      });

      return { code: existing.code };
    });
  } catch (error) {
    if (hasDatabaseCode(error) && error.code === "23503") {
      throw new AppError(
        "CONFLICT",
        "This course cannot be deleted because students are assigned to it. Deactivate it instead.",
      );
    }
    throw error;
  }
}
