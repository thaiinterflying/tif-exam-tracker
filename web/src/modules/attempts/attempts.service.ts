import { createHash } from "node:crypto";

import { and, count, desc, eq, isNull, ne } from "drizzle-orm";
import { sql } from "drizzle-orm";

import {
  attemptRevisions,
  examAttempts,
  examCategories,
  notifications,
  resultSlips,
  studentExamTypes,
  students,
  subjects,
  users,
} from "@/db/schema";
import { db } from "@/lib/db";
import { AppError, hasDatabaseCode } from "@/lib/errors";
import { writeAudit } from "@/modules/audit/audit.service";
import type { SessionUser } from "@/modules/auth/guards";
import {
  isStudentPortalEnabled,
  isStudentSubmissionEnabled,
} from "@/modules/student-portal/portal-settings";
import {
  deleteObjectQuietly,
  downloadObject,
  MAX_SLIP_BYTES,
  promoteQuarantineObject,
  sanitiseFilename,
  sniffMimeType,
} from "@/modules/slips/storage";

import type {
  AttemptCreateInput,
  ApproveAttemptInput,
  ReopenAttemptInput,
  ResubmitAttemptInput,
  ReturnAttemptInput,
  StudentAttemptCreateInput,
} from "./attempts.types";
import {
  getAttemptForService,
  getVerificationDetail,
  listAttemptRevisions,
  listCorrectionCategories,
} from "./attempts.repository";

const QUARANTINE_PATTERN = /^quarantine\/[0-9a-f-]{36}\/[0-9a-f-]{36}$/;

function assertOwnQuarantineUpload(path: string, actorId: string): void {
  if (!QUARANTINE_PATTERN.test(path)) {
    throw new AppError("VALIDATION_ERROR", "Upload the result slip again.");
  }
  if (!path.startsWith(`quarantine/${actorId}/`)) {
    throw new AppError("FORBIDDEN", "This upload does not belong to your session.");
  }
}

async function readValidatedUpload(
  input: Pick<AttemptCreateInput, "uploadPath" | "uploadMimeType">,
) {
  const stored = await downloadObject(input.uploadPath);
  if (stored.size <= 0 || stored.size > MAX_SLIP_BYTES) {
    await deleteObjectQuietly(input.uploadPath);
    throw new AppError("FILE_TOO_LARGE", "The result slip must be 10 MiB or smaller.");
  }

  const sniffed = sniffMimeType(stored.bytes);
  if (!sniffed || sniffed !== input.uploadMimeType) {
    await deleteObjectQuietly(input.uploadPath);
    throw new AppError(
      "UNSUPPORTED_FILE_TYPE",
      "The file content does not match an accepted PDF or image format.",
    );
  }
  return { stored, sniffed };
}

export type CreatedAttempt = {
  attemptId: string;
  studentNumber: string;
};

/**
 * BR-009 to BR-015, BR-022 to BR-024, BR-058. The upload is validated by magic bytes
 * before any database row exists; the object is promoted to its permanent private path
 * only after validation. A failed transaction removes the promoted object best-effort.
 */
