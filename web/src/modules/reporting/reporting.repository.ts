import { and, asc, count, countDistinct, desc, eq, gte, isNull, lt, type SQL } from "drizzle-orm";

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
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/lib/db";
import { completionDeadline, daysRemaining, monthKeyOf, monthStart, todayInBangkok } from "@/lib/dates";
import {
  classifyWindow,
  progressPercent,
  type WindowStatus,
} from "@/modules/progress/calculations";

export type MonthKpis = {
  attempts: number;
  students: number;
  verifiedPasses: number;
  awaiting: number;
};

function monthCondition(month: string | null): SQL[] {
  if (!month) return [isNull(examAttempts.deletedAt)];
  return [
    isNull(examAttempts.deletedAt),
    gte(examAttempts.examDate, `${month}-01`),
    lt(examAttempts.examDate, monthStart(month, 1)),
  ];
}

export async function getMonthKpis(month: string | null): Promise<MonthKpis> {
  const conditions = monthCondition(month);
  const where = and(...conditions);

  const [attempts, distinctStudents, passes, awaiting] = await Promise.all([
    db.select({ value: count() }).from(examAttempts).where(where),
    db
      .select({ value: countDistinct(examAttempts.studentId) })
      .from(examAttempts)
      .where(where),
    db
      .select({ value: count() })
      .from(examAttempts)
      .where(
        and(
          ...conditions,
          eq(examAttempts.status, "verified"),
          eq(examAttempts.result, "pass"),
        ),
      ),
    db
      .select({ value: count() })
      .from(examAttempts)
      .where(and(eq(examAttempts.status, "awaiting_verification"), isNull(examAttempts.deletedAt))),
  ]);

  const activeStudents = month
    ? Number(distinctStudents[0]?.value ?? 0)
    : Number(
        (
          await db
            .select({ value: count() })
            .from(students)
            .where(eq(students.status, "active"))
        )[0]?.value ?? 0,
      );

  return {
    attempts: Number(attempts[0]?.value ?? 0),
    students: month ? Number(distinctStudents[0]?.value ?? 0) : activeStudents,
    verifiedPasses: Number(passes[0]?.value ?? 0),
    awaiting: Number(awaiting[0]?.value ?? 0),
  };
}

const reviewer = alias(users, "report_reviewer");

const reportColumns = {
  id: examAttempts.id,
  studentNumber: students.studentNumber,
  studentName: students.fullName,
  courseName: trainingCourses.name,
  categoryCode: examAttempts.categoryCode,
  subjectCode: subjects.code,
  subjectName: subjects.name,
  examDate: examAttempts.examDate,
  attemptNo: examAttempts.attemptNo,
  result: examAttempts.result,
  score: examAttempts.score,
  status: examAttempts.status,
  reviewNote: examAttempts.reviewNote,
  reviewedAt: examAttempts.reviewedAt,
};

const monthlySelect = {
  ...reportColumns,
  reviewerName: reviewer.name,
  slipFilename: resultSlips.originalFilename,
};

export type MonthlyReportRow = {
  id: string;
  studentNumber: string;
  studentName: string;
  courseName: string;
  categoryCode: string;
  subjectCode: string;
  subjectName: string;
  examDate: string;
  attemptNo: number;
  result: "pass" | "fail";
  score: number | null;
  status: "awaiting_verification" | "verified" | "returned";
  reviewNote: string | null;
  reviewedAt: Date | null;
  reviewerName: string | null;
  slipFilename: string | null;
};

export async function listMonthlyReport(month: string | null): Promise<MonthlyReportRow[]> {
  const conditions = monthCondition(month);
  const where = and(...conditions);

  return db
    .select(monthlySelect)
    .from(examAttempts)
    .innerJoin(students, eq(students.id, examAttempts.studentId))
    .innerJoin(trainingCourses, eq(trainingCourses.code, students.courseCode))
    .innerJoin(subjects, eq(subjects.id, examAttempts.subjectId))
    .leftJoin(reviewer, eq(reviewer.id, examAttempts.reviewedBy))
    .leftJoin(
      resultSlips,
      and(eq(resultSlips.attemptId, examAttempts.id), eq(resultSlips.isCurrent, true)),
    )
    .where(where)
    .orderBy(
      asc(examAttempts.examDate),
      asc(students.studentNumber),
      asc(subjects.code),
      asc(examAttempts.attemptNo),
    );
}

