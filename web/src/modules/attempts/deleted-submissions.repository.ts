import { and, count, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";

import { examAttempts, resultSlips, students, subjects, users } from "@/db/schema";
import { db } from "@/lib/db";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

const deletionColumns = {
  status: examAttempts.status,
  version: examAttempts.version,
  deletedAt: examAttempts.deletedAt,
  deletedBy: examAttempts.deletedBy,
  deletionReason: examAttempts.deletionReason,
};
type DeletionState = Pick<typeof examAttempts.$inferSelect, keyof typeof deletionColumns>;

export async function readSubmissionDeletion(
  tx: Transaction,
  attemptId: string,
): Promise<DeletionState | null> {
  const [row] = await tx
    .select(deletionColumns)
    .from(examAttempts)
    .where(eq(examAttempts.id, attemptId))
    .limit(1);
  return row ?? null;
}

export async function updateSubmissionDeletion(
  tx: Transaction,
  attemptId: string,
  version: number,
  deletion: { actorId: string; reason: string } | null,
): Promise<DeletionState | null> {
  const now = new Date();
  const [row] = await tx
    .update(examAttempts)
    .set({
      deletedAt: deletion ? now : null,
      deletedBy: deletion?.actorId ?? null,
      deletionReason: deletion?.reason ?? null,
      version: sql`${examAttempts.version} + 1`,
      updatedAt: now,
    })
    .where(
      and(
        eq(examAttempts.id, attemptId),
        eq(examAttempts.version, version),
        deletion ? isNull(examAttempts.deletedAt) : isNotNull(examAttempts.deletedAt),
      ),
    )
    .returning(deletionColumns);
  return row ?? null;
}

export const DELETED_SUBMISSIONS_PAGE_SIZE = 25;

const deletedSubmissionColumns = {
  id: examAttempts.id,
  ...deletionColumns,
  studentNumber: students.studentNumber,
  studentName: students.fullName,
  categoryCode: examAttempts.categoryCode,
  subjectCode: subjects.code,
  subjectName: subjects.name,
  examDate: examAttempts.examDate,
  attemptNo: examAttempts.attemptNo,
  result: examAttempts.result,
  score: examAttempts.score,
  studentNote: examAttempts.studentNote,
  reviewNote: examAttempts.reviewNote,
  deletedByName: users.name,
  slipFilename: resultSlips.originalFilename,
};

export type DeletedSubmission = Pick<
  typeof examAttempts.$inferSelect,
  | "id"
  | "categoryCode"
  | "examDate"
  | "attemptNo"
  | "result"
  | "score"
  | "studentNote"
  | "reviewNote"
> &
  DeletionState & {
    studentNumber: string;
    studentName: string;
    subjectCode: string;
    subjectName: string;
    deletedByName: string | null;
    slipFilename: string | null;
  };

export async function listDeletedSubmissions(
  page: number,
): Promise<{ rows: DeletedSubmission[]; total: number }> {
  const where = isNotNull(examAttempts.deletedAt);
  const [rows, totals] = await Promise.all([
    db
      .select(deletedSubmissionColumns)
      .from(examAttempts)
      .innerJoin(students, eq(students.id, examAttempts.studentId))
      .innerJoin(subjects, eq(subjects.id, examAttempts.subjectId))
      .leftJoin(users, eq(users.id, examAttempts.deletedBy))
      .leftJoin(
        resultSlips,
        and(eq(resultSlips.attemptId, examAttempts.id), eq(resultSlips.isCurrent, true)),
      )
      .where(where)
      .orderBy(desc(examAttempts.deletedAt), desc(examAttempts.id))
      .limit(DELETED_SUBMISSIONS_PAGE_SIZE)
      .offset((page - 1) * DELETED_SUBMISSIONS_PAGE_SIZE),
    db.select({ value: count() }).from(examAttempts).where(where),
  ]);
  return { rows, total: totals[0]?.value ?? 0 };
}