export async function createAttempt(
  input: AttemptCreateInput,
  actor: SessionUser,
  requestId: string,
): Promise<CreatedAttempt> {
  const studentRows = await db
    .select({
      id: students.id,
      studentNumber: students.studentNumber,
      status: students.status,
      fullName: students.fullName,
    })
    .from(students)
    .where(eq(students.studentNumber, input.studentNumber))
    .limit(1);

  const student = studentRows[0];
  if (!student) {
    throw new AppError("NOT_FOUND", "The student record does not exist.");
  }

  if (student.status !== "active") {
    throw new AppError("VALIDATION_ERROR", "Check the highlighted fields.", {
      fieldErrors: { studentNumber: ["Archived students cannot receive new attempts."] },
    });
  }

  const assignment = await db
    .select({ categoryCode: studentExamTypes.categoryCode })
    .from(studentExamTypes)
    .where(
      and(
        eq(studentExamTypes.studentId, student.id),
        eq(studentExamTypes.categoryCode, input.categoryCode),
      ),
    )
    .limit(1);

  if (assignment.length === 0) {
    throw new AppError("VALIDATION_ERROR", "Check the highlighted fields.", {
      fieldErrors: {
        categoryCode: ["This exam type is not assigned to the student."],
      },
    });
  }

  const subjectRows = await db
    .select({ id: subjects.id, categoryCode: subjects.categoryCode, code: subjects.code })
    .from(subjects)
    .where(and(eq(subjects.id, input.subjectId), eq(subjects.isActive, true)))
    .limit(1);

  const subject = subjectRows[0];
  if (!subject || subject.categoryCode !== input.categoryCode) {
    throw new AppError("VALIDATION_ERROR", "Check the highlighted fields.", {
      fieldErrors: { subjectId: ["Choose a subject in the selected exam type."] },
    });
  }

  assertOwnQuarantineUpload(input.uploadPath, actor.id);

  const duplicate = await db
    .select({ id: examAttempts.id })
    .from(examAttempts)
    .where(
      and(
        eq(examAttempts.studentId, student.id),
        isNull(examAttempts.deletedAt),
        eq(examAttempts.categoryCode, input.categoryCode),
        eq(examAttempts.subjectId, input.subjectId),
        eq(examAttempts.attemptNo, input.attemptNo),
      ),
    )
    .limit(1);

  if (duplicate.length > 0) {
    throw new AppError("CONFLICT", "Check the highlighted fields.", {
      fieldErrors: {
        attemptNo: ["This attempt number already exists for the subject."],
      },
    });
  }

  const { stored, sniffed } = await readValidatedUpload(input);
  const checksum = createHash("sha256").update(stored.bytes).digest("hex");
  const permanentPath = `slips/${student.id}/${input.categoryCode}/${crypto.randomUUID()}`;

  await promoteQuarantineObject(input.uploadPath, permanentPath, stored.bytes, sniffed);

  try {
    const created = await db.transaction(async (tx) => {
      const stillDuplicate = await tx
        .select({ id: examAttempts.id })
        .from(examAttempts)
        .where(
          and(
            eq(examAttempts.studentId, student.id),
            isNull(examAttempts.deletedAt),
            eq(examAttempts.categoryCode, input.categoryCode),
            eq(examAttempts.subjectId, input.subjectId),
            eq(examAttempts.attemptNo, input.attemptNo),
          ),
        )
        .limit(1);

      if (stillDuplicate.length > 0) {
        throw new AppError("CONFLICT", "Check the highlighted fields.", {
          fieldErrors: { attemptNo: ["This attempt number already exists for the subject."] },
        });
      }

      const inserted = await tx
        .insert(examAttempts)
        .values({
          studentId: student.id,
          categoryCode: input.categoryCode,
          subjectId: input.subjectId,
          examDate: input.examDate,
          attemptNo: input.attemptNo,
          result: input.result,
          score: input.score ?? null,
          status: "awaiting_verification",
          studentNote: input.studentNote ?? null,
          submittedBy: actor.id,
          submittedAt: new Date(),
          version: 1,
        })
        .returning({ id: examAttempts.id });

      const attempt = inserted[0];
      if (!attempt) throw new Error("The attempt was not created.");

      await tx.insert(resultSlips).values({
        attemptId: attempt.id,
        revisionNo: 1,
        storageKey: permanentPath,
        originalFilename: sanitiseFilename(input.uploadFilename),
        mimeType: sniffed,
        sizeBytes: stored.size,
        checksumSha256: checksum,
        uploadedBy: actor.id,
        isCurrent: true,
      });

      await writeAudit(tx, {
        requestId,
        actorUserId: actor.id,
        actorRole: actor.role,
        action: "attempt.created",
        entityType: "exam_attempt",
        entityId: attempt.id,
        summary:
          actor.role === "student"
            ? `Student ${student.studentNumber} submitted ${input.categoryCode} ${subject.code} attempt ${input.attemptNo}`
            : `Recorded ${input.categoryCode} ${subject.code} attempt ${input.attemptNo} for ${student.studentNumber}`,
        after: {
          studentNumber: student.studentNumber,
          categoryCode: input.categoryCode,
          subjectCode: subject.code,
          examDate: input.examDate,
          attemptNo: input.attemptNo,
          result: input.result,
          score: input.score ?? null,
          status: "awaiting_verification",
        },
      });

      return { attemptId: attempt.id, studentNumber: student.studentNumber };
    });

    return created;
  } catch (error) {
    await deleteObjectQuietly(permanentPath);
    throw error;
  }
}

