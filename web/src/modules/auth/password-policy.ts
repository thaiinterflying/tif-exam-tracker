export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 128;

/**
 * BR-034: length only, plus a ban on reusing the email or name. No composition rules are
 * imposed; the message list is returned so the form can show every failure at once.
 */
export function validatePasswordPolicy(
  password: string,
  email: string,
  name: string,
): string[] {
  const errors: string[] = [];

  if (password.length < PASSWORD_MIN_LENGTH) {
    errors.push(`Use at least ${PASSWORD_MIN_LENGTH} characters.`);
  }

  if (password.length > PASSWORD_MAX_LENGTH) {
    errors.push(`Use no more than ${PASSWORD_MAX_LENGTH} characters.`);
  }

  const normalised = password.trim().toLowerCase();
  if (normalised.length > 0 && normalised === email.trim().toLowerCase()) {
    errors.push("The password must not be your email address.");
  }

  if (normalised.length > 0 && normalised === name.trim().toLowerCase()) {
    errors.push("The password must not be your name.");
  }

  return errors;
}
