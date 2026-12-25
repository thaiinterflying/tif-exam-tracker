import { describe, expect, it } from "vitest";

import { courseCreateSchema, courseDeleteSchema, courseUpdateSchema } from "./courses.schema";

describe("courses schema validation", () => {
  it("accepts valid create input including codes up to 120 characters", () => {
    const result = courseCreateSchema.safeParse({
      code: "  CPL/IR integrated (CPL + IR Knowledge)  ",
      name: "  CPL/IR integrated (CPL + IR Knowledge)  ",
      sortOrder: "3",
      isActive: true,
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        code: "CPL/IR integrated (CPL + IR Knowledge)",
        name: "CPL/IR integrated (CPL + IR Knowledge)",
        sortOrder: 3,
        isActive: true,
      });
    }
  });

  it("rejects empty code, empty name, and control characters", () => {
    const empty = courseCreateSchema.safeParse({ code: "  ", name: "" });
    expect(empty.success).toBe(false);
    if (!empty.success) {
      expect(empty.error.flatten().fieldErrors.code).toEqual(["Enter a course code."]);
      expect(empty.error.flatten().fieldErrors.name).toEqual(["Enter a course name."]);
    }

    const control = courseCreateSchema.safeParse({
      code: "CPL\nBAD",
      name: "CPL\tBAD",
    });
    expect(control.success).toBe(false);
  });

  it("rejects codes or names longer than 120 characters", () => {
    const result = courseCreateSchema.safeParse({
      code: "C".repeat(121),
      name: "N".repeat(121),
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.code).toEqual(["Use no more than 120 characters."]);
      expect(result.error.flatten().fieldErrors.name).toEqual(["Use no more than 120 characters."]);
    }
  });

  it("validates sort order bounds and integers", () => {
    expect(courseCreateSchema.safeParse({ code: "A", name: "A", sortOrder: -1 }).success).toBe(
      false,
    );
    expect(courseCreateSchema.safeParse({ code: "A", name: "A", sortOrder: 1.5 }).success).toBe(
      false,
    );
    expect(courseCreateSchema.safeParse({ code: "A", name: "A", sortOrder: 10000 }).success).toBe(
      false,
    );
  });

  it("validates update and delete inputs", () => {
    const update = courseUpdateSchema.safeParse({
      originalCode: "CPL",
      code: "CPL-MOD",
      name: "CPL Modular",
      sortOrder: 2,
      isActive: "false",
    });
    expect(update.success).toBe(true);
    if (update.success) {
      expect(update.data.isActive).toBe(false);
    }

    expect(courseDeleteSchema.safeParse({ code: "  " }).success).toBe(false);
    expect(courseDeleteSchema.safeParse({ code: "ME Modular" }).success).toBe(true);
  });
});
