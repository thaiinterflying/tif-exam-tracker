import { describe, expect, it } from "vitest";

import {
  studentCreateSchema,
  studentListQuerySchema,
  studentUpdateSchema,
} from "./students.schema";

const seededCourses = [
  "PPL",
  "CPL/IR integrated with ATPL knowledge",
  "CPL/IR integrated (CPL + IR Knowledge)",
  "CPL Modular",
  "IR Modular",
  "ME Modular",
];

describe("student course code validation", () => {
  it.each(seededCourses)("accepts seeded course %s on create, update, and list filter", (courseCode) => {
    const createResult = studentCreateSchema.safeParse({
      studentNumber: "S-2026-001",
      fullName: "Anan Example",
      email: "anan@example.com",
      courseCode,
      examTypeCodes: ["CPL(A)"],
    });
    expect(createResult.success).toBe(true);

    const updateResult = studentUpdateSchema.safeParse({
      fullName: "Anan Example",
      email: "anan@example.com",
      courseCode,
      examTypeCodes: ["CPL(A)"],
    });
    expect(updateResult.success).toBe(true);

    const listResult = studentListQuerySchema.safeParse({
      course: courseCode,
    });
    expect(listResult.success).toBe(true);
  });

  it("rejects an empty course code on create", () => {
    const result = studentCreateSchema.safeParse({
      studentNumber: "S-2026-001",
      fullName: "Anan Example",
      email: "anan@example.com",
      courseCode: "   ",
      examTypeCodes: ["CPL(A)"],
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.courseCode).toEqual(["Choose a course."]);
    }
  });

  it("rejects a course code longer than 120 characters", () => {
    const result = studentCreateSchema.safeParse({
      studentNumber: "S-2026-001",
      fullName: "Anan Example",
      email: "anan@example.com",
      courseCode: "A".repeat(121),
      examTypeCodes: ["CPL(A)"],
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.courseCode).toEqual(["Choose a valid course."]);
    }
  });
});