export async function listMonthlyPreview(
  month: string | null,
  page: number,
  pageSize = 25,
): Promise<{ rows: MonthlyReportRow[]; total: number }> {
  const conditions = monthCondition(month);
  const where = and(...conditions);

  const rows = await db
    .select(monthlySelect)
    .from(examAttempts)
    .innerJoin(students, eq(students.id, examAttempts.studentId))
    .innerJoin(trainingCourses, eq(trainingCourses.code, students.courseCode))
    .innerJoin(subjects, eq(subjects.id, examAttempts.subjectId))
    .leftJoin(reviewer, eq(reviewer.id, examAttempts.reviewedBy))
    .leftJoin(
      resultSlips,
      and(eq(resultSlips.attemptId, examAttempts.id), eq(resultSlips.isCurrent, true)),
    )
    .where(where)
    .orderBy(
      asc(examAttempts.examDate),
      asc(students.studentNumber),
      asc(subjects.code),
      asc(examAttempts.attemptNo),
    )
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const totals = await db.select({ value: count() }).from(examAttempts).where(where);

  return { rows, total: Number(totals[0]?.value ?? 0) };
}

export type ComplianceState =
  | "overdue"
  | "due_30"
  | "due_90"
  | "in_progress"
  | "not_started"
  | "mer_pending"
  | "completed";

export type ComplianceRow = {
  studentNumber: string;
  studentName: string;
  courseName: string;
  categoryCode: string;
  firstExamDate: string | null;
  deadline: string | null;
  daysRemaining: number | null;
  verifiedPasses: number;
  totalSubjects: number;
  percent: number;
  state: ComplianceState;
  windowStatus: WindowStatus;
};

const severity: Record<ComplianceState, number> = {
  overdue: 0,
  due_30: 1,
  due_90: 2,
  in_progress: 3,
  not_started: 4,
  mer_pending: 5,
  completed: 6,
};

function toComplianceState(input: {
  categoryCode: string;
  firstExamDate: string | null;
  deadline: string | null;
  days: number | null;
  verifiedInWindow: number;
  totalSubjects: number;
}): ComplianceState {
  if (!input.firstExamDate) return "not_started";
  if (input.categoryCode === "MER") return "mer_pending";
  if (input.totalSubjects > 0 && input.verifiedInWindow >= input.totalSubjects) return "completed";
  if (input.days !== null && input.days < 0) return "overdue";
  if (input.days !== null && input.days <= 30) return "due_30";
  if (input.days !== null && input.days <= 90) return "due_90";
  return "in_progress";
}

