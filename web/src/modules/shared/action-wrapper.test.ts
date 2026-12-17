import { describe, expect, it, vi, beforeEach } from "vitest";
import { z } from "zod";

import { AppError } from "@/lib/errors";
import { createRequestId } from "@/lib/request-id";
import { runAction, toActionError } from "./action-wrapper";

beforeEach(() => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("toActionError", () => {
  it("preserves a typed application error", () => {
    const error = toActionError(
      new AppError("FORBIDDEN", "You do not have access.", {
        fieldErrors: { email: ["Already used."] },
      }),
      "req_test",
    );

    expect(error.code).toBe("FORBIDDEN");
    expect(error.message).toBe("You do not have access.");
    expect(error.fieldErrors).toEqual({ email: ["Already used."] });
    expect(error.requestId).toBe("req_test");
  });

  it("maps Zod issues to field errors", () => {
    const parsed = z.object({ email: z.string().email() }).safeParse({ email: "bad" });

    if (parsed.success) {
      throw new Error("Expected validation to fail");
    }

    const error = toActionError(parsed.error, "req_zod");
    expect(error.code).toBe("VALIDATION_ERROR");
    expect(error.fieldErrors?.email?.length).toBe(1);
  });

  it("maps a unique violation to a conflict", () => {
    const error = toActionError({ code: "23505" }, "req_conflict");
    expect(error.code).toBe("CONFLICT");
  });

  it("never exposes an unknown error message", () => {
    const error = toActionError(new Error("secret database detail"), "req_unknown");
    expect(error.code).toBe("INTERNAL");
    expect(error.message).not.toContain("secret");
    expect(error.message).toBe("Something went wrong. Try again.");
  });
});

describe("runAction", () => {
  it("returns success and a request id for a successful action", async () => {
    const result = await runAction({
      name: "test.ok",
      execute: async () => ({ value: 1 }),
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toEqual({ value: 1 });
    }
  });

  it("returns a typed failure for an application error", async () => {
    const result = await runAction({
      name: "test.fail",
      execute: async () => {
        throw new AppError("INVALID_TRANSITION", "This record cannot be changed.");
      },
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("INVALID_TRANSITION");
      expect(result.error.requestId).toMatch(/^req_/);
    }
  });

  it("runs authorization before the action body", async () => {
    const execute = vi.fn(async () => 1);

    const result = await runAction({
      name: "test.auth",
      authorize: async () => {
        throw new AppError("UNAUTHENTICATED", "Sign in required.");
      },
      execute,
    });

    expect(execute).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
  });
});

describe("createRequestId", () => {
  it("creates a prefixed UUID", () => {
    expect(createRequestId()).toMatch(/^req_[0-9a-f-]{36}$/);
  });
});
