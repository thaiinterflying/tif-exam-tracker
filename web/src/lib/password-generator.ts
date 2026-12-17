const LOWERCASE = "abcdefghijkmnopqrstuvwxyz";
const UPPERCASE = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const DIGITS = "23456789";
const SYMBOLS = "!@#$%*-_+?";
const ALL = LOWERCASE + UPPERCASE + DIGITS + SYMBOLS;

const DEFAULT_LENGTH = 16;
const MIN_LENGTH = 12;
const MAX_LENGTH = 128;

/** Rejection sampling keeps every character equally likely. */
function randomIndex(max: number): number {
  const limit = Math.floor(256 / max) * max;
  const buffer = new Uint8Array(1);
  let value = 0;

  do {
    crypto.getRandomValues(buffer);
    value = buffer[0] ?? 0;
  } while (value >= limit);

  return value % max;
}

function pick(chars: string): string {
  return chars.charAt(randomIndex(chars.length));
}

/**
 * Generates a temporary password for an account issued by an administrator. The value
 * avoids ambiguous characters (0/O, 1/l/I) and always contains lower case, upper case, a
 * digit and a symbol.
 */
export function generatePassword(length = DEFAULT_LENGTH): string {
  const size = Math.min(MAX_LENGTH, Math.max(MIN_LENGTH, Math.trunc(length)));
  const characters = [pick(LOWERCASE), pick(UPPERCASE), pick(DIGITS), pick(SYMBOLS)];

  while (characters.length < size) {
    characters.push(pick(ALL));
  }

  for (let index = characters.length - 1; index > 0; index -= 1) {
    const swapWith = randomIndex(index + 1);
    const current = characters[index] ?? "";
    characters[index] = characters[swapWith] ?? "";
    characters[swapWith] = current;
  }

  return characters.join("");
}
