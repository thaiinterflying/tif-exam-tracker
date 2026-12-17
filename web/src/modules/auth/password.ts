import { hash, verify } from "@node-rs/argon2";

// `Algorithm` is an ambient const enum, which `isolatedModules` forbids using.
// The package defines Argon2id as 2; see @node-rs/argon2's `Algorithm` enum.
const ARGON2ID = 2;

const hashOptions = {
  algorithm: ARGON2ID,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
};

export async function hashPassword(password: string): Promise<string> {
  return hash(password, hashOptions);
}

export async function verifyPassword(hashed: string, password: string): Promise<boolean> {
  try {
    return await verify(hashed, password);
  } catch {
    return false;
  }
}

let dummyHash: Promise<string> | null = null;

/** Equalises timing for an unknown email without revealing account existence. */
export async function verifyDummyPassword(): Promise<void> {
  dummyHash ??= hashPassword("tif-dummy-password-not-used");
  await verifyPassword(await dummyHash, "tif-dummy-password-not-used");
}
