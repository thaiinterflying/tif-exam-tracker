"use server";

import { after } from "next/server";
import type { ActionResult } from "@/lib/action-result";
import { AppError } from "@/lib/errors";
import { toFormState, type FormState } from "@/lib/form-state";
import { runAction } from "@/modules/shared/action-wrapper";
import { requireActionRole } from "@/modules/auth/guards";
import { deleteObjectQuietly } from "@/modules/slips/storage";

import {
  approveAttemptSchema,
  attemptCreateSchema,
  reopenAttemptSchema,
  resubmitAttemptSchema,
  staffResubmitAttemptSchema,
  returnAttemptSchema,
  studentAttemptCreateSchema,
} from "./attempts.schema";
import {
  approveAttempt,
  createAttempt,
  createOwnAttempt,
  getStudentAttemptContext,
  reopenAttempt,
  resubmitAttempt,
  returnAttempt,
  type StudentAttemptContext,
} from "./attempts.service";

export async function getStudentAttemptContextAction(
  studentNumber: string,
): Promise<ActionResult<StudentAttemptContext>> {
  return runAction({
    name: "attempt.context",
    authorize: async () => {
      const user = await requireActionRole("admin", "staff");
      return { actorId: user.id };
    },
    execute: async () => {
      const context = await getStudentAttemptContext(studentNumber.trim());
      if (!context) {
        throw new AppError("NOT_FOUND", "The student record does not exist.");
      }
      return context;
    },
  });
}

function attemptFormData(formData: FormData) {
  return {
    studentNumber: String(formData.get("studentNumber") ?? ""),
    categoryCode: String(formData.get("categoryCode") ?? ""),
    subjectId: String(formData.get("subjectId") ?? ""),
    examDate: String(formData.get("examDate") ?? ""),
    attemptNo: String(formData.get("attemptNo") ?? ""),
    result: String(formData.get("result") ?? ""),
    score: String(formData.get("score") ?? ""),
    studentNote: String(formData.get("studentNote") ?? ""),
    uploadPath: String(formData.get("uploadPath") ?? ""),
    uploadFilename: String(formData.get("uploadFilename") ?? ""),
    uploadMimeType: String(formData.get("uploadMimeType") ?? ""),
    uploadSize: String(formData.get("uploadSize") ?? ""),
  };
}

export async function createAttemptAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const result = await runAction({
    name: "attempt.create",
    authorize: async () => {
      const user = await requireActionRole("admin", "staff");
      return { actorId: user.id };
    },
    execute: async ({ requestId }) => {
      const user = await requireActionRole("admin", "staff");
      const parsed = attemptCreateSchema.safeParse(attemptFormData(formData));
      if (!parsed.success) throw parsed.error;
      return createAttempt(parsed.data, user, requestId);
    },
  });

  if (result.ok) {
    // The client reloads the detail page; all pages are dynamic.
  }

  return toFormState(result);
}

function ownAttemptFormData(formData: FormData) {
  return {
    categoryCode: String(formData.get("categoryCode") ?? ""),
    subjectId: String(formData.get("subjectId") ?? ""),
    examDate: String(formData.get("examDate") ?? ""),
    attemptNo: String(formData.get("attemptNo") ?? ""),
    result: String(formData.get("result") ?? ""),
    score: String(formData.get("score") ?? ""),
    studentNote: String(formData.get("studentNote") ?? ""),
    uploadPath: String(formData.get("uploadPath") ?? ""),
    uploadFilename: String(formData.get("uploadFilename") ?? ""),
    uploadMimeType: String(formData.get("uploadMimeType") ?? ""),
    uploadSize: String(formData.get("uploadSize") ?? ""),
  };
}

/** ACT-040, DC-012. The form never carries a student number. */
export async function createOwnAttemptAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const result = await runAction({
    name: "attempt.create_own",
    authorize: async () => {
      const user = await requireActionRole("student");
      return { actorId: user.id };
    },
    execute: async ({ requestId }) => {
      const user = await requireActionRole("student");
      const parsed = studentAttemptCreateSchema.safeParse(ownAttemptFormData(formData));
      if (!parsed.success) throw parsed.error;
      return createOwnAttempt(parsed.data, user, requestId);
    },
  });

  return toFormState(result);
}