/**
 * BR-059, BR-060, DC-012. A student submission never accepts a student number from the
 * request: the linked record is resolved from `users.student_id` on the session, and the
 * shared create path forces `Awaiting verification`. The same flag is checked by the page
 * and the upload route; this check is the final server-side guard.
 */
/**
 * Resolves the only student a student actor may act for. The identifier always comes from
 * `users.student_id`; this function never accepts a student number or id from a request
 * (BR-059). Exported so ownership can be tested without the storage path.
 */
export async function resolveOwnStudent(actor: SessionUser): Promise<{
  studentNumber: string;
  status: "active" | "archived";
}> {
  if (actor.role !== "student" || !actor.studentId) {
    throw new AppError("FORBIDDEN", "You do not have permission to perform this action.");
  }

  const studentRows = await db
    .select({ studentNumber: students.studentNumber, status: students.status })
    .from(students)
    .where(eq(students.id, actor.studentId))
    .limit(1);

  const student = studentRows[0];
  if (!student) {
    throw new AppError("NOT_FOUND", "Your student record is not linked to this account.");
  }

  return student;
}

export async function createOwnAttempt(
  input: StudentAttemptCreateInput,
  actor: SessionUser,
  requestId: string,
): Promise<CreatedAttempt> {
  const student = await resolveOwnStudent(actor);

  if (actor.mustChangePassword) {
    throw new AppError("FORBIDDEN", "Change your password before submitting a result.");
  }

  if (!(await isStudentSubmissionEnabled())) {
    throw new AppError("NOT_FOUND", "This page is not available.");
  }

  if (student.status !== "active") {
    throw new AppError(
      "FORBIDDEN",
      "Your student record is not active. Contact the training office.",
    );
  }

  return createAttempt({ ...input, studentNumber: student.studentNumber }, actor, requestId);
}

async function assertCurrentSlip(attemptId: string): Promise<void> {
  const rows = await db
    .select({ id: resultSlips.id })
    .from(resultSlips)
    .where(and(eq(resultSlips.attemptId, attemptId), eq(resultSlips.isCurrent, true)))
    .limit(1);

  if (rows.length === 0) {
    throw new AppError(
      "VALIDATION_ERROR",
      "A current Result Slip is required before this decision.",
    );
  }
}

async function writeRevision(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  options: {
    attemptId: string;
    snapshot: Record<string, unknown>;
    action: "returned" | "resubmitted" | "reopened";
    actor: SessionUser;
    reason: string | null;
    previousSlipId: string | null;
  },
): Promise<void> {
  const rows = await tx
    .select({ value: count() })
    .from(attemptRevisions)
    .where(eq(attemptRevisions.attemptId, options.attemptId));

  const revisionNo = Number(rows[0]?.value ?? 0) + 1;

  await tx.insert(attemptRevisions).values({
    attemptId: options.attemptId,
    revisionNo,
    snapshot: options.snapshot,
    action: options.action,
    actorUserId: options.actor.id,
    actorRole: options.actor.role,
    reason: options.reason,
    previousSlipId: options.previousSlipId,
  });
}

