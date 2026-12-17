import { describe, expect, it } from "vitest";

import { generatePassword } from "./password-generator";

describe("generatePassword", () => {
  it("returns a 16-character password with every character class", () => {
    const password = generatePassword();

    expect(password).toHaveLength(16);
    expect(password).toMatch(/[a-z]/);
    expect(password).toMatch(/[A-Z]/);
    expect(password).toMatch(/[0-9]/);
    expect(password).toMatch(/[!@#$%*\-_+?]/);
  });

  it("avoids characters that are easy to confuse", () => {
    for (let index = 0; index < 50; index += 1) {
      expect(generatePassword()).not.toMatch(/[0O1lI]/);
    }
  });

  it("does not repeat values", () => {
    const values = new Set(Array.from({ length: 50 }, () => generatePassword()));
    expect(values.size).toBe(50);
  });

  it("keeps the length inside the policy bounds", () => {
    expect(generatePassword(4)).toHaveLength(12);
    expect(generatePassword(500)).toHaveLength(128);
  });
});