export async function listComplianceRows(categoryCode?: string): Promise<ComplianceRow[]> {
  const today = todayInBangkok();

  const assignmentConditions: SQL[] = [];
  if (categoryCode) {
    assignmentConditions.push(eq(studentExamTypes.categoryCode, categoryCode));
  }

  const assignments = await db
    .select({
      studentNumber: students.studentNumber,
      studentName: students.fullName,
      courseName: trainingCourses.name,
      categoryCode: studentExamTypes.categoryCode,
    })
    .from(studentExamTypes)
    .innerJoin(students, eq(students.id, studentExamTypes.studentId))
    .innerJoin(trainingCourses, eq(trainingCourses.code, students.courseCode))
    .where(
      and(
        eq(students.status, "active"),
        assignmentConditions.length > 0 ? and(...assignmentConditions) : undefined,
      ),
    )
    .orderBy(asc(students.studentNumber), asc(studentExamTypes.categoryCode));

  if (assignments.length === 0) return [];

  const attempts = await db
    .select({
      studentNumber: students.studentNumber,
      categoryCode: examAttempts.categoryCode,
      examDate: examAttempts.examDate,
      subjectId: examAttempts.subjectId,
      status: examAttempts.status,
      result: examAttempts.result,
    })
    .from(examAttempts)
    .innerJoin(students, eq(students.id, examAttempts.studentId))
    .where(isNull(examAttempts.deletedAt));

  const totals = await db
    .select({ categoryCode: subjects.categoryCode, value: count() })
    .from(subjects)
    .where(eq(subjects.isActive, true))
    .groupBy(subjects.categoryCode);

  const totalByCategory = new Map(totals.map((row) => [row.categoryCode, Number(row.value)]));

  return assignments.map((assignment) => {
    const rows = attempts.filter(
      (attempt) =>
        attempt.studentNumber === assignment.studentNumber &&
        attempt.categoryCode === assignment.categoryCode,
    );
    const dates = rows.map((row) => row.examDate).sort();
    const firstExamDate = dates[0] ?? null;
    const deadline =
      firstExamDate && assignment.categoryCode !== "MER"
        ? completionDeadline(firstExamDate)
        : null;
    const days = deadline ? daysRemaining(deadline, today) : null;

    const verified = new Set(
      rows
        .filter((row) => row.status === "verified" && row.result === "pass")
        .map((row) => row.subjectId),
    );
    const verifiedInWindow = new Set(
      rows
        .filter(
          (row) =>
            row.status === "verified" &&
            row.result === "pass" &&
            deadline !== null &&
            row.examDate <= deadline,
        )
        .map((row) => row.subjectId),
    );

    const totalSubjects = totalByCategory.get(assignment.categoryCode) ?? 0;
    const state = toComplianceState({
      categoryCode: assignment.categoryCode,
      firstExamDate,
      deadline,
      days,
      verifiedInWindow: verifiedInWindow.size,
      totalSubjects,
    });

    const windowStatus = classifyWindow({
      categoryCode: assignment.categoryCode,
      firstExamDate,
      deadline,
      today,
      totalSubjects,
      verifiedPassesInWindow: verifiedInWindow.size,
    });

    return {
      ...assignment,
      firstExamDate,
      deadline,
      daysRemaining: days,
      verifiedPasses: verified.size,
      totalSubjects,
      percent: progressPercent(verified.size, totalSubjects),
      state,
      windowStatus,
    };
  });
}

export function sortComplianceRows(rows: ComplianceRow[]): ComplianceRow[] {
  return [...rows].sort((left, right) => {
    const bySeverity = severity[left.state] - severity[right.state];
    if (bySeverity !== 0) return bySeverity;
    const leftDeadline = left.deadline ?? "9999-12-31";
    const rightDeadline = right.deadline ?? "9999-12-31";
    if (leftDeadline !== rightDeadline) return leftDeadline.localeCompare(rightDeadline);
    return left.studentNumber.localeCompare(right.studentNumber);
  });
}

export function currentMonthKey(): string {
  return monthKeyOf(todayInBangkok());
}

export async function listRecentAttempts(limit = 10) {
  return db
    .select({
      id: examAttempts.id,
      studentNumber: students.studentNumber,
      studentName: students.fullName,
      categoryCode: examAttempts.categoryCode,
      subjectCode: subjects.code,
      subjectName: subjects.name,
      examDate: examAttempts.examDate,
      attemptNo: examAttempts.attemptNo,
      result: examAttempts.result,
      score: examAttempts.score,
      status: examAttempts.status,
    })
    .from(examAttempts)
    .innerJoin(students, eq(students.id, examAttempts.studentId))
    .innerJoin(subjects, eq(subjects.id, examAttempts.subjectId))
    .where(isNull(examAttempts.deletedAt))
    .orderBy(desc(examAttempts.examDate), desc(examAttempts.createdAt))
    .limit(limit);
}

export async function listReportCategories() {
  return db
    .select({ code: examCategories.code, name: examCategories.name })
    .from(examCategories)
    .where(eq(examCategories.isActive, true))
    .orderBy(asc(examCategories.sortOrder));
}
