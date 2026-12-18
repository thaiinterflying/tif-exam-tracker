import { db } from "@/lib/db";
import { AppError, hasDatabaseCode } from "@/lib/errors";
import { writeAudit } from "@/modules/audit/audit.service";
import type { SessionUser } from "@/modules/auth/guards";
import { can } from "@/modules/auth/policy";

import { readSubmissionDeletion, updateSubmissionDeletion } from "./deleted-submissions.repository";
import { deleteSubmissionSchema, restoreSubmissionSchema } from "./attempts.schema";
import type { z } from "zod";

type DeleteInput = z.infer<typeof deleteSubmissionSchema>;
type RestoreInput = z.infer<typeof restoreSubmissionSchema>;

async function changeDeletion(
  input: RestoreInput,
  actor: SessionUser,
  requestId: string,
  reason: string | null,
): Promise<void> {
  if (!actor.isActive || !can(actor.role, "attempts:manage-deleted")) {
    throw new AppError("FORBIDDEN", "Only administrators can delete or restore submissions.");
  }
  if (reason !== null) deleteSubmissionSchema.parse({ ...input, reason });
  const isDeletion = reason !== null;

  try {
    await db.transaction(async (tx) => {
      const before = await readSubmissionDeletion(tx, input.attemptId);
      if (!before) throw new AppError("NOT_FOUND", "The submission does not exist.");
      if (before.version !== input.version) {
        throw new AppError("STALE_VERSION", "This submission changed. Reload and try again.");
      }
      if (Boolean(before.deletedAt) === isDeletion) {
        throw new AppError(
          "INVALID_TRANSITION",
          isDeletion ? "This submission is already deleted." : "This submission is already active.",
        );
      }

      const after = await updateSubmissionDeletion(
        tx,
        input.attemptId,
        input.version,
        isDeletion ? { actorId: actor.id, reason } : null,
      );
      if (!after)
        throw new AppError("STALE_VERSION", "This submission changed. Reload and try again.");

      await writeAudit(tx, {
        requestId,
        actorUserId: actor.id,
        actorRole: actor.role,
        action: isDeletion ? "attempt.deleted" : "attempt.restored",
        entityType: "exam_attempt",
        entityId: input.attemptId,
        summary: isDeletion ? "Soft-deleted a submission" : "Restored a deleted submission",
        before,
        after,
      });
    });
  } catch (error) {
    const cause = error instanceof Error ? error.cause : undefined;
    if (
      !isDeletion &&
      hasDatabaseCode(cause) &&
      cause.code === "23505" &&
      (cause.constraint === "exam_attempts_active_identity_key" ||
        ("constraint_name" in cause &&
          cause.constraint_name === "exam_attempts_active_identity_key"))
    ) {
      throw new AppError(
        "CONFLICT",
        "This attempt number is already in use for the same exam type and subject. Resolve the conflict before restoring.",
      );
    }
    throw error;
  }
}

export async function deleteSubmission(
  input: DeleteInput,
  actor: SessionUser,
  requestId: string,
): Promise<void> {
  return changeDeletion(input, actor, requestId, input.reason.trim());
}

export async function restoreSubmission(
  input: RestoreInput,
  actor: SessionUser,
  requestId: string,
): Promise<void> {
  return changeDeletion(input, actor, requestId, null);
}
