import { and, eq } from "drizzle-orm";

import { attemptRevisions, examAttempts, resultSlips } from "@/db/schema";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import type { SessionUser } from "@/modules/auth/guards";

import { createDownloadUrl } from "./storage";

export type AuthorisedSlip = {
  storageKey: string;
  filename: string;
  mimeType: string;
};

/**
 * Resolves the current slip and enforces ownership (BR-024, BR-049). A student receives
 * NOT_FOUND for another student's attempt; staff and administrators may read any slip.
 */
export async function getAuthorisedSlip(
  attemptId: string,
  user: SessionUser,
): Promise<AuthorisedSlip> {
  const rows = await db
    .select({
      studentId: examAttempts.studentId,
      storageKey: resultSlips.storageKey,
      filename: resultSlips.originalFilename,
      mimeType: resultSlips.mimeType,
    })
    .from(examAttempts)
    .innerJoin(
      resultSlips,
      and(eq(resultSlips.attemptId, examAttempts.id), eq(resultSlips.isCurrent, true)),
    )
    .where(eq(examAttempts.id, attemptId))
    .limit(1);

  const row = rows[0];
  if (!row) {
    throw new AppError("NOT_FOUND", "No result slip is available for this attempt.");
  }

  if (user.role === "student" && user.studentId !== row.studentId) {
    throw new AppError("NOT_FOUND", "No result slip is available for this attempt.");
  }

  return { storageKey: row.storageKey, filename: row.filename, mimeType: row.mimeType };
}

/** BR-024: a 60-second URL is minted on demand and never stored or logged. */
export async function createAuthorisedDownload(
  attemptId: string,
  user: SessionUser,
  revisionId?: string,
): Promise<string> {
  if (revisionId) {
    if (user.role !== "admin" && user.role !== "staff") {
      throw new AppError("NOT_FOUND", "No previous Result Slip is available.");
    }
    const [previous] = await db
      .select({ storageKey: resultSlips.storageKey })
      .from(attemptRevisions)
      .innerJoin(
        resultSlips,
        and(
          eq(resultSlips.id, attemptRevisions.previousSlipId),
          eq(resultSlips.attemptId, attemptRevisions.attemptId),
        ),
      )
      .where(and(eq(attemptRevisions.attemptId, attemptId), eq(attemptRevisions.id, revisionId)))
      .limit(1);
    if (!previous) throw new AppError("NOT_FOUND", "No previous Result Slip is available.");
    return createDownloadUrl(previous.storageKey);
  }
  const slip = await getAuthorisedSlip(attemptId, user);
  return createDownloadUrl(slip.storageKey);
}