export async function approveAttemptAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const result = await runAction({
    name: "attempt.approve",
    authorize: async () => {
      const user = await requireActionRole("admin", "staff");
      return { actorId: user.id };
    },
    execute: async ({ requestId }) => {
      const user = await requireActionRole("admin", "staff");
      const parsed = approveAttemptSchema.safeParse({
        attemptId: String(formData.get("attemptId") ?? ""),
        version: String(formData.get("version") ?? ""),
        checkIdentity: formData.get("checkIdentity"),
        checkSubjectDate: formData.get("checkSubjectDate"),
        checkResult: formData.get("checkResult"),
      });
      if (!parsed.success) throw parsed.error;
      await approveAttempt(parsed.data, user, requestId);
      return { attemptId: parsed.data.attemptId };
    },
  });

  if (result.ok) {
    // The client reloads the verification detail after a decision.
  }

  return toFormState(result);
}

export async function returnAttemptAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const result = await runAction({
    name: "attempt.return",
    authorize: async () => {
      const user = await requireActionRole("admin", "staff");
      return { actorId: user.id };
    },
    execute: async ({ requestId }) => {
      const user = await requireActionRole("admin", "staff");
      const parsed = returnAttemptSchema.safeParse({
        attemptId: String(formData.get("attemptId") ?? ""),
        version: String(formData.get("version") ?? ""),
        reason: String(formData.get("reason") ?? ""),
      });
      if (!parsed.success) throw parsed.error;
      await returnAttempt(parsed.data, user, requestId);
      return { attemptId: parsed.data.attemptId };
    },
  });

  if (result.ok) {
    // The client reloads the verification detail after a decision.
  }

  return toFormState(result);
}

export async function reopenAttemptAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const result = await runAction({
    name: "attempt.reopen",
    authorize: async () => {
      const user = await requireActionRole("admin");
      return { actorId: user.id };
    },
    execute: async ({ requestId }) => {
      const user = await requireActionRole("admin");
      const parsed = reopenAttemptSchema.safeParse({
        attemptId: String(formData.get("attemptId") ?? ""),
        version: String(formData.get("version") ?? ""),
        reason: String(formData.get("reason") ?? ""),
      });
      if (!parsed.success) throw parsed.error;
      await reopenAttempt(parsed.data, user, requestId);
      return { attemptId: parsed.data.attemptId };
    },
  });

  if (result.ok) {
    // The client reloads the verification detail after a decision.
  }

  return toFormState(result);
}

export async function resubmitAttemptAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const result = await runAction({
    name: "attempt.resubmit",
    authorize: async () => {
      const user = await requireActionRole("admin", "staff", "student");
      return { actorId: user.id };
    },
    execute: async ({ requestId }) => {
      const user = await requireActionRole("admin", "staff", "student");
      const schema = user.role === "student" ? resubmitAttemptSchema : staffResubmitAttemptSchema;
      const parsed = schema.safeParse({
        attemptId: String(formData.get("attemptId") ?? ""),
        version: String(formData.get("version") ?? ""),
        examDate: String(formData.get("examDate") ?? ""),
        result: String(formData.get("result") ?? ""),
        score: String(formData.get("score") ?? ""),
        categoryCode: formData.get("categoryCode"),
        subjectId: formData.get("subjectId"),
        attemptNo: formData.get("attemptNo"),
        correctionNote: formData.get("correctionNote") ?? undefined,
        replacementSlip: formData.has("uploadPath")
          ? {
              uploadPath: formData.get("uploadPath"),
              uploadFilename: formData.get("uploadFilename"),
              uploadMimeType: formData.get("uploadMimeType"),
              uploadSize: formData.get("uploadSize"),
            }
          : undefined,
      });
      if (!parsed.success) throw parsed.error;
      await resubmitAttempt(parsed.data, user, requestId);
      const uploadPath = parsed.data.replacementSlip?.uploadPath;
      if (uploadPath) after(() => deleteObjectQuietly(uploadPath));
      return { attemptId: parsed.data.attemptId };
    },
  });

  return toFormState(result);
}
