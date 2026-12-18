import { and, eq, isNull, ne } from "drizzle-orm";

import {
  examAttempts,
  examCategories,
  studentExamTypes,
  students,
  trainingCourses,
  users,
} from "@/db/schema";
import { db } from "@/lib/db";
import { hasDatabaseCode } from "@/lib/errors";
import { AppError } from "@/lib/errors";
import { todayInBangkok, completionDeadline, monthKeyOf } from "@/lib/dates";
import { writeAudit } from "@/modules/audit/audit.service";
import type { SessionUser } from "@/modules/auth/guards";
import {
  computeCategoryProgress,
  MER_CATEGORY_CODE,
  type CategoryProgress,
} from "@/modules/progress/calculations";

import {
  listActiveSubjectsByCategory,
  listAllCategories,
  listStudentAttempts,
  listStudentExamTypes,
  findStudentByNumber,
  findStudentById,
  type StudentAttemptRow,
  type StudentProfileRow,
} from "./students.repository";
import type { StudentCreateInput, StudentUpdateInput } from "./students.schema";

const UNIQUE_FIELD_ERROR = "Check the highlighted fields.";

function duplicateError(field: "studentNumber" | "email" | "studentExercise"): AppError {
  const messages: Record<typeof field, string> = {
    studentNumber: "This student number is already in use.",
    email: "This email address is already in use.",
    studentExercise: "This record already exists.",
  };

  return new AppError("VALIDATION_ERROR", UNIQUE_FIELD_ERROR, {
    fieldErrors: { [field]: [messages[field]] },
  });
}

async function assertCourseExists(courseCode: string): Promise<void> {
  const rows = await db
    .select({ code: trainingCourses.code })
    .from(trainingCourses)
    .where(and(eq(trainingCourses.code, courseCode), eq(trainingCourses.isActive, true)))
    .limit(1);

  if (rows.length === 0) {
    throw new AppError("VALIDATION_ERROR", UNIQUE_FIELD_ERROR, {
      fieldErrors: { courseCode: ["Choose an active course."] },
    });
  }
}

async function assertExamTypesExist(codes: readonly string[]): Promise<void> {
  const rows = await db
    .select({ code: examCategories.code })
    .from(examCategories)
    .where(eq(examCategories.isActive, true));

  const active = new Set(rows.map((row) => row.code));
  const invalid = codes.filter((code) => !active.has(code));

  if (invalid.length > 0) {
    throw new AppError("VALIDATION_ERROR", UNIQUE_FIELD_ERROR, {
      fieldErrors: { examTypeCodes: [`Unknown or inactive exam type: ${invalid.join(", ")}.`] },
    });
  }
}

export async function createStudent(
  input: StudentCreateInput,
  actor: SessionUser,
  requestId: string,
): Promise<{ studentNumber: string }> {
  await assertCourseExists(input.courseCode);
  await assertExamTypesExist(input.examTypeCodes);

  try {
    const result = await db.transaction(async (tx) => {
      const numberTaken = await tx
        .select({ id: students.id })
        .from(students)
        .where(eq(students.studentNumber, input.studentNumber))
        .limit(1);
      if (numberTaken.length > 0) throw duplicateError("studentNumber");

      const emailTaken = await tx
        .select({ id: students.id })
        .from(students)
        .where(eq(students.email, input.email))
        .limit(1);
      if (emailTaken.length > 0) throw duplicateError("email");

      const inserted = await tx
        .insert(students)
        .values({
          studentNumber: input.studentNumber,
          fullName: input.fullName,
          email: input.email,
          courseCode: input.courseCode,
          aspeqUsername: input.aspeqUsername ?? null,
          status: "active",
          createdBy: actor.id,
          updatedBy: actor.id,
        })
        .returning({ id: students.id, studentNumber: students.studentNumber });

      const student = inserted[0];
      if (!student) throw new Error("The student record was not created.");

      await tx.insert(studentExamTypes).values(
        input.examTypeCodes.map((categoryCode) => ({
          studentId: student.id,
          categoryCode,
          assignedBy: actor.id,
        })),
      );

      await writeAudit(tx, {
        requestId,
        actorUserId: actor.id,
        actorRole: actor.role,
        action: "student.created",
        entityType: "student",
        entityId: student.id,
        summary: `Created student ${student.studentNumber}`,
        after: {
          studentNumber: student.studentNumber,
          fullName: input.fullName,
          courseCode: input.courseCode,
          examTypes: input.examTypeCodes,
        },
      });

      return student;
    });

    return { studentNumber: result.studentNumber };
  } catch (error) {
    if (hasDatabaseCode(error) && error.code === "23505") {
      const constraint = error.constraint ?? "";
      if (constraint.includes("student_number")) throw duplicateError("studentNumber");
      if (constraint.includes("email")) throw duplicateError("email");
      throw duplicateError("studentExercise");
    }
    throw error;
  }
}