function staleOrInvalid(currentStatus: string, expected: string): AppError {
  if (currentStatus !== expected) {
    return new AppError("INVALID_TRANSITION", "This record changed status. Reload the page.");
  }
  return new AppError("STALE_VERSION", "This record changed. Reload and try again.");
}

export async function approveAttempt(
  input: ApproveAttemptInput,
  actor: SessionUser,
  requestId: string,
): Promise<void> {
  const attempt = await getAttemptForService(input.attemptId);
  if (!attempt) throw new AppError("NOT_FOUND", "The attempt does not exist.");
  if (attempt.status !== "awaiting_verification") {
    throw new AppError("INVALID_TRANSITION", "Only an awaiting record can be approved.");
  }
  if (attempt.version !== input.version) {
    throw new AppError("STALE_VERSION", "This record changed. Reload and try again.");
  }

  await assertCurrentSlip(attempt.id);

  await db.transaction(async (tx) => {
    const updated = await tx
      .update(examAttempts)
      .set({
        status: "verified",
        reviewedBy: actor.id,
        reviewedAt: new Date(),
        documentVerified: true,
        documentChecks: {
          identity: true,
          subjectAndDate: true,
          result: true,
        },
        version: sql`${examAttempts.version} + 1`,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(examAttempts.id, attempt.id),
          isNull(examAttempts.deletedAt),
          eq(examAttempts.version, input.version),
          eq(examAttempts.status, "awaiting_verification"),
        ),
      )
      .returning({ id: examAttempts.id });

    if (updated.length === 0) {
      const current = await tx
        .select({ status: examAttempts.status })
        .from(examAttempts)
        .where(eq(examAttempts.id, attempt.id))
        .limit(1);
      throw staleOrInvalid(current[0]?.status ?? "missing", "awaiting_verification");
    }

    await writeAudit(tx, {
      requestId,
      actorUserId: actor.id,
      actorRole: actor.role,
      action: "attempt.approved",
      entityType: "exam_attempt",
      entityId: attempt.id,
      summary: "Approved a result and recorded document verification",
      before: { status: attempt.status, version: attempt.version },
      after: {
        status: "verified",
        documentVerified: true,
        checks: { identity: true, subjectAndDate: true, result: true },
      },
    });
  });
}

export async function returnAttempt(
  input: ReturnAttemptInput,
  actor: SessionUser,
  requestId: string,
): Promise<void> {
  const attempt = await getAttemptForService(input.attemptId);
  if (!attempt) throw new AppError("NOT_FOUND", "The attempt does not exist.");
  if (attempt.status !== "awaiting_verification") {
    throw new AppError("INVALID_TRANSITION", "Only an awaiting record can be returned.");
  }
  if (attempt.version !== input.version) {
    throw new AppError("STALE_VERSION", "This record changed. Reload and try again.");
  }

  await db.transaction(async (tx) => {
    const updated = await tx
      .update(examAttempts)
      .set({
        status: "returned",
        reviewedBy: actor.id,
        reviewedAt: new Date(),
        reviewNote: input.reason,
        documentVerified: false,
        documentChecks: null,
        version: sql`${examAttempts.version} + 1`,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(examAttempts.id, attempt.id),
          isNull(examAttempts.deletedAt),
          eq(examAttempts.version, input.version),
          eq(examAttempts.status, "awaiting_verification"),
        ),
      )
      .returning({ id: examAttempts.id });

    if (updated.length === 0) {
      const current = await tx
        .select({ status: examAttempts.status })
        .from(examAttempts)
        .where(eq(examAttempts.id, attempt.id))
        .limit(1);
      throw staleOrInvalid(current[0]?.status ?? "missing", "awaiting_verification");
    }

    const studentRows = await tx
      .select({ email: students.email, name: students.fullName })
      .from(students)
      .where(eq(students.id, attempt.studentId))
      .limit(1);

    const linkedAccount = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.studentId, attempt.studentId))
      .limit(1);

    const student = studentRows[0];
    await tx.insert(notifications).values({
      type: "result_returned",
      channel: "in_app",
      recipientUserId: linkedAccount[0]?.id ?? null,
      studentId: attempt.studentId,
      attemptId: attempt.id,
      toEmail: student?.email ?? null,
      subject: "Result returned for correction",
      body: `Your result was returned for correction: ${input.reason}`,
      deliveryStatus: "delivered",
    });

    await writeAudit(tx, {
      requestId,
      actorUserId: actor.id,
      actorRole: actor.role,
      action: "attempt.returned",
      entityType: "exam_attempt",
      entityId: attempt.id,
      summary: "Returned a result for correction",
      before: { status: attempt.status, version: attempt.version },
      after: { status: "returned", reviewNote: input.reason },
    });
  });
}

