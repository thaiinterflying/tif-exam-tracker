import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  isNull,
  lt,
  or,
  type SQL,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import {
  attemptRevisions,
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
import { monthStart } from "@/lib/dates";
import type { QueueTab } from "./attempts.schema";
import { RECORDS_PAGE_SIZE } from "./attempts.schema";
import type { AttemptListQuery } from "./attempts.schema";

const reviewer = alias(users, "reviewer");
const submitter = alias(users, "submitter");
const revisionActor = alias(users, "revision_actor");

const attemptColumns = {
  id: examAttempts.id,
  studentId: examAttempts.studentId,
  studentNumber: students.studentNumber,
  studentName: students.fullName,
  courseName: trainingCourses.name,
  categoryCode: examAttempts.categoryCode,
  categoryName: examCategories.name,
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
  documentVerified: examAttempts.documentVerified,
  documentChecks: examAttempts.documentChecks,
  version: examAttempts.version,
  reviewerName: reviewer.name,
  submitterName: submitter.name,
};

function attemptJoins() {
  return {
    students: eq(students.id, examAttempts.studentId),
    courses: eq(trainingCourses.code, students.courseCode),
    categories: eq(examCategories.code, examAttempts.categoryCode),
    subjects: eq(subjects.id, examAttempts.subjectId),
  };
}

export type AttemptListRow = {
  id: string;
  studentNumber: string;
  studentName: string;
  courseName: string;
  categoryCode: string;
  categoryName: string;
  subjectCode: string;
  subjectName: string;
  examDate: string;
  attemptNo: number;
  result: "pass" | "fail";
  score: number | null;
  status: "awaiting_verification" | "verified" | "returned";
  reviewNote: string | null;
  studentNote: string | null;
  submittedAt: Date;
  reviewedAt: Date | null;
  documentVerified: boolean;
  documentChecks: Record<string, boolean> | null;
  version: number;
  reviewerName: string | null;
  submitterName: string | null;
  slipId: string | null;
  slipFilename: string | null;
};

export async function listRecords(
  query: AttemptListQuery,
): Promise<{ rows: AttemptListRow[]; total: number }> {
  const conditions: SQL[] = [isNull(examAttempts.deletedAt)];

  if (query.status !== "all") conditions.push(eq(examAttempts.status, query.status));
  if (query.result !== "all") conditions.push(eq(examAttempts.result, query.result));
  if (query.category) conditions.push(eq(examAttempts.categoryCode, query.category));
  if (query.month) {
    conditions.push(gte(examAttempts.examDate, `${query.month}-01`));
    conditions.push(lt(examAttempts.examDate, monthStart(query.month, 1)));
  }

  const q = query.q?.trim() ?? "";
  if (q.length >= 2) {
    const pattern = `%${q}%`;
    const search = or(
      ilike(students.fullName, pattern),
      ilike(students.studentNumber, pattern),
      ilike(subjects.code, pattern),
      ilike(subjects.name, pattern),
    );
    if (search) conditions.push(search);
  }

  const where = and(...conditions);

  const sortColumn =
    query.sort === "student"
      ? students.studentNumber
      : query.sort === "subject"
        ? subjects.code
        : query.sort === "attempt"
          ? examAttempts.attemptNo
          : query.sort === "status"
            ? examAttempts.status
            : examAttempts.examDate;

  const order = query.dir === "asc" ? asc(sortColumn) : desc(sortColumn);

  const rows = await db
    .select({
      ...attemptColumns,
      slipId: resultSlips.id,
      slipFilename: resultSlips.originalFilename,
    })
    .from(examAttempts)
    .innerJoin(students, attemptJoins().students)
    .innerJoin(trainingCourses, attemptJoins().courses)
    .innerJoin(examCategories, attemptJoins().categories)
    .innerJoin(subjects, attemptJoins().subjects)
    .leftJoin(reviewer, eq(reviewer.id, examAttempts.reviewedBy))
    .leftJoin(submitter, eq(submitter.id, examAttempts.submittedBy))
    .leftJoin(
      resultSlips,
      and(eq(resultSlips.attemptId, examAttempts.id), eq(resultSlips.isCurrent, true)),
    )
    .where(where)
    .orderBy(order, desc(examAttempts.createdAt))
    .limit(RECORDS_PAGE_SIZE)
    .offset((query.page - 1) * RECORDS_PAGE_SIZE);

  const totals = await db
    .select({ value: count() })
    .from(examAttempts)
    .innerJoin(students, attemptJoins().students)
    .innerJoin(subjects, attemptJoins().subjects)
    .where(where);

  return { rows, total: totals[0]?.value ?? 0 };
}

const queueStatus: Record<QueueTab, "awaiting_verification" | "returned" | "verified"> = {
  awaiting: "awaiting_verification",
  returned: "returned",
  verified: "verified",
};

export async function queueCounts() {
  const rows = await db
    .select({ status: examAttempts.status, value: count() })
    .from(examAttempts)
    .where(isNull(examAttempts.deletedAt))
    .groupBy(examAttempts.status);

  const counts = { awaiting: 0, returned: 0, verified: 0 };
  for (const row of rows) {
    if (row.status === "awaiting_verification") counts.awaiting = Number(row.value);
    if (row.status === "returned") counts.returned = Number(row.value);
    if (row.status === "verified") counts.verified = Number(row.value);
  }
  return counts;
}

export async function listQueue(
  tab: QueueTab,
  page: number,
  pageSize = 25,
): Promise<{ rows: AttemptListRow[]; total: number }> {
  const status = queueStatus[tab];
  const where = and(eq(examAttempts.status, status), isNull(examAttempts.deletedAt));

  const order =
    tab === "awaiting"
      ? [asc(examAttempts.submittedAt)]
      : tab === "returned"
        ? [desc(examAttempts.reviewedAt), desc(examAttempts.submittedAt)]
        : [desc(examAttempts.reviewedAt)];

  const rows = await db
    .select({
      ...attemptColumns,
      slipId: resultSlips.id,
      slipFilename: resultSlips.originalFilename,
    })
    .from(examAttempts)
    .innerJoin(students, attemptJoins().students)
    .innerJoin(trainingCourses, attemptJoins().courses)
    .innerJoin(examCategories, attemptJoins().categories)
    .innerJoin(subjects, attemptJoins().subjects)
    .leftJoin(reviewer, eq(reviewer.id, examAttempts.reviewedBy))
    .leftJoin(submitter, eq(submitter.id, examAttempts.submittedBy))
    .leftJoin(
      resultSlips,
      and(eq(resultSlips.attemptId, examAttempts.id), eq(resultSlips.isCurrent, true)),
    )
    .where(where)
    .orderBy(...order)
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const totals = await db.select({ value: count() }).from(examAttempts).where(where);

  return { rows, total: totals[0]?.value ?? 0 };
}

export type VerificationDetail = AttemptListRow & {
  studentId: string;
  subjectId: string;
  studentEmail: string;
  aspeqUsername: string | null;
  studentStatus: "active" | "archived";
  slipStorageKey: string | null;
  slipMimeType: string | null;
  slipSizeBytes: number | null;
  slipRevisionNo: number | null;
  slipUploadedAt: Date | null;
};

export async function getVerificationDetail(
  attemptId: string,
  ownerStudentId?: string,
): Promise<VerificationDetail | null> {
  const rows = await db
    .select({
      ...attemptColumns,
      studentEmail: students.email,
      aspeqUsername: students.aspeqUsername,
      studentStatus: students.status,
      slipId: resultSlips.id,
      slipFilename: resultSlips.originalFilename,
      slipStorageKey: resultSlips.storageKey,
      slipMimeType: resultSlips.mimeType,
      slipSizeBytes: resultSlips.sizeBytes,
      slipRevisionNo: resultSlips.revisionNo,
      slipUploadedAt: resultSlips.uploadedAt,
    })
    .from(examAttempts)
    .innerJoin(students, attemptJoins().students)
    .innerJoin(trainingCourses, attemptJoins().courses)
    .innerJoin(examCategories, attemptJoins().categories)
    .innerJoin(subjects, attemptJoins().subjects)
    .leftJoin(reviewer, eq(reviewer.id, examAttempts.reviewedBy))
    .leftJoin(submitter, eq(submitter.id, examAttempts.submittedBy))
    .leftJoin(
      resultSlips,
      and(eq(resultSlips.attemptId, examAttempts.id), eq(resultSlips.isCurrent, true)),
    )
    .where(
      and(
        eq(examAttempts.id, attemptId),
        isNull(examAttempts.deletedAt),
        ownerStudentId ? eq(examAttempts.studentId, ownerStudentId) : undefined,
      ),
    )
    .limit(1);

  return rows[0] ?? null;
}

export async function getAttemptForService(attemptId: string, ownerStudentId?: string) {
  const rows = await db
    .select({
      id: examAttempts.id,
      studentId: examAttempts.studentId,
      categoryCode: examAttempts.categoryCode,
      subjectId: examAttempts.subjectId,
      subjectCode: subjects.code,
      examDate: examAttempts.examDate,
      attemptNo: examAttempts.attemptNo,
      result: examAttempts.result,
      score: examAttempts.score,
      status: examAttempts.status,
      version: examAttempts.version,
      reviewNote: examAttempts.reviewNote,
      documentVerified: examAttempts.documentVerified,
      documentChecks: examAttempts.documentChecks,
      documentVerifiedBy: examAttempts.documentVerifiedBy,
      documentVerifiedAt: examAttempts.documentVerifiedAt,
      reviewedBy: examAttempts.reviewedBy,
      reviewedAt: examAttempts.reviewedAt,
      studentNote: examAttempts.studentNote,
    })
    .from(examAttempts)
    .innerJoin(subjects, eq(subjects.id, examAttempts.subjectId))
    .where(
      and(
        eq(examAttempts.id, attemptId),
        isNull(examAttempts.deletedAt),
        ownerStudentId ? eq(examAttempts.studentId, ownerStudentId) : undefined,
      ),
    )
    .limit(1);

  return rows[0] ?? null;
}

export type CorrectionCategory = {
  code: string;
  name: string;
  subjects: { id: string; code: string; name: string }[];
};

export async function listCorrectionCategories(
  attempt: Pick<VerificationDetail, "studentId" | "categoryCode" | "subjectId">,
): Promise<CorrectionCategory[]> {
  const assigned = db
    .select({ code: studentExamTypes.categoryCode })
    .from(studentExamTypes)
    .where(eq(studentExamTypes.studentId, attempt.studentId));
  const rows = await db
    .select({
      code: examCategories.code,
      name: examCategories.name,
      subject: { id: subjects.id, code: subjects.code, name: subjects.name },
    })
    .from(examCategories)
    .leftJoin(
      subjects,
      and(
        eq(subjects.categoryCode, examCategories.code),
        or(eq(subjects.isActive, true), eq(subjects.id, attempt.subjectId)),
      ),
    )
    .where(
      or(eq(examCategories.code, attempt.categoryCode), inArray(examCategories.code, assigned)),
    )
    .orderBy(asc(examCategories.sortOrder), asc(subjects.sortOrder), asc(subjects.code));
  const categories = new Map<string, CorrectionCategory>();
  for (const row of rows) {
    let category = categories.get(row.code);
    if (!category) {
      category = { code: row.code, name: row.name, subjects: [] };
      categories.set(row.code, category);
    }
    if (row.subject) category.subjects.push(row.subject);
  }
  return [...categories.values()];
}

export async function listAttemptRevisions(attemptId: string, ownerStudentId?: string) {
  const revisions = db
    .select({
      id: attemptRevisions.id,
      revisionNo: attemptRevisions.revisionNo,
      action: attemptRevisions.action,
      reason: attemptRevisions.reason,
      actorRole: attemptRevisions.actorRole,
      actorName: revisionActor.name,
      createdAt: attemptRevisions.createdAt,
      snapshot: attemptRevisions.snapshot,
      previousSlipId: attemptRevisions.previousSlipId,
    })
    .from(attemptRevisions)
    .innerJoin(examAttempts, eq(examAttempts.id, attemptRevisions.attemptId))
    .leftJoin(revisionActor, eq(revisionActor.id, attemptRevisions.actorUserId))
    .where(
      and(
        eq(attemptRevisions.attemptId, attemptId),
        ownerStudentId ? eq(examAttempts.studentId, ownerStudentId) : undefined,
      ),
    )
    .orderBy(desc(attemptRevisions.revisionNo));

  return ownerStudentId ? revisions.limit(100) : revisions;
}

export async function listCategoriesWithSubjects() {
  const categories = await db
    .select({ code: examCategories.code, name: examCategories.name })
    .from(examCategories)
    .where(eq(examCategories.isActive, true))
    .orderBy(asc(examCategories.sortOrder));

  const subjectRows = await db
    .select({
      id: subjects.id,
      categoryCode: subjects.categoryCode,
      code: subjects.code,
      name: subjects.name,
    })
    .from(subjects)
    .where(eq(subjects.isActive, true))
    .orderBy(asc(subjects.sortOrder), asc(subjects.code));

  return categories.map((category) => ({
    ...category,
    subjects: subjectRows.filter((subject) => subject.categoryCode === category.code),
  }));
}
