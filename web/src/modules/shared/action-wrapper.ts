import { ZodError } from "zod";

import type { ActionError, ActionResult, ErrorCode } from "@/lib/action-result";
import { actionFail, actionOk } from "@/lib/action-result";
import { AppError, hasDatabaseCode, isAppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { createRequestId } from "@/lib/request-id";

const GENERIC_MESSAGE = "Something went wrong. Try again.";

const databaseCodeMap: Record<string, { code: ErrorCode; message: string }> = {
  "23505": { code: "CONFLICT", message: "This record already exists." },
  "23503": { code: "VALIDATION_ERROR", message: "A related record is missing." },
  "23514": { code: "VALIDATION_ERROR", message: "A value is outside the allowed range." },
  "40001": { code: "STALE_VERSION", message: "This record changed. Reload and try again." },
};

function zodFieldErrors(error: ZodError): Record<string, string[]> {
  const result: Record<string, string[]> = {};

  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    result[key] = [...(result[key] ?? []), issue.message];
  }

  return result;
}

export function isNextControlFlow(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("digest" in error)) return false;
  const digest = (error as { digest?: unknown }).digest;
  return (
    typeof digest === "string" &&
    (digest.startsWith("NEXT_REDIRECT") || digest === "NEXT_NOT_FOUND")
  );
}

export function toActionError(error: unknown, requestId: string): ActionError {
  if (isAppError(error)) {
    return {
      code: error.code,
      message: error.message,
      fieldErrors: error.fieldErrors,
      requestId,
    };
  }

  if (error instanceof ZodError) {
    return {
      code: "VALIDATION_ERROR",
      message: "Check the highlighted fields.",
      fieldErrors: zodFieldErrors(error),
      requestId,
    };
  }

  if (hasDatabaseCode(error)) {
    const mapped = databaseCodeMap[error.code];

    if (mapped) {
      return { code: mapped.code, message: mapped.message, requestId };
    }
  }

  logger.error("action.failed", {
    requestId,
    errorCode: "INTERNAL",
    errorName: error instanceof Error ? error.name : "UnknownError",
  });

  return { code: "INTERNAL", message: GENERIC_MESSAGE, requestId };
}

export type ActionContext = {
  requestId: string;
  actorId?: string;
};

/**
 * Wraps a server action body with a request ID, optional authorization and safe error
 * mapping. Authentication is supplied by the caller so this module does not depend on
 * the auth stack.
 */
export async function runAction<T>(options: {
  name: string;
  authorize?: () => Promise<{ actorId?: string } | void>;
  execute: (context: ActionContext) => Promise<T>;
}): Promise<ActionResult<T>> {
  const requestId = createRequestId();
  const startedAt = Date.now();
  let actorId: string | undefined;

  try {
    const authorized = await options.authorize?.();
    if (authorized && "actorId" in authorized) {
      actorId = authorized.actorId;
    }

    const data = await options.execute({ requestId, actorId });

    logger.info(options.name, {
      requestId,
      actorId,
      action: options.name,
      durationMs: Date.now() - startedAt,
      errorCode: null,
    });

    return actionOk(data);
  } catch (error) {
    if (isNextControlFlow(error)) {
      throw error;
    }

    const mapped = toActionError(error, requestId);

    logger.warn(options.name, {
      requestId,
      actorId,
      action: options.name,
      durationMs: Date.now() - startedAt,
      errorCode: mapped.code,
    });

    return actionFail(mapped);
  }
}

export function failWith(
  code: ErrorCode,
  message: string,
  options?: { fieldErrors?: Record<string, string[]> },
): never {
  throw new AppError(code, message, options);
}