export async function updateStudent(
  studentNumber: string,
  input: StudentUpdateInput,
  actor: SessionUser,
  requestId: string,
): Promise<void> {
  await assertCourseExists(input.courseCode);
  await assertExamTypesExist(input.examTypeCodes);

  try {
    await db.transaction(async (tx) => {
      const rows = await tx
        .select({ id: students.id, fullName: students.fullName, email: students.email })
        .from(students)
        .where(eq(students.studentNumber, studentNumber))
        .limit(1);

      const student = rows[0];
      if (!student) {
        throw new AppError("NOT_FOUND", "The student record does not exist.");
      }

      const emailTaken = await tx
        .select({ id: students.id })
        .from(students)
        .where(and(eq(students.email, input.email), ne(students.id, student.id)))
        .limit(1);
      if (emailTaken.length > 0) throw duplicateError("email");

      await tx
        .update(students)
        .set({
          fullName: input.fullName,
          email: input.email,
          courseCode: input.courseCode,
          aspeqUsername: input.aspeqUsername ?? null,
          updatedBy: actor.id,
          updatedAt: new Date(),
        })
        .where(eq(students.id, student.id));

      await tx.delete(studentExamTypes).where(eq(studentExamTypes.studentId, student.id));
      await tx.insert(studentExamTypes).values(
        input.examTypeCodes.map((categoryCode) => ({
          studentId: student.id,
          categoryCode,
          assignedBy: actor.id,
        })),
      );

      await writeAudit(tx, {
        requestId,
        actorUserId: actor.id,
        actorRole: actor.role,
        action: "student.updated",
        entityType: "student",
        entityId: student.id,
        summary: `Updated student ${studentNumber}`,
        before: { fullName: student.fullName, email: student.email },
        after: {
          fullName: input.fullName,
          email: input.email,
          courseCode: input.courseCode,
          examTypes: input.examTypeCodes,
        },
      });
    });
  } catch (error) {
    if (hasDatabaseCode(error) && error.code === "23505") {
      throw duplicateError("email");
    }
    throw error;
  }
}

export async function setStudentArchived(
  studentNumber: string,
  archived: boolean,
  actor: SessionUser,
  requestId: string,
): Promise<void> {
  await db.transaction(async (tx) => {
    const rows = await tx
      .select({ id: students.id, status: students.status })
      .from(students)
      .where(eq(students.studentNumber, studentNumber))
      .limit(1);

    const student = rows[0];
    if (!student) {
      throw new AppError("NOT_FOUND", "The student record does not exist.");
    }

    await tx
      .update(students)
      .set({
        status: archived ? "archived" : "active",
        archivedAt: archived ? new Date() : null,
        updatedBy: actor.id,
        updatedAt: new Date(),
      })
      .where(eq(students.id, student.id));

    // An archived student must not keep a working portal login. Restoration does not
    // reactivate the account; an administrator decides that explicitly (DC-006).
    if (archived) {
      await tx
        .update(users)
        .set({ isActive: false, updatedAt: new Date() })
        .where(eq(users.studentId, student.id));
    }

    await writeAudit(tx, {
      requestId,
      actorUserId: actor.id,
      actorRole: actor.role,
      action: archived ? "student.archived" : "student.restored",
      entityType: "student",
      entityId: student.id,
      summary: archived
        ? `Archived student ${studentNumber}`
        : `Restored student ${studentNumber}`,
      before: { status: student.status },
      after: { status: archived ? "archived" : "active" },
    });
  });
}

export type CategorySection = {
  code: string;
  name: string;
  assigned: boolean;
  totalSubjects: number;
  verifiedPasses: number;
  verifiedPassesInWindow: number;
  firstExamDate: string | null;
  deadline: string | null;
  provisional: boolean;
  progress: CategoryProgress;
  months: { month: string; count: number }[];
  subjects: { id: string; code: string; name: string; attempts: StudentAttemptRow[] }[];
  attempts: StudentAttemptRow[];
};

export type StudentProfile = {
  student: StudentProfileRow;
  examTypes: { code: string; name: string }[];
  sections: CategorySection[];
  attempts: StudentAttemptRow[];
};

