import { z } from "zod";

const noControlChars = (value: string) => !/[\x00-\x1f\x7f]/.test(value);

const courseCodeField = z
  .string()
  .trim()
  .min(1, "Enter a course code.")
  .max(120, "Use no more than 120 characters.")
  .refine(noControlChars, "Course code contains invalid characters.");

const courseNameField = z
  .string()
  .trim()
  .min(1, "Enter a course name.")
  .max(120, "Use no more than 120 characters.")
  .refine(noControlChars, "Course name contains invalid characters.");

const sortOrderField = z.coerce
  .number()
  .int("Enter a whole number.")
  .min(0, "Use 0 or greater.")
  .max(9999, "Use 9999 or less.")
  .default(0);

const activeFlagField = z
  .union([z.boolean(), z.enum(["true", "false"])])
  .transform((value) => (typeof value === "boolean" ? value : value === "true"))
  .default(true);

export const courseCreateSchema = z.object({
  code: courseCodeField,
  name: courseNameField,
  sortOrder: sortOrderField,
  isActive: activeFlagField,
});

export const courseUpdateSchema = z.object({
  originalCode: courseCodeField,
  code: courseCodeField,
  name: courseNameField,
  sortOrder: sortOrderField,
  isActive: activeFlagField,
});

export const courseDeleteSchema = z.object({
  code: courseCodeField,
});

export type CourseCreateInput = z.infer<typeof courseCreateSchema>;
export type CourseUpdateInput = z.infer<typeof courseUpdateSchema>;
export type CourseDeleteInput = z.infer<typeof courseDeleteSchema>;
