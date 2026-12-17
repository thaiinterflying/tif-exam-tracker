import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { systemSettings } from "@/db/schema";
import { db } from "@/lib/db";
import {
  buildComplianceCsv,
  buildMonthlyCsv,
} from "@/modules/reporting/reporting.service";
import { closeDatabase, resetDatabase } from "@/test/db";
import {
  createAttemptFixture,
  createStudentFixture,
  seedLookups,
  subjectId,
} from "@/test/fixtures";

beforeEach(async () => {
  await resetDatabase();
  await seedLookups();
  await db.insert(systemSettings).values({
    key: "catalogue.version",
    value: "ASPEQ R08, November 2024",
  });
});

afterAll(async () => {
  await closeDatabase();
});

describe("monthly CSV (BR-025, BR-026)", () => {
  it("emits the fixed header, UTF-8 BOM, CRLF and deterministic order", async () => {
    const student = await createStudentFixture(["CPL(A)"]);
    const airLaw = await subjectId("010");
    const meteorology = await subjectId("050");

    await createAttemptFixture({
      studentId: student.id,
      subjectId: meteorology,
      examDate: "2026-10-21",
      attemptNo: 1,
      status: "awaiting_verification",
    });
    await createAttemptFixture({
      studentId: student.id,
      subjectId: airLaw,
      examDate: "2026-10-20",
      attemptNo: 2,
      status: "verified",
      result: "pass",
    });

    const { csv, filename, rowCount } = await buildMonthlyCsv("2026-10");

    expect(filename).toBe("TIF-exam-report-2026-10.csv");
    expect(rowCount).toBe(2);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain(
      '"Report period","Student ID","Student name","Registered course","Exam category","Subject code","Subject name","Exam date","Attempt","Result","Score (%)","Verification status","Result Slip filename","Reviewer","Verified at","Notes","Catalogue version"',
    );
    expect(csv).toContain('"ASPEQ R08, November 2024"');
    expect(csv).toContain('"82.50"');
    expect(csv).toContain('"Verified"');
    expect(csv).toContain('"Awaiting verification"');

    const lines = csv.split("\r\n").filter(Boolean);
    expect(lines).toHaveLength(3);
    expect(lines[1]).toContain('"010"');
    expect(lines[2]).toContain('"050"');
  });

  it("produces a headers-only file for an empty month", async () => {
    const { csv, rowCount } = await buildMonthlyCsv("2025-01");
    expect(rowCount).toBe(0);
    expect(csv.split("\r\n").filter(Boolean)).toHaveLength(1);
  });

  it("names the all-months export correctly", async () => {
    const { filename } = await buildMonthlyCsv(null);
    expect(filename).toBe("TIF-exam-report-all-months.csv");
  });
});

describe("compliance CSV", () => {
  it("classifies an overdue window and never assigns a MER deadline", async () => {
    const student = await createStudentFixture(["CPL(A)", "MER"]);
    const airLaw = await subjectId("010");
    const merSubject = await subjectId("MER-01");

    await createAttemptFixture({
      studentId: student.id,
      subjectId: airLaw,
      examDate: "2024-01-15",
      status: "verified",
      result: "fail",
    });
    await createAttemptFixture({
      studentId: student.id,
      subjectId: merSubject,
      categoryCode: "MER",
      examDate: "2024-01-15",
      status: "verified",
      result: "pass",
    });

    const { csv, rowCount } = await buildComplianceCsv({ state: "all" });
    expect(rowCount).toBe(2);
    expect(csv).toContain('"Overdue"');
    expect(csv).toContain('"Deadline rule pending"');
    // MER row leaves both first exam and deadline empty in the export by design? First exam
    // is still recorded; the deadline must remain empty.
    const merLine = csv.split("\r\n").find((line) => line.includes('"MER"'));
    expect(merLine).toBeDefined();
    expect(merLine).toContain('"Deadline rule pending"');

    const atRisk = await buildComplianceCsv({ state: "at_risk" });
    expect(atRisk.rowCount).toBe(1);
  });
});
