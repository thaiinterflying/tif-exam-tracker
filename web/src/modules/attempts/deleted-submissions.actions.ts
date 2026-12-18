"use server";

import { toFormState, type FormState } from "@/lib/form-state";
import { requireActionRole } from "@/modules/auth/guards";
import { runAction } from "@/modules/shared/action-wrapper";
import { deleteSubmissionSchema, restoreSubmissionSchema } from "./attempts.schema";
import { deleteSubmission, restoreSubmission } from "./deleted-submissions.service";

export async function deleteSubmissionAction(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  return toFormState(
    await runAction({
      name: "attempt.delete",
      execute: async ({ requestId }) => {
        const admin = await requireActionRole("admin");
        const input = deleteSubmissionSchema.parse({
          attemptId: formData.get("attemptId"),
          version: formData.get("version"),
          reason: formData.get("reason"),
        });
        await deleteSubmission(input, admin, requestId);
        return { attemptId: input.attemptId };
      },
    }),
  );
}

export async function restoreSubmissionAction(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  return toFormState(
    await runAction({
      name: "attempt.restore",
      execute: async ({ requestId }) => {
        const admin = await requireActionRole("admin");
        const input = restoreSubmissionSchema.parse({
          attemptId: formData.get("attemptId"),
          version: formData.get("version"),
        });
        await restoreSubmission(input, admin, requestId);
        return { attemptId: input.attemptId };
      },
    }),
  );
}
