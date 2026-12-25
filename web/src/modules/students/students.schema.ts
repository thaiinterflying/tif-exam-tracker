import { z } from "zod";

const studentNumber = z
  .string()
  .trim()
  .min(3, "Use at least 3 characters.")
  .max(32, "Use no more than 32 characters.")
  .regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/, "Use letters, numbers, dots, hyphens or underscores.");

const fullName = z
  .string()
  .trim()
  .min(2, "Enter the student's full name.")
  .max(120, "Use no more than 120 characters.");

const email = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address.")
  .max(254, "Use no more than 254 characters.");

const courseCode = z.string().trim().min(1, "Choose a course.").max(120, "Choose a valid course.");

const aspeqUsername = z.preprocess(
  (value) => {
    if (typeof value !== "string") return undefined;
    const trimmed = value.trim();
    return trimmed.length === 0 ? undefined : trimmed;
  },
  z.string().max(60, "Use no more than 60 characters.").optional(),
);

const examTypeCodes = z
  .array(z.string().trim().min(1).max(16))
  .min(1, "Assign at least one exam type.")
  .max(10, "Assign no more than 10 exam types.")
  .refine((values) => new Set(values).size === values.length, "Duplicate exam type.");

export const studentCreateSchema = z.object({
  studentNumber,
  fullName,
  email,
  courseCode,
  aspeqUsername,
  examTypeCodes,
});

export const studentUpdateSchema = z.object({
  fullName,
  email,
  courseCode,
  aspeqUsername,
  examTypeCodes,
});

export const studentListQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  course: z.string().trim().max(120).optional(),
  examType: z.string().trim().max(16).optional(),
  status: z.enum(["active", "archived", "all"]).default("active"),
  sort: z.enum(["full_name", "student_number", "course_code", "created_at"]).default("full_name"),
  dir: z.enum(["asc", "desc"]).default("asc"),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});

export type StudentCreateInput = z.infer<typeof studentCreateSchema>;
export type StudentUpdateInput = z.infer<typeof studentUpdateSchema>;
export type StudentListQuery = z.infer<typeof studentListQuerySchema>;

export const STUDENT_PAGE_SIZE = 25;
