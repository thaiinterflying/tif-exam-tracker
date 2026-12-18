import { and, count, eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import {
  attemptRevisions,
  auditLog,
  examAttempts,
  notifications,
  systemSettings,
} from "@/db/schema";
import { db } from "@/lib/db";
import {
  approveAttempt,
  canUploadCorrectionSlip,
  getOwnCorrection,
  reopenAttempt,
  resubmitAttempt,
  returnAttempt,
} from "@/modules/attempts/attempts.service";
import { closeDatabase, resetDatabase } from "@/test/db";
import {
  createAttemptFixture,
  createStudentFixture,
  createStudentUserFixture,
  createUserFixture,
  seedLookups,
  subjectId,
} from "@/test/fixtures";
import { STUDENT_PORTAL_SETTING_KEY } from "@/modules/student-portal/portal-settings";

beforeEach(async () => {
  await resetDatabase();
  await seedLookups();
});

afterAll(async () => {
  await closeDatabase();
});

async function pendingAttempt(options?: { withSlip?: boolean; version?: number }) {
  const student = await createStudentFixture(["CPL(A)"]);
  const subject = await subjectId("010");
  const attempt = await createAttemptFixture({
    studentId: student.id,
    subjectId: subject,
    withSlip: options?.withSlip ?? true,
    version: options?.version ?? 1,
  });
  return { student, subject, attempt };
}

describe("verification workflow integration", () => {
  it("lets only the linked student resubmit their returned attempt and audits the student", async () => {
    await db.insert(systemSettings).values({ key: STUDENT_PORTAL_SETTING_KEY, value: true });
    const student = await createStudentFixture(["CPL(A)", "MER"]);
    const other = await createStudentFixture(["CPL(A)"]);
    const owner = await createStudentUserFixture(student.id);
    const otherUser = await createStudentUserFixture(other.id);
    const attempt = await createAttemptFixture({
      studentId: student.id,
      subjectId: await subjectId("010"),
      status: "returned",
      withSlip: true,
    });
    const newSubjectId = await subjectId("MER-01");
    const input = {
      attemptId: attempt.id,
      version: 1,
      categoryCode: "MER",
      subjectId: newSubjectId,
      examDate: "2026-10-20",
      attemptNo: 2,
      result: "pass" as const,
      correctionNote: "",
    };

    await expect(getOwnCorrection(attempt.id, otherUser)).resolves.toEqual({ status: "not_found" });
    await expect(canUploadCorrectionSlip(attempt.id, otherUser)).resolves.toBe(false);
    await expect(resubmitAttempt(input, otherUser, "foreign-correction")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(getOwnCorrection(attempt.id, owner)).resolves.toMatchObject({
      status: "returned",
    });
    await expect(canUploadCorrectionSlip(attempt.id, owner)).resolves.toBe(true);

    await resubmitAttempt(input, owner, "own-correction");
    const [saved] = await db.select().from(examAttempts).where(eq(examAttempts.id, attempt.id));
    expect(saved).toMatchObject({
      status: "awaiting_verification",
      categoryCode: "MER",
      subjectId: newSubjectId,
      attemptNo: 2,
      version: 2,
    });
    const [event] = await db
      .select()
      .from(auditLog)
      .where(eq(auditLog.action, "attempt.resubmitted"));
    expect(event).toMatchObject({ actorRole: "student", actorUserId: owner.id });
    const [revision] = await db
      .select()
      .from(attemptRevisions)
      .where(eq(attemptRevisions.attemptId, attempt.id));
    expect(revision).toMatchObject({ previousSlipId: attempt.slipId, action: "resubmitted" });
    await expect(getOwnCorrection(attempt.id, owner)).resolves.toEqual({ status: "not_returned" });
    await expect(resubmitAttempt(input, owner, "already-resubmitted")).rejects.toMatchObject({
      code: "INVALID_TRANSITION",
    });

    await db
      .update(systemSettings)
      .set({ value: false })
      .where(eq(systemSettings.key, STUDENT_PORTAL_SETTING_KEY));
    await expect(getOwnCorrection(attempt.id, owner)).resolves.toEqual({ status: "not_found" });
  });

  it("blocks approval when no current slip exists", async () => {
    const { attempt } = await pendingAttempt({ withSlip: false });
    const staff = await createUserFixture("staff");

    await expect(
      approveAttempt(
        {
          attemptId: attempt.id,
          version: 1,
          checkIdentity: "on",
          checkSubjectDate: "on",
          checkResult: "on",
        },
        staff,
        "req-no-slip",
      ),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("approves an awaiting record with all checks and audits it", async () => {
    const { attempt } = await pendingAttempt();
    const staff = await createUserFixture("staff");

    await approveAttempt(
      {
        attemptId: attempt.id,
        version: 1,
        checkIdentity: "on",
        checkSubjectDate: "on",
        checkResult: "on",
      },
      staff,
      "req-approve",
    );

    const rows = await db.select().from(examAttempts).where(eq(examAttempts.id, attempt.id));
    expect(rows[0]?.status).toBe("verified");
    expect(rows[0]?.version).toBe(2);
    expect(rows[0]?.documentVerified).toBe(true);
    expect(rows[0]?.reviewedBy).toBe(staff.id);

    const audit = await db.select().from(auditLog).where(eq(auditLog.action, "attempt.approved"));
    expect(audit).toHaveLength(1);
  });

  it("rejects a stale version with STALE_VERSION", async () => {
    const { attempt } = await pendingAttempt();
    const staff = await createUserFixture("staff");

    await expect(
      approveAttempt(
        {
          attemptId: attempt.id,
          version: 2,
          checkIdentity: "on",
          checkSubjectDate: "on",
          checkResult: "on",
        },
        staff,
        "req-stale",
      ),
    ).rejects.toMatchObject({ code: "STALE_VERSION" });
  });

  it("returns a record, creates exactly one notification and rejects a second return", async () => {
    const { student, attempt } = await pendingAttempt();
    const staff = await createUserFixture("staff");

    await returnAttempt(
      { attemptId: attempt.id, version: 1, reason: "The slip does not show the subject." },
      staff,
      "req-return",
    );

    const rows = await db.select().from(examAttempts).where(eq(examAttempts.id, attempt.id));
    expect(rows[0]?.status).toBe("returned");
    expect(rows[0]?.reviewNote).toContain("does not show");

    const notices = await db
      .select()
      .from(notifications)
      .where(eq(notifications.attemptId, attempt.id));
    expect(notices).toHaveLength(1);
    expect(notices[0]?.studentId).toBe(student.id);
    expect(notices[0]?.type).toBe("result_returned");

    await expect(
      returnAttempt(
        { attemptId: attempt.id, version: 2, reason: "Returned a second time." },
        staff,
        "req-return-2",
      ),
    ).rejects.toMatchObject({ code: "INVALID_TRANSITION" });

    const after = await db
      .select({ value: count() })
      .from(notifications)
      .where(eq(notifications.attemptId, attempt.id));
    expect(Number(after[0]?.value)).toBe(1);
  });

  it("forbids staff reopen and allows an administrator reopen with a revision", async () => {
    const student = await createStudentFixture(["CPL(A)"]);
    const subject = await subjectId("010");
    const admin = await createUserFixture("admin");
    const staff = await createUserFixture("staff");
    const attempt = await createAttemptFixture({
      studentId: student.id,
      subjectId: subject,
      status: "verified",
      withSlip: true,
      reviewedBy: admin.id,
      reviewedAt: new Date(),
    });

    await expect(
      reopenAttempt(
        { attemptId: attempt.id, version: 1, reason: "A sufficient reason to reopen." },
        staff,
        "req-reopen-staff",
      ),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    await reopenAttempt(
      { attemptId: attempt.id, version: 1, reason: "A sufficient reason to reopen." },
      admin,
      "req-reopen-admin",
    );

    const rows = await db.select().from(examAttempts).where(eq(examAttempts.id, attempt.id));
    expect(rows[0]?.status).toBe("awaiting_verification");
    expect(rows[0]?.documentVerified).toBe(false);
    expect(rows[0]?.version).toBe(2);

    const revisions = await db
      .select()
      .from(attemptRevisions)
      .where(eq(attemptRevisions.attemptId, attempt.id));
    expect(revisions).toHaveLength(1);
    expect(revisions[0]?.action).toBe("reopened");
  });

  it("corrects a returned attempt identity, keeps its slip and archives the previous values", async () => {
    const student = await createStudentFixture(["CPL(A)", "MER"]);
    const subject = await subjectId("010");
    const correctedSubject = await subjectId("MER-01");
    const staff = await createUserFixture("staff");
    const attempt = await createAttemptFixture({
      studentId: student.id,
      subjectId: subject,
      status: "returned",
      withSlip: true,
      reviewedBy: staff.id,
      reviewedAt: new Date(),
      reviewNote: "Correct the score.",
      result: "fail",
    });

    await resubmitAttempt(
      {
        attemptId: attempt.id,
        version: 1,
        categoryCode: "MER",
        subjectId: correctedSubject,
        attemptNo: 2,
        examDate: "2026-10-21",
        result: "pass",
        score: 88,
        correctionNote: "Corrected the result against the official slip.",
      },
      staff,
      "req-resubmit",
    );

    const rows = await db.select().from(examAttempts).where(eq(examAttempts.id, attempt.id));
    expect(rows[0]?.status).toBe("awaiting_verification");
    expect(rows[0]?.result).toBe("pass");
    expect(rows[0]?.score).toBe(88);
    expect(rows[0]).toMatchObject({
      categoryCode: "MER",
      subjectId: correctedSubject,
      attemptNo: 2,
    });
    expect(rows[0]?.reviewedBy).toBeNull();
    expect(rows[0]?.reviewNote).toBeNull();
    expect(rows[0]?.version).toBe(2);
    expect(rows[0]?.studentNote).toContain("Corrected");

    const revisions = await db
      .select()
      .from(attemptRevisions)
      .where(eq(attemptRevisions.attemptId, attempt.id));
    expect(revisions).toHaveLength(1);
    expect(revisions[0]?.action).toBe("resubmitted");
    expect(revisions[0]?.previousSlipId).toBe(attempt.slipId);
    expect(revisions[0]?.snapshot).toMatchObject({
      categoryCode: "CPL(A)",
      subjectId: subject,
      attemptNo: 1,
    });

    const audit = await db
      .select()
      .from(auditLog)
      .where(and(eq(auditLog.action, "attempt.resubmitted"), eq(auditLog.entityId, attempt.id)));
    expect(audit).toHaveLength(1);
  });

  it("rejects a duplicate correction and refuses to resubmit without a slip", async () => {
    const staff = await createUserFixture("staff");
    const student = await createStudentFixture(["CPL(A)"]);
    const original = await subjectId("010");
    const taken = await subjectId("050");
    const attempt = await createAttemptFixture({
      studentId: student.id,
      subjectId: original,
      status: "returned",
    });
    await createAttemptFixture({ studentId: student.id, subjectId: taken });
    const correction = {
      attemptId: attempt.id,
      version: 1,
      categoryCode: "CPL(A)",
      subjectId: taken,
      attemptNo: 1,
      examDate: "2026-10-21",
      result: "pass" as const,
      correctionNote: "Corrected after review.",
    };
    await expect(
      resubmitAttempt(correction, staff, "req-duplicate-correction"),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(
      resubmitAttempt({ ...correction, subjectId: original }, staff, "req-missing-slip"),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(
      resubmitAttempt(
        { ...correction, categoryCode: "MER", subjectId: await subjectId("MER-01") },
        staff,
        "req-unassigned",
      ),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    const [unchanged] = await db.select().from(examAttempts).where(eq(examAttempts.id, attempt.id));
    expect(unchanged).toMatchObject({
      subjectId: original,
      attemptNo: 1,
      status: "returned",
      version: 1,
    });
    expect(
      await db.select().from(attemptRevisions).where(eq(attemptRevisions.attemptId, attempt.id)),
    ).toHaveLength(0);
  });

  it("enforces the attempt identity unique constraint", async () => {
    const student = await createStudentFixture(["CPL(A)"]);
    const subject = await subjectId("010");

    await createAttemptFixture({ studentId: student.id, subjectId: subject });

    await expect(
      createAttemptFixture({ studentId: student.id, subjectId: subject }),
    ).rejects.toMatchObject({ cause: { code: "23505" } });
  });
});