export async function reopenAttempt(
  input: ReopenAttemptInput,
  actor: SessionUser,
  requestId: string,
): Promise<void> {
  if (actor.role !== "admin") {
    throw new AppError("FORBIDDEN", "Only an administrator can reopen a verified result.");
  }

  const attempt = await getAttemptForService(input.attemptId);
  if (!attempt) throw new AppError("NOT_FOUND", "The attempt does not exist.");
  if (attempt.status !== "verified") {
    throw new AppError("INVALID_TRANSITION", "Only a verified record can be reopened.");
  }
  if (attempt.version !== input.version) {
    throw new AppError("STALE_VERSION", "This record changed. Reload and try again.");
  }

  const slipRows = await db
    .select({ id: resultSlips.id })
    .from(resultSlips)
    .where(and(eq(resultSlips.attemptId, attempt.id), eq(resultSlips.isCurrent, true)))
    .limit(1);

  await db.transaction(async (tx) => {
    const updated = await tx
      .update(examAttempts)
      .set({
        status: "awaiting_verification",
        reviewedBy: null,
        reviewedAt: null,
        reviewNote: null,
        documentVerified: false,
        documentChecks: null,
        version: sql`${examAttempts.version} + 1`,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(examAttempts.id, attempt.id),
          isNull(examAttempts.deletedAt),
          eq(examAttempts.version, input.version),
          eq(examAttempts.status, "verified"),
        ),
      )
      .returning({ id: examAttempts.id });

    if (updated.length === 0) {
      const current = await tx
        .select({ status: examAttempts.status })
        .from(examAttempts)
        .where(eq(examAttempts.id, attempt.id))
        .limit(1);
      throw staleOrInvalid(current[0]?.status ?? "missing", "verified");
    }

    await writeRevision(tx, {
      attemptId: attempt.id,
      snapshot: {
        examDate: attempt.examDate,
        attemptNo: attempt.attemptNo,
        result: attempt.result,
        score: attempt.score,
        status: attempt.status,
        reviewNote: attempt.reviewNote,
        documentVerified: attempt.documentVerified,
        version: attempt.version,
      },
      action: "reopened",
      actor,
      reason: input.reason,
      previousSlipId: slipRows[0]?.id ?? null,
    });

    await writeAudit(tx, {
      requestId,
      actorUserId: actor.id,
      actorRole: actor.role,
      action: "attempt.reopened",
      entityType: "exam_attempt",
      entityId: attempt.id,
      summary: "Reopened a verified result",
      before: { status: "verified", version: attempt.version },
      after: { status: "awaiting_verification", reason: input.reason },
    });
  });
}

function duplicateCorrection(): AppError {
  return new AppError("CONFLICT", "Check the highlighted fields.", {
    fieldErrors: { attemptNo: ["This attempt number already exists for the subject."] },
  });
}

