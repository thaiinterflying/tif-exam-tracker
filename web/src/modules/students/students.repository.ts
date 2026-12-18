import {
  and,
  asc,
  count,
  countDistinct,
  desc,
  eq,
  exists,
  ilike,
  inArray,
  isNull,
  min,
  or,
  type SQL,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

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

import type { StudentListQuery } from "./students.schema";
import { STUDENT_PAGE_SIZE } from "./students.schema";

const reviewer = alias(users, "reviewer");

export type LookupCourse = { code: string; name: string };
export type LookupCategory = { code: string; name: string };

export async function listCourses(): Promise<LookupCourse[]> {
  return db
    .select({ code: trainingCourses.code, name: trainingCourses.name })
    .from(trainingCourses)
    .where(eq(trainingCourses.isActive, true))
    .orderBy(asc(trainingCourses.sortOrder), asc(trainingCourses.name));
}

export async function listCategories(): Promise<LookupCategory[]> {
  return db
    .select({ code: examCategories.code, name: examCategories.name })
    .from(examCategories)
    .where(eq(examCategories.isActive, true))
    .orderBy(asc(examCategories.sortOrder), asc(examCategories.code));
}

export async function findStudentByNumber(studentNumber: string) {
  const rows = await db
    .select({
      id: students.id,
      studentNumber: students.studentNumber,
      fullName: students.fullName,
      email: students.email,
      aspeqUsername: students.aspeqUsername,
      status: students.status,
      archivedAt: students.archivedAt,
      courseCode: students.courseCode,
      courseName: trainingCourses.name,
      createdAt: students.createdAt,
      updatedAt: students.updatedAt,
    })
    .from(students)
    .innerJoin(trainingCourses, eq(trainingCourses.code, students.courseCode))
    .where(eq(students.studentNumber, studentNumber))
    .limit(1);

  return rows[0] ?? null;
}

export async function findStudentById(id: string) {
  const rows = await db
    .select({
      id: students.id,
      studentNumber: students.studentNumber,
      fullName: students.fullName,
      email: students.email,
      aspeqUsername: students.aspeqUsername,
      status: students.status,
      archivedAt: students.archivedAt,
      courseCode: students.courseCode,
      courseName: trainingCourses.name,
      createdAt: students.createdAt,
      updatedAt: students.updatedAt,
    })
    .from(students)
    .innerJoin(trainingCourses, eq(trainingCourses.code, students.courseCode))
    .where(eq(students.id, id))
    .limit(1);

  return rows[0] ?? null;
}

export async function listActiveStudentsForSelect(limit = 500) {
  return db
    .select({ studentNumber: students.studentNumber, fullName: students.fullName })
    .from(students)
    .where(eq(students.status, "active"))
    .orderBy(asc(students.fullName), asc(students.studentNumber))
    .limit(limit);
}

export type StudentListRow = {
  id: string;
  studentNumber: string;
  fullName: string;
  email: string;
  courseCode: string;
  courseName: string;
  status: "active" | "archived";
  archivedAt: Date | null;
  examTypes: { code: string; name: string }[];
  categories: {
    categoryCode: string;
    verifiedPasses: number;
    totalSubjects: number;
    firstExamDate: string | null;
    deadline: string | null;
  }[];
};

export type StudentListResult = {
  rows: StudentListRow[];
  total: number;
  page: number;
  pageSize: number;
};

export async function listStudents(query: StudentListQuery): Promise<StudentListResult> {
  const conditions: SQL[] = [];

  if (query.status !== "all") {
    conditions.push(eq(students.status, query.status));
  }

  if (query.course) {
    conditions.push(eq(students.courseCode, query.course));
  }

  const q = query.q?.trim() ?? "";
  if (q.length >= 2) {
    const pattern = `%${q}%`;
    const search = or(
      ilike(students.fullName, pattern),
      ilike(students.studentNumber, pattern),
      ilike(students.email, pattern),
      ilike(trainingCourses.name, pattern),
    );
    if (search) conditions.push(search);
  }

  if (query.examType) {
    conditions.push(
      exists(
        db
          .select({ value: studentExamTypes.studentId })
          .from(studentExamTypes)
          .where(
            and(
              eq(studentExamTypes.studentId, students.id),
              eq(studentExamTypes.categoryCode, query.examType),
            ),
          ),
      ),
    );
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const sortColumn =
    query.sort === "student_number"
      ? students.studentNumber
      : query.sort === "course_code"
        ? students.courseCode
        : query.sort === "created_at"
          ? students.createdAt
          : students.fullName;

  const order = query.dir === "desc" ? desc(sortColumn) : asc(sortColumn);
  const offset = (query.page - 1) * STUDENT_PAGE_SIZE;

  const baseSelect = {
    id: students.id,
    studentNumber: students.studentNumber,
    fullName: students.fullName,
    email: students.email,
    courseCode: students.courseCode,
    courseName: trainingCourses.name,
    status: students.status,
    archivedAt: students.archivedAt,
  };

  const rows = await db
    .select(baseSelect)
    .from(students)
    .innerJoin(trainingCourses, eq(trainingCourses.code, students.courseCode))
    .where(where)
    .orderBy(order, asc(students.studentNumber))
    .limit(STUDENT_PAGE_SIZE)
    .offset(offset);

  const totals = await db
    .select({ value: count() })
    .from(students)
    .innerJoin(trainingCourses, eq(trainingCourses.code, students.courseCode))
    .where(where);

  if (rows.length === 0) {
    return { rows: [], total: totals[0]?.value ?? 0, page: query.page, pageSize: STUDENT_PAGE_SIZE };
  }

  const ids = rows.map((row) => row.id);

  const [assigned, passes, firstExams, subjectTotals] = await Promise.all([
    db
      .select({
        studentId: studentExamTypes.studentId,
        code: studentExamTypes.categoryCode,
        name: examCategories.name,
      })
      .from(studentExamTypes)
      .innerJoin(examCategories, eq(examCategories.code, studentExamTypes.categoryCode))
      .where(inArray(studentExamTypes.studentId, ids)),
    db
      .select({
        studentId: examAttempts.studentId,
        categoryCode: examAttempts.categoryCode,
        value: countDistinct(examAttempts.subjectId),
      })
      .from(examAttempts)
      .where(
        and(
          inArray(examAttempts.studentId, ids),
          isNull(examAttempts.deletedAt),
          eq(examAttempts.status, "verified"),
          eq(examAttempts.result, "pass"),
        ),
      )
      .groupBy(examAttempts.studentId, examAttempts.categoryCode),
    db
      .select({
        studentId: examAttempts.studentId,
        categoryCode: examAttempts.categoryCode,
        value: min(examAttempts.examDate),
      })
      .from(examAttempts)
      .where(and(inArray(examAttempts.studentId, ids), isNull(examAttempts.deletedAt)))
      .groupBy(examAttempts.studentId, examAttempts.categoryCode),
    db
      .select({ categoryCode: subjects.categoryCode, value: count() })
      .from(subjects)
      .where(eq(subjects.isActive, true))
      .groupBy(subjects.categoryCode),
  ]);

  const assignedByStudent = new Map<string, { code: string; name: string }[]>();
  for (const row of assigned) {
    const list = assignedByStudent.get(row.studentId) ?? [];
    list.push({ code: row.code, name: row.name });
    assignedByStudent.set(row.studentId, list);
  }

  const passesKey = new Map(
    passes.map((row) => [`${row.studentId}:${row.categoryCode}`, Number(row.value)]),
  );
  const firstKey = new Map(
    firstExams.map((row) => [`${row.studentId}:${row.categoryCode}`, row.value]),
  );
  const totalByCategory = new Map(subjectTotals.map((row) => [row.categoryCode, Number(row.value)]));

  return {
    rows: rows.map((row) => {
      const types = assignedByStudent.get(row.id) ?? [];
      return {
        ...row,
        examTypes: types,
        categories: types.map((type) => ({
          categoryCode: type.code,
          verifiedPasses: passesKey.get(`${row.id}:${type.code}`) ?? 0,
          totalSubjects: totalByCategory.get(type.code) ?? 0,
          firstExamDate: firstKey.get(`${row.id}:${type.code}`) ?? null,
          deadline: null,
        })),
      };
    }),
    total: totals[0]?.value ?? 0,
    page: query.page,
    pageSize: STUDENT_PAGE_SIZE,
  };
}

export type StudentProfileRow = NonNullable<Awaited<ReturnType<typeof findStudentByNumber>>>;

export async function listStudentExamTypes(studentId: string) {
  return db
    .select({ code: studentExamTypes.categoryCode, name: examCategories.name })
    .from(studentExamTypes)
    .innerJoin(examCategories, eq(examCategories.code, studentExamTypes.categoryCode))
    .where(eq(studentExamTypes.studentId, studentId))
    .orderBy(asc(examCategories.sortOrder));
}

export async function listStudentAttempts(studentId: string) {
  return db
    .select({
      id: examAttempts.id,
      categoryCode: examAttempts.categoryCode,
      subjectId: examAttempts.subjectId,
      subjectCode: subjects.code,
      subjectName: subjects.name,
      examDate: examAttempts.examDate,
      attemptNo: examAttempts.attemptNo,
      result: examAttempts.result,
      score: examAttempts.score,
      status: examAttempts.status,
      reviewNote: examAttempts.reviewNote,
      studentNote: examAttempts.studentNote,
      submittedAt: examAttempts.submittedAt,
      reviewedAt: examAttempts.reviewedAt,
      version: examAttempts.version,
      reviewerName: reviewer.name,
      slipId: resultSlips.id,
      slipFilename: resultSlips.originalFilename,
      slipMimeType: resultSlips.mimeType,
    })
    .from(examAttempts)
    .innerJoin(subjects, eq(subjects.id, examAttempts.subjectId))
    .leftJoin(reviewer, eq(reviewer.id, examAttempts.reviewedBy))
    .leftJoin(
      resultSlips,
      and(eq(resultSlips.attemptId, examAttempts.id), eq(resultSlips.isCurrent, true)),
    )
    .where(and(eq(examAttempts.studentId, studentId), isNull(examAttempts.deletedAt)))
    .orderBy(desc(examAttempts.examDate), asc(examAttempts.attemptNo))
    .limit(500);
}

export type StudentAttemptRow = Awaited<ReturnType<typeof listStudentAttempts>>[number];

export async function listActiveSubjectsByCategory() {
  return db
    .select({
      id: subjects.id,
      categoryCode: subjects.categoryCode,
      code: subjects.code,
      name: subjects.name,
    })
    .from(subjects)
    .where(eq(subjects.isActive, true))
    .orderBy(asc(subjects.categoryCode), asc(subjects.sortOrder), asc(subjects.code));
}

export async function listAllCategories() {
  return db
    .select({
      code: examCategories.code,
      name: examCategories.name,
      sortOrder: examCategories.sortOrder,
    })
    .from(examCategories)
    .orderBy(asc(examCategories.sortOrder), asc(examCategories.code));
}
