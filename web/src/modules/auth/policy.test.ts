import { describe, expect, it } from "vitest";

import { validatePasswordPolicy } from "./password-policy";
import { can, defaultLandingFor } from "./policy";

describe("permission matrix (section 6.5)", () => {
  it("allows administrators to manage accounts and read the audit log", () => {
    expect(can("admin", "accounts:manage")).toBe(true);
    expect(can("admin", "audit:read")).toBe(true);
    expect(can("admin", "students:create")).toBe(true);
  });

  it("denies staff account management and the global audit log", () => {
    expect(can("staff", "accounts:manage")).toBe(false);
    expect(can("staff", "audit:read")).toBe(false);
    expect(can("staff", "students:create")).toBe(false);
  });

  it("allows staff to verify attempts and export reports", () => {
    expect(can("staff", "attempts:verify")).toBe(true);
    expect(can("staff", "reports:export")).toBe(true);
    expect(can("staff", "attempts:reopen")).toBe(false);
  });

  it("limits students to own-record permissions in Phase 2", () => {
    expect(can("student", "attempts:read")).toBe(true);
    expect(can("student", "attempts:create-own")).toBe(true);
    expect(can("student", "slips:upload-own")).toBe(true);
    expect(can("student", "attempts:verify")).toBe(false);
    expect(can("student", "catalogue:read")).toBe(true);
    expect(can("student", "students:read")).toBe(false);
    expect(can("student", "reports:export")).toBe(false);
  });

  it("routes each role to its landing page", () => {
    expect(defaultLandingFor("admin")).toBe("/dashboard");
    expect(defaultLandingFor("staff")).toBe("/dashboard");
    expect(defaultLandingFor("student")).toBe("/my/progress");
  });
});

describe("password policy (BR-034)", () => {
  const email = "keerthan.kar@tif.ac.th";
  const name = "Keerthan Kar";

  it("accepts 12 characters with no composition requirement", () => {
    expect(validatePasswordPolicy("abcdefghijkl", email, name)).toEqual([]);
  });

  it("rejects short and long passwords", () => {
    expect(validatePasswordPolicy("short", email, name)).toContain(
      "Use at least 12 characters.",
    );
    expect(validatePasswordPolicy("a".repeat(129), email, name)).toContain(
      "Use no more than 128 characters.",
    );
  });

  it("rejects the email or name as the password", () => {
    expect(validatePasswordPolicy(email, email, name)).toContain(
      "The password must not be your email address.",
    );
    expect(validatePasswordPolicy(name, email, name)).toContain(
      "The password must not be your name.",
    );
  });
});