async function prepareReplacementSlip(
  input: NonNullable<ResubmitAttemptInput["replacementSlip"]>,
  actorId: string,
  studentId: string,
  categoryCode: string,
) {
  assertOwnQuarantineUpload(input.uploadPath, actorId);
  const { stored, sniffed } = await readValidatedUpload(input);
  const storageKey = `slips/${studentId}/${categoryCode}/${crypto.randomUUID()}`;
  await promoteQuarantineObject(input.uploadPath, storageKey, stored.bytes, sniffed, {
    keepQuarantine: true,
  });
  return {
    storageKey,
    originalFilename: sanitiseFilename(input.uploadFilename),
    mimeType: sniffed,
    sizeBytes: stored.size,
    checksumSha256: createHash("sha256").update(stored.bytes).digest("hex"),
  };
}

async function correctionOwner(actor: SessionUser): Promise<string> {
  if (
    actor.role !== "student" ||
    !actor.isActive ||
    actor.mustChangePassword ||
    !actor.studentId ||
    !(await isStudentPortalEnabled())
  ) {
    throw new AppError("NOT_FOUND", "The attempt does not exist.");
  }
  const [student] = await db
    .select({ id: students.id })
    .from(students)
    .where(and(eq(students.id, actor.studentId), eq(students.status, "active")))
    .limit(1);
  if (!student) throw new AppError("NOT_FOUND", "The attempt does not exist.");
  return student.id;
}

export async function canUploadCorrectionSlip(
  attemptId: string,
  actor: SessionUser,
): Promise<boolean> {
  try {
    const owner = await correctionOwner(actor);
    const attempt = await getAttemptForService(attemptId, owner);
    return attempt?.status === "returned";
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") return false;
    throw error;
  }
}

export async function getOwnCorrection(
  attemptId: string,
  actor: SessionUser,
): Promise<
  | { status: "not_found" }
  | { status: "not_returned" }
  | {
      status: "returned";
      attempt: NonNullable<Awaited<ReturnType<typeof getVerificationDetail>>>;
      categories: Awaited<ReturnType<typeof listCorrectionCategories>>;
      revisions: Awaited<ReturnType<typeof listAttemptRevisions>>;
    }
> {
  let owner: string;
  try {
    owner = await correctionOwner(actor);
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") return { status: "not_found" };
    throw error;
  }
  const attempt = await getVerificationDetail(attemptId, owner);
  if (!attempt) return { status: "not_found" };
  if (attempt.status !== "returned") return { status: "not_returned" };
  const [categories, revisions] = await Promise.all([
    listCorrectionCategories(attempt),
    listAttemptRevisions(attempt.id, owner),
  ]);
  return { status: "returned", attempt, categories, revisions };
}

