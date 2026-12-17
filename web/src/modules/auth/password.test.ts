import { describe, expect, it } from "vitest";

import { hashPassword, verifyDummyPassword, verifyPassword } from "./password";

describe("Argon2id password hashing (BR-034)", () => {
  it("produces an Argon2id encoded hash and verifies it", async () => {
    const encoded = await hashPassword("correct horse battery staple");
    expect(encoded.startsWith("$argon2id$")).toBe(true);
    expect(encoded).toContain("m=19456,t=2,p=1");
    await expect(verifyPassword(encoded, "correct horse battery staple")).resolves.toBe(true);
  });

  it("rejects a wrong password", async () => {
    const encoded = await hashPassword("correct horse battery staple");
    await expect(verifyPassword(encoded, "wrong password value")).resolves.toBe(false);
  });

  it("returns false for a malformed stored hash instead of throwing", async () => {
    await expect(verifyPassword("not-a-hash", "anything")).resolves.toBe(false);
  });

  it("performs the dummy verification without throwing", async () => {
    await expect(verifyDummyPassword()).resolves.toBeUndefined();
  });
});
