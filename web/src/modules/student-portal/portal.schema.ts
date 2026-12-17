import { z } from "zod";

const password = z.string().min(12, "Use at least 12 characters.").max(128);
const email = z.string().trim().toLowerCase().email("Enter a valid email address.").max(254);

export const studentPortalToggleSchema = z.object({
  enabled: z.enum(["true", "false"]),
});

export const studentSubmissionToggleSchema = z.object({
  enabled: z.enum(["true", "false"]),
});

export const studentAccountCreateSchema = z
  .object({
    studentNumber: z.string().trim().min(1, "Select a student.").max(40),
    email,
    password,
    confirmPassword: z.string().min(1, "Confirm the temporary password."),
  })
  .superRefine((value, context) => {
    if (value.password !== value.confirmPassword) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["confirmPassword"],
        message: "Passwords do not match.",
      });
    }

    if (value.password.toLowerCase() === value.email) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["password"],
        message: "The password must not equal the email address.",
      });
    }
  });

export const studentAccountPasswordSchema = z
  .object({
    userId: z.string().uuid(),
    studentNumber: z.string().trim().min(1).max(40),
    password,
    confirmPassword: z.string().min(1, "Confirm the temporary password."),
  })
  .superRefine((value, context) => {
    if (value.password !== value.confirmPassword) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["confirmPassword"],
        message: "Passwords do not match.",
      });
    }
  });

export const studentAccountActiveSchema = z.object({
  userId: z.string().uuid(),
  studentNumber: z.string().trim().min(1).max(40),
  active: z.enum(["true", "false"]),
});

export type StudentAccountCreateInput = z.infer<typeof studentAccountCreateSchema>;
export type StudentAccountPasswordInput = z.infer<typeof studentAccountPasswordSchema>;