export async function resubmitAttempt(
  input: ResubmitAttemptInput,
  actor: SessionUser,
  requestId: string,
): Promise<void> {
  const owner = actor.role === "student" ? await correctionOwner(actor) : undefined;
  const attempt = await getAttemptForService(input.attemptId, owner);
  if (!attempt) throw new AppError("NOT_FOUND", "The attempt does not exist.");
  if (attempt.status !== "returned") {
    throw new AppError("INVALID_TRANSITION", "Only a returned record can be resubmitted.");
  }
  if (attempt.version !== input.version) {
    throw new AppError("STALE_VERSION", "This record changed. Reload and try again.");
  }

  const replacement = input.replacementSlip;
  const newSlip = replacement
    ? await prepareReplacementSlip(replacement, actor.id, attempt.studentId, attempt.categoryCode)
    : undefined;

  try {
    await db.transaction(async (tx) => {
      if (input.categoryCode !== attempt.categoryCode) {
        const [assignment] = await tx
          .select({ code: studentExamTypes.categoryCode })
          .from(studentExamTypes)
          .where(
            and(
              eq(studentExamTypes.studentId, attempt.studentId),
              eq(studentExamTypes.categoryCode, input.categoryCode),
            ),
          )
          .limit(1);
        if (!assignment) {
          throw new AppError("VALIDATION_ERROR", "Check the highlighted fields.", {
            fieldErrors: { categoryCode: ["Choose an assigned exam type."] },
          });
        }
      }

      if (input.subjectId !== attempt.subjectId || input.categoryCode !== attempt.categoryCode) {
        const [subject] = await tx
          .select({ id: subjects.id })
          .from(subjects)
          .where(
            and(
              eq(subjects.id, input.subjectId),
              eq(subjects.categoryCode, input.categoryCode),
              eq(subjects.isActive, true),
            ),
          )
          .limit(1);
        if (!subject) {
          throw new AppError("VALIDATION_ERROR", "Check the highlighted fields.", {
            fieldErrors: { subjectId: ["Choose an active subject in the selected exam type."] },
          });
        }
      }

      const [duplicate] = await tx
        .select({ id: examAttempts.id })
        .from(examAttempts)
        .where(
          and(
            eq(examAttempts.studentId, attempt.studentId),
            isNull(examAttempts.deletedAt),
            eq(examAttempts.categoryCode, input.categoryCode),
            eq(examAttempts.subjectId, input.subjectId),
            eq(examAttempts.attemptNo, input.attemptNo),
            ne(examAttempts.id, attempt.id),
          ),
        )
        .limit(1);
      if (duplicate) throw duplicateCorrection();

      const updated = await tx
        .update(examAttempts)
        .set({
          categoryCode: input.categoryCode,
          subjectId: input.subjectId,
          attemptNo: input.attemptNo,
          examDate: input.examDate,
          result: input.result,
          score: input.score ?? null,
          status: "awaiting_verification",
          reviewedBy: null,
          reviewedAt: null,
          reviewNote: null,
          documentVerified: false,
          documentChecks: null,
          documentVerifiedBy: null,
          documentVerifiedAt: null,
          studentNote: input.correctionNote || attempt.studentNote,
          resubmittedAt: new Date(),
          version: sql`${examAttempts.version} + 1`,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(examAttempts.id, attempt.id),
            isNull(examAttempts.deletedAt),
            eq(examAttempts.version, input.version),
            eq(examAttempts.status, "returned"),
            owner ? eq(examAttempts.studentId, owner) : undefined,
          ),
        )
        .returning({ id: examAttempts.id });

      if (updated.length === 0) {
        const current = await tx
          .select({ status: examAttempts.status })
          .from(examAttempts)
          .where(eq(examAttempts.id, attempt.id))
          .limit(1);
        throw staleOrInvalid(current[0]?.status ?? "missing", "returned");
      }

      const [currentSlip] = await tx
        .select({ id: resultSlips.id })
        .from(resultSlips)
        .where(and(eq(resultSlips.attemptId, attempt.id), eq(resultSlips.isCurrent, true)))
        .limit(1);
      if (!currentSlip && !newSlip) {
        throw new AppError("VALIDATION_ERROR", "Attach a Result Slip before resubmitting.");
      }

      if (newSlip) {
        const [latest] = await tx
          .select({ revisionNo: resultSlips.revisionNo })
          .from(resultSlips)
          .where(eq(resultSlips.attemptId, attempt.id))
          .orderBy(desc(resultSlips.revisionNo))
          .limit(1);
        if (currentSlip) {
          await tx
            .update(resultSlips)
            .set({ isCurrent: false })
            .where(eq(resultSlips.id, currentSlip.id));
        }
        await tx.insert(resultSlips).values({
          ...newSlip,
          attemptId: attempt.id,
          revisionNo: (latest?.revisionNo ?? 0) + 1,
          uploadedBy: actor.id,
          isCurrent: true,
        });
      }

      await writeRevision(tx, {
        attemptId: attempt.id,
        snapshot: attempt,
        action: "resubmitted",
        actor,
        reason: input.correctionNote || null,
        previousSlipId: currentSlip?.id ?? null,
      });

      await writeAudit(tx, {
        requestId,
        actorUserId: actor.id,
        actorRole: actor.role,
        action: "attempt.resubmitted",
        entityType: "exam_attempt",
        entityId: attempt.id,
        summary: "Corrected and resubmitted a returned result",
        before: {
          status: attempt.status,
          categoryCode: attempt.categoryCode,
          subjectId: attempt.subjectId,
          attemptNo: attempt.attemptNo,
          examDate: attempt.examDate,
          result: attempt.result,
          score: attempt.score,
          version: attempt.version,
        },
        after: {
          status: "awaiting_verification",
          categoryCode: input.categoryCode,
          subjectId: input.subjectId,
          attemptNo: input.attemptNo,
          examDate: input.examDate,
          result: input.result,
          score: input.score ?? null,
          slipReplaced: Boolean(newSlip),
        },
      });
    });
  } catch (error) {
    if (newSlip) await deleteObjectQuietly(newSlip.storageKey);
    const cause = error instanceof Error ? error.cause : undefined;
    if (
      hasDatabaseCode(cause) &&
      cause.code === "23505" &&
      (cause.constraint === "exam_attempts_active_identity_key" ||
        ("constraint_name" in cause &&
          cause.constraint_name === "exam_attempts_active_identity_key"))
    )
      throw duplicateCorrection();
    throw error;
  }
}

