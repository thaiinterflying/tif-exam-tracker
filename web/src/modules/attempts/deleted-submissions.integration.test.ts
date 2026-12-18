import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { auditLog, examAttempts, resultSlips } from "@/db/schema";
import { db } from "@/lib/db";
import {
  getMonthKpis,
  listComplianceRows,
  listMonthlyReport,
  listRecentAttempts,
} from "@/modules/reporting/reporting.repository";
import { getAuthorisedSlip } from "@/modules/slips/slips.service";
import { getStudentProfileById, nextAttemptNumbers } from "@/modules/students/students.service";
import { closeDatabase, resetDatabase } from "@/test/db";
import {
  createAttemptFixture,
  createStudentFixture,
  createUserFixture,
  seedLookups,
  subjectId,
} from "@/test/fixtures";

import { getVerificationDetail, listQueue, listRecords, queueCounts } from "./attempts.repository";
import { attemptListQuerySchema } from "./attempts.schema";
import { listDeletedSubmissions } from "./deleted-submissions.repository";
import { deleteSubmission, restoreSubmission } from "./deleted-submissions.service";

beforeEach(async () => {
  await resetDatabase();
  await seedLookups();
});

afterAll(async () => closeDatabase());

async function submissionFixture(): Promise<{
  studentId: string;
  attemptId: string;
  subject: string;
  slipId: string | null;
}> {
  const student = await createStudentFixture(["CPL(A)"]);
  const subject = await subjectId("010");
  const attempt = await createAttemptFixture({
    studentId: student.id,
    subjectId: subject,
    status: "verified",
    withSlip: true,
  });
  return { studentId: student.id, attemptId: attempt.id, subject, slipId: attempt.slipId };
}

describe("submission soft deletion", () => {
  it("excludes a deleted result and restores the original result, attachment and audit history", async () => {
    const { studentId, attemptId, subject, slipId } = await submissionFixture();
    const admin = await createUserFixture("admin");
    const staff = await createUserFixture("staff");
    const input = { attemptId, version: 1, reason: "Duplicate source record" };
    const recordQuery = attemptListQuerySchema.parse({});

    await expect(deleteSubmission(input, staff, "staff-delete")).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(
      deleteSubmission({ ...input, reason: "  " }, admin, "blank-delete"),
    ).rejects.toMatchObject({ name: "ZodError" });
    await expect(getMonthKpis("2026-10")).resolves.toMatchObject({
      attempts: 1,
      verifiedPasses: 1,
    });
    await deleteSubmission(input, admin, "delete");

    await expect(getVerificationDetail(attemptId)).resolves.toBeNull();
    await expect(listRecords(recordQuery)).resolves.toMatchObject({ rows: [], total: 0 });
    await expect(listQueue("verified", 1)).resolves.toMatchObject({ rows: [], total: 0 });
    await expect(queueCounts()).resolves.toMatchObject({ verified: 0 });
    await expect(listRecentAttempts()).resolves.toEqual([]);
    await expect(listMonthlyReport("2026-10")).resolves.toEqual([]);
    await expect(getMonthKpis("2026-10")).resolves.toMatchObject({
      attempts: 0,
      students: 0,
      verifiedPasses: 0,
    });
    await expect(getStudentProfileById(studentId)).resolves.toMatchObject({
      attempts: [],
      sections: [{ verifiedPasses: 0, firstExamDate: null }],
    });
    expect((await listComplianceRows()).map((row) => row.verifiedPasses)).toEqual([0]);
    expect((await nextAttemptNumbers(studentId, "CPL(A)")).get(subject)).toBeUndefined();
    await expect(getAuthorisedSlip(attemptId, staff)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(getAuthorisedSlip(attemptId, admin)).resolves.toMatchObject({
      filename: "fixture-slip.pdf",
    });
    await expect(listDeletedSubmissions(1)).resolves.toMatchObject({
      total: 1,
      rows: [{ id: attemptId, deletionReason: input.reason, deletedBy: admin.id }],
    });

    await expect(
      restoreSubmission({ attemptId, version: 2 }, staff, "staff-restore"),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(restoreSubmission(input, admin, "stale-restore")).rejects.toMatchObject({
      code: "STALE_VERSION",
    });
    await restoreSubmission({ attemptId, version: 2 }, admin, "restore");

    await expect(getVerificationDetail(attemptId)).resolves.toMatchObject({
      status: "verified",
      version: 3,
      slipId,
    });
    await expect(listDeletedSubmissions(1)).resolves.toMatchObject({ rows: [], total: 0 });
    await expect(getMonthKpis("2026-10")).resolves.toMatchObject({
      attempts: 1,
      verifiedPasses: 1,
    });
    const slips = await db.select().from(resultSlips).where(eq(resultSlips.attemptId, attemptId));
    expect(slips).toMatchObject([{ id: slipId, isCurrent: true }]);
    const events = await db.select().from(auditLog).where(eq(auditLog.entityId, attemptId));
    expect(events).toHaveLength(2);
    expect(events).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          action: "attempt.deleted",
          actorUserId: admin.id,
          after: expect.objectContaining({ deletionReason: input.reason }),
        }),
        expect.objectContaining({
          action: "attempt.restored",
          actorUserId: admin.id,
          before: expect.objectContaining({ deletionReason: input.reason }),
        }),
      ]),
    );
  });

  it("reserves the identity only for active results and cannot restore over a replacement", async () => {
    const { studentId, attemptId, subject } = await submissionFixture();
    const admin = await createUserFixture();
    await deleteSubmission({ attemptId, version: 1, reason: "Sent in error" }, admin, "delete");
    await createAttemptFixture({ studentId, subjectId: subject, attemptNo: 1 });
    await expect(
      restoreSubmission({ attemptId, version: 2 }, admin, "restore-conflict"),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    const [attempt] = await db
      .select({ version: examAttempts.version, deletionReason: examAttempts.deletionReason })
      .from(examAttempts)
      .where(eq(examAttempts.id, attemptId));
    expect(attempt).toEqual({ version: 2, deletionReason: "Sent in error" });
    const events = await db.select().from(auditLog).where(eq(auditLog.entityId, attemptId));
    expect(events.map((event) => event.action)).toEqual(["attempt.deleted"]);
  });
});