async function buildStudentProfile(student: StudentProfileRow): Promise<StudentProfile> {
  const [examTypes, attempts, categories, subjectRows] = await Promise.all([
    listStudentExamTypes(student.id),
    listStudentAttempts(student.id),
    listAllCategories(),
    listActiveSubjectsByCategory(),
  ]);

  const today = todayInBangkok();
  const assignedCodes = new Set(examTypes.map((type) => type.code));
  const historyCodes = new Set(attempts.map((attempt) => attempt.categoryCode));
  const sectionCodes = new Set([...assignedCodes, ...historyCodes]);

  const sections: CategorySection[] = [...categories]
    .filter((category) => sectionCodes.has(category.code))
    .map((category) => {
      const categoryAttempts = attempts.filter(
        (attempt) => attempt.categoryCode === category.code,
      );
      const categorySubjects = subjectRows.filter(
        (subject) => subject.categoryCode === category.code,
      );

      const dates = categoryAttempts.map((attempt) => attempt.examDate).sort();
      const firstExamDate = dates[0] ?? null;
      const deadline =
        firstExamDate && category.code !== MER_CATEGORY_CODE
          ? completionDeadline(firstExamDate)
          : null;

      const verifiedSubjectIds = new Set(
        categoryAttempts
          .filter((attempt) => attempt.status === "verified" && attempt.result === "pass")
          .map((attempt) => attempt.subjectId),
      );

      const inWindowSubjectIds = new Set(
        categoryAttempts
          .filter(
            (attempt) =>
              attempt.status === "verified" &&
              attempt.result === "pass" &&
              deadline !== null &&
              attempt.examDate <= deadline,
          )
          .map((attempt) => attempt.subjectId),
      );

      const earliest = [...categoryAttempts].sort((a, b) =>
        a.examDate.localeCompare(b.examDate),
      )[0];
      const provisional = earliest ? earliest.status !== "verified" : false;

      const progress = computeCategoryProgress({
        categoryCode: category.code,
        totalSubjects: categorySubjects.length,
        verifiedPasses: verifiedSubjectIds.size,
        verifiedPassesInWindow: inWindowSubjectIds.size,
        firstExamDate,
        deadline,
        today,
      });

      const monthCounts = new Map<string, number>();
      for (const attempt of categoryAttempts) {
        const key = monthKeyOf(attempt.examDate);
        monthCounts.set(key, (monthCounts.get(key) ?? 0) + 1);
      }

      return {
        code: category.code,
        name: category.name,
        assigned: assignedCodes.has(category.code),
        totalSubjects: categorySubjects.length,
        verifiedPasses: verifiedSubjectIds.size,
        verifiedPassesInWindow: inWindowSubjectIds.size,
        firstExamDate,
        deadline,
        provisional,
        progress,
        months: [...monthCounts.entries()]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([month, count]) => ({ month, count })),
        subjects: categorySubjects.map((subject) => ({
          id: subject.id,
          code: subject.code,
          name: subject.name,
          attempts: categoryAttempts.filter((attempt) => attempt.subjectId === subject.id),
        })),
        attempts: categoryAttempts,
      };
    });

  return { student, examTypes, sections, attempts };
}

export async function getStudentProfile(studentNumber: string): Promise<StudentProfile | null> {
  const student = await findStudentByNumber(studentNumber);
  if (!student) return null;
  return buildStudentProfile(student);
}

/**
 * Own-record profile for the student portal. The caller must pass the `student_id` from
 * the authenticated session, never a value from the URL (BR-053, DC-006).
 */
export async function getStudentProfileById(studentId: string): Promise<StudentProfile | null> {
  const student = await findStudentById(studentId);
  if (!student) return null;
  return buildStudentProfile(student);
}

export type NextAttemptSuggestion = { subjectId: string; next: number | null };

export async function nextAttemptNumbers(
  studentId: string,
  categoryCode: string,
): Promise<Map<string, number | null>> {
  const rows = await db
    .select({ subjectId: examAttempts.subjectId, attemptNo: examAttempts.attemptNo })
    .from(examAttempts)
    .where(and(eq(examAttempts.studentId, studentId), eq(examAttempts.categoryCode, categoryCode), isNull(examAttempts.deletedAt)));

  const maxBySubject = new Map<string, number>();
  for (const row of rows) {
    const current = maxBySubject.get(row.subjectId) ?? 0;
    if (row.attemptNo > current) maxBySubject.set(row.subjectId, row.attemptNo);
  }

  const result = new Map<string, number | null>();
  for (const [subjectId, max] of maxBySubject) {
    result.set(subjectId, max >= 99 ? null : max + 1);
  }
  return result;
}