export type StudentSubjectOption = {
  id: string;
  code: string;
  name: string;
  nextAttemptNo: number | null;
};

export type StudentAttemptContext = {
  student: { studentNumber: string; fullName: string; status: "active" | "archived" };
  categories: {
    code: string;
    name: string;
    subjects: StudentSubjectOption[];
  }[];
};

export async function getStudentAttemptContext(
  studentNumber: string,
): Promise<StudentAttemptContext | null> {
  const studentRows = await db
    .select({
      id: students.id,
      studentNumber: students.studentNumber,
      fullName: students.fullName,
      status: students.status,
    })
    .from(students)
    .where(eq(students.studentNumber, studentNumber))
    .limit(1);

  const student = studentRows[0];
  if (!student) return null;

  const assigned = await db
    .select({ code: studentExamTypes.categoryCode, name: examCategories.name })
    .from(studentExamTypes)
    .innerJoin(examCategories, eq(examCategories.code, studentExamTypes.categoryCode))
    .where(eq(studentExamTypes.studentId, student.id))
    .orderBy(examCategories.sortOrder);

  const subjectRows = await db
    .select({
      id: subjects.id,
      categoryCode: subjects.categoryCode,
      code: subjects.code,
      name: subjects.name,
    })
    .from(subjects)
    .where(eq(subjects.isActive, true))
    .orderBy(subjects.sortOrder, subjects.code);

  const attemptRows = await db
    .select({ subjectId: examAttempts.subjectId, attemptNo: examAttempts.attemptNo })
    .from(examAttempts)
    .where(and(eq(examAttempts.studentId, student.id), isNull(examAttempts.deletedAt)));

  const maxBySubject = new Map<string, number>();
  for (const row of attemptRows) {
    const current = maxBySubject.get(row.subjectId) ?? 0;
    if (row.attemptNo > current) maxBySubject.set(row.subjectId, row.attemptNo);
  }

  return {
    student: {
      studentNumber: student.studentNumber,
      fullName: student.fullName,
      status: student.status,
    },
    categories: assigned.map((category) => ({
      code: category.code,
      name: category.name,
      subjects: subjectRows
        .filter((subject) => subject.categoryCode === category.code)
        .map((subject) => {
          const max = maxBySubject.get(subject.id) ?? 0;
          return {
            id: subject.id,
            code: subject.code,
            name: subject.name,
            nextAttemptNo: max >= 99 ? null : max + 1,
          };
        }),
    })),
  };
}
