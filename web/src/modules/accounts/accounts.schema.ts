import { z } from "zod";

const name = z.string().trim().min(2, "Enter the account holder's name.").max(120);
const email = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address.")
  .max(254);
const password = z.string().min(12, "Use at least 12 characters.").max(128);
const role = z.enum(["admin", "staff"]);

export const accountCreateSchema = z
  .object({ name, email, role, password })
  .superRefine((value, context) => {
    // OQ-05 default: staff and administrator accounts use the institutional domain.
    if (
      (value.role === "admin" || value.role === "staff") &&
      !value.email.endsWith("@tif.ac.th")
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["email"],
        message: "Use a @tif.ac.th email address for staff and administrator accounts.",
      });
    }
  });
export const accountResetPasswordSchema = z.object({
  userId: z.string().uuid(),
  password,
});
export const accountRoleSchema = z.object({
  userId: z.string().uuid(),
  role,
});
export const accountActiveSchema = z.object({
  userId: z.string().uuid(),
  active: z.enum(["true", "false"]),
});
export const ownPasswordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password."),
  newPassword: password,
  confirmPassword: z.string().min(1, "Confirm the new password."),
});
export const accountListQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  role: z.enum(["all", "admin", "staff", "student"]).default("all"),
  status: z.enum(["all", "active", "disabled"]).default("all"),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});

export type AccountCreateInput = z.infer<typeof accountCreateSchema>;
export type AccountListQuery = z.infer<typeof accountListQuerySchema>;
export const ACCOUNT_PAGE_SIZE = 25;
