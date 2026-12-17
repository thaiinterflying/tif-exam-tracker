import type { ActionResult } from "./action-result";

export type FormState = {
  status: "idle" | "error" | "success";
  message?: string;
  requestId?: string;
  fieldErrors?: Record<string, string[]>;
  data?: unknown;
};

export const idleFormState: FormState = { status: "idle" };

export function toFormState<T>(result: ActionResult<T>): FormState {
  if (result.ok) {
    return { status: "success", data: result.data };
  }

  return {
    status: "error",
    message: result.error.message,
    requestId: result.error.requestId,
    fieldErrors: result.error.fieldErrors,
  };
}

export function fieldError(state: FormState, field: string): string | undefined {
  return state.fieldErrors?.[field]?.[0];
}
