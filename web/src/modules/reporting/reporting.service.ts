import { eq } from "drizzle-orm";

import { systemSettings } from "@/db/schema";
import { db } from "@/lib/db";
import { buildCsv } from "@/lib/csv";
import { formatTimestampForCsv } from "@/lib/dates";

import {
  listComplianceRows,
  listMonthlyReport,
  sortComplianceRows,
  type ComplianceRow,
  type ComplianceState,
} from "./reporting.repository";

const STATUS_LABELS: Record<string, string> = {
  awaiting_verification: "Awaiting verification",
  verified: "Verified",
  returned: "Returned",
};

const RESULT_LABELS: Record<string, string> = {
  pass: "Pass",
  fail: "Fail",
};

const COMPLIANCE_LABELS: Record<ComplianceState, string> = {
  overdue: "Overdue",
  due_30: "Due within 30 days",
  due_90: "Due within 90 days",
  in_progress: "In progress",
  not_started: "Not started",
  mer_pending: "Deadline rule pending",
  completed: "Completed within window",
};

export const COMPLIANCE_STATE_LABELS = COMPLIANCE_LABELS;

export async function getCatalogueVersion(): Promise<string> {
  const rows = await db
    .select({ value: systemSettings.value })
    .from(systemSettings)
    .where(eq(systemSettings.key, "catalogue.version"))
    .limit(1);

  const value = rows[0]?.value;
  return typeof value === "string" && value.length > 0 ? value : "Not recorded";
}

export async function buildMonthlyCsv(month: string | null): Promise<{
  csv: string;
  filename: string;
  rowCount: number;
}> {
  const [rows, catalogueVersion] = await Promise.all([
    listMonthlyReport(month),
    getCatalogueVersion(),
  ]);

  const header = [
    "Report period",
    "Student ID",
    "Student name",
    "Registered course",
    "Exam category",
    "Subject code",
    "Subject name",
    "Exam date",
    "Attempt",
    "Result",
    "Score (%)",
    "Verification status",
    "Result Slip filename",
    "Reviewer",
    "Verified at",
    "Notes",
    "Catalogue version",
  ];

  const body = rows.map((row) => [
    month ?? "All months",
    row.studentNumber,
    row.studentName,
    row.courseName,
    row.categoryCode,
    row.subjectCode,
    row.subjectName,
    row.examDate,
    row.attemptNo,
    RESULT_LABELS[row.result] ?? row.result,
    row.score === null ? "" : row.score.toFixed(2),
    STATUS_LABELS[row.status] ?? row.status,
    row.slipFilename ?? "",
    row.reviewerName ?? "",
    formatTimestampForCsv(row.reviewedAt),
    row.reviewNote ?? "",
    catalogueVersion,
  ]);

  return {
    csv: buildCsv([header, ...body]),
    filename: month
      ? `TIF-exam-report-${month}.csv`
      : "TIF-exam-report-all-months.csv",
    rowCount: rows.length,
  };
}

export function filterComplianceRows(
  rows: ComplianceRow[],
  state: string,
): ComplianceRow[] {
  const sorted = sortComplianceRows(rows);

  if (!state || state === "all") return sorted;

  if (state === "at_risk") {
    return sorted.filter((row) =>
      ["overdue", "due_30", "due_90"].includes(row.state),
    );
  }

  return sorted.filter((row) => row.state === state);
}

export async function buildComplianceCsv(options: {
  category?: string;
  state?: string;
}): Promise<{ csv: string; filename: string; rowCount: number }> {
  const [rows, catalogueVersion] = await Promise.all([
    listComplianceRows(options.category),
    getCatalogueVersion(),
  ]);

  const filtered = filterComplianceRows(rows, options.state ?? "all");

  const header = [
    "Student ID",
    "Student name",
    "Registered course",
    "Exam category",
    "First exam",
    "Deadline",
    "Days remaining",
    "Verified passes",
    "Total subjects",
    "In-window progress (%)",
    "State",
    "Catalogue version",
  ];

  const body = filtered.map((row) => [
    row.studentNumber,
    row.studentName,
    row.courseName,
    row.categoryCode,
    row.firstExamDate ?? "",
    row.deadline ?? "",
    row.daysRemaining === null ? "" : row.daysRemaining,
    row.verifiedPasses,
    row.totalSubjects,
    row.percent,
    COMPLIANCE_LABELS[row.state],
    catalogueVersion,
  ]);

  return {
    csv: buildCsv([header, ...body]),
    filename: `TIF-deadline-compliance${options.category ? `-${options.category}` : ""}.csv`,
    rowCount: filtered.length,
  };
}
