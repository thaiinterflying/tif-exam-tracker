import { eq } from "drizzle-orm";

import {
  examAttempts,
  examCategories,
  resultSlips,
  studentExamTypes,
  students,
  subjects,
  trainingCourses,
  users,
} from "@/db/schema";
import { db } from "@/lib/db";
import { hashPassword } from "@/modules/auth/password";
import type { SessionUser } from "@/modules/auth/guards";

export const FIXTURE_PASSWORD = "Fixture-Password-9";

export async function seedLookups(): Promise<void> {
  await db.insert(trainingCourses).values({ code: "CPL", name: "Commercial Pilot Licence" });
  await db.insert(examCategories).values([
    { code: "CPL(A)", name: "CPL Aeroplane", sortOrder: 1 },
    { code: "MER", name: "Multi Engine Rating", sortOrder: 2 },
  ]);
  await db.insert(subjects).values([
    { categoryCode: "CPL(A)", code: "010", name: "Air Law", sortOrder: 1 },
    { categoryCode: "CPL(A)", code: "050", name: "Meteorology", sortOrder: 2 },
    { categoryCode: "MER", code: "MER-01", name: "Multi Engine", sortOrder: 1 },
  ]);
}

export async function createUserFixture(
  role: "admin" | "staff" = "admin",
  overrides?: Partial<{ isActive: boolean; email: string; name: string }>,
): Promise<SessionUser> {
  const email = overrides?.email ?? `${role}-${crypto.randomUUID()}@tif.ac.th`;
  const name = overrides?.name ?? `Fixture ${role}`;
  const rows = await db
    .insert(users)
    .values({
      name,
      email,
      passwordHash: await hashPassword(FIXTURE_PASSWORD),
      role,
      isActive: overrides?.isActive ?? true,
      mustChangePassword: false,
    })
    .returning({ id: users.id });

  const user = rows[0];
  if (!user) throw new Error("Fixture user was not created.");

  return {
    id: user.id,
    email,
    name,
    role,
    isActive: overrides?.isActive ?? true,
    mustChangePassword: false,
    studentId: null,
  };
}

export async function createStudentUserFixture(
  studentId: string,
  overrides?: Partial<{ isActive: boolean; email: string; name: string }>,
): Promise<SessionUser> {
  const email = overrides?.email ?? `student-${crypto.randomUUID()}@tif.ac.th`;
  const name = overrides?.name ?? "Fixture Student User";

  const rows = await db
    .insert(users)
    .values({
      name,
      email,
      passwordHash: await hashPassword(FIXTURE_PASSWORD),
      role: "student",
      isActive: overrides?.isActive ?? true,
      mustChangePassword: false,
      studentId,
    })
    .returning({ id: users.id });

  const user = rows[0];
  if (!user) throw new Error("Fixture student user was not created.");

  return {
    id: user.id,
    email,
    name,
    role: "student",
    isActive: overrides?.isActive ?? true,
    mustChangePassword: false,
    studentId,
  };
}

export async function createStudentFixture(
  examTypeCodes: string[] = ["CPL(A)"],
  overrides?: Partial<{ status: "active" | "archived"; email: string; fullName: string }>,
): Promise<{ id: string; studentNumber: string; email: string; fullName: string }> {
  const number = `S-${crypto.randomUUID().slice(0, 8)}`;
  const email = overrides?.email ?? `${number.toLowerCase()}@student.tif.ac.th`;
  const fullName = overrides?.fullName ?? "Fixture Student";

  const rows = await db
    .insert(students)
    .values({
      studentNumber: number,
      fullName,
      email,
      courseCode: "CPL",
      status: overrides?.status ?? "active",
      archivedAt: overrides?.status === "archived" ? new Date() : null,
    })
    .returning({ id: students.id });

  const student = rows[0];
  if (!student) throw new Error("Fixture student was not created.");

  if (examTypeCodes.length > 0) {
    await db.insert(studentExamTypes).values(
      examTypeCodes.map((categoryCode) => ({
        studentId: student.id,
        categoryCode,
      })),
    );
  }

  return { id: student.id, studentNumber: number, email, fullName };
}

export async function createAttemptFixture(options: {
  studentId: string;
  subjectId: string;
  categoryCode?: string;
  status?: "awaiting_verification" | "verified" | "returned";
  result?: "pass" | "fail";
  examDate?: string;
  attemptNo?: number;
  version?: number;
  withSlip?: boolean;
  reviewedBy?: string | null;
  reviewedAt?: Date | null;
  reviewNote?: string | null;
}): Promise<{ id: string; slipId: string | null }> {
  const rows = await db
    .insert(examAttempts)
    .values({
      studentId: options.studentId,
      categoryCode: options.categoryCode ?? "CPL(A)",
      subjectId: options.subjectId,
      examDate: options.examDate ?? "2026-10-20",
      attemptNo: options.attemptNo ?? 1,
      result: options.result ?? "pass",
      score: 82.5,
      status: options.status ?? "awaiting_verification",
      version: options.version ?? 1,
      reviewedBy: options.reviewedBy ?? null,
      reviewedAt: options.reviewedAt ?? null,
      reviewNote: options.reviewNote ?? null,
    })
    .returning({ id: examAttempts.id });

  const attempt = rows[0];
  if (!attempt) throw new Error("Fixture attempt was not created.");

  let slipId: string | null = null;
  if (options.withSlip) {
    const slips = await db
      .insert(resultSlips)
      .values({
        attemptId: attempt.id,
        revisionNo: 1,
        storageKey: `test/${crypto.randomUUID()}`,
        originalFilename: "fixture-slip.pdf",
        mimeType: "application/pdf",
        sizeBytes: 1024,
        checksumSha256: "a".repeat(64),
        isCurrent: true,
      })
      .returning({ id: resultSlips.id });
    slipId = slips[0]?.id ?? null;
  }

  return { id: attempt.id, slipId };
}

export async function subjectId(code = "010"): Promise<string> {
  const rows = await db.select({ id: subjects.id }).from(subjects).where(eq(subjects.code, code)).limit(1);

  const subject = rows[0];
  if (!subject) throw new Error(`Fixture subject ${code} does not exist.`);
  return subject.id;
}
