import { z } from "zod";

import { isValidDateOnly, isValidMonthKey, todayInBangkok } from "@/lib/dates";
import { ALLOWED_SLIP_MIME_TYPES, MAX_SLIP_BYTES } from "@/modules/slips/constants";

const score = z.preprocess(
  (value) => {
    if (value === "" || value === null || value === undefined) return undefined;
    return value;
  },
  z.coerce
    .number()
    .min(0, "Enter a score from 0 to 100.")
    .max(100, "Enter a score from 0 to 100.")
    .refine((number) => Math.round(number * 100) === number * 100, "Use at most two decimals.")
    .optional(),
);

const examDate = z
  .string()
  .trim()
  .refine(isValidDateOnly, "Enter a real calendar date.")
  .refine((value) => value <= todayInBangkok(), "The exam date cannot be in the future.")
  .refine((value) => value >= "2000-01-01", "The exam date is outside the supported range.");

export const attemptCreateSchema = z.object({
  studentNumber: z.string().trim().min(1, "Choose a student.").max(32),
  categoryCode: z.string().trim().min(1, "Choose an exam type.").max(16),
  subjectId: z.string().uuid("Choose a subject."),
  examDate,
  attemptNo: z.coerce
    .number()
    .int("Use a whole attempt number.")
    .min(1, "Use an attempt number from 1 to 99.")
    .max(99, "Use an attempt number from 1 to 99."),
  result: z.enum(["pass", "fail"]),
  score,
  studentNote: z.preprocess((value) => {
    if (typeof value !== "string") return undefined;
    const trimmed = value.trim();
    return trimmed.length === 0 ? undefined : trimmed;
  }, z.string().max(1000, "Use no more than 1000 characters.").optional()),
  uploadPath: z.string().trim().min(1, "Upload the result slip.").max(200),
  uploadFilename: z.string().trim().min(1).max(255),
  uploadMimeType: z.enum(ALLOWED_SLIP_MIME_TYPES),
  uploadSize: z.coerce.number().int().min(1).max(MAX_SLIP_BYTES, "The file is larger than 10 MiB."),
});

export type AttemptCreateInput = z.infer<typeof attemptCreateSchema>;

/** A student submission never carries a student number; ownership comes from the session. */
export const studentAttemptCreateSchema = attemptCreateSchema.omit({ studentNumber: true });

export type StudentAttemptCreateInput = z.infer<typeof studentAttemptCreateSchema>;

export const attemptDecisionSchema = z.object({
  attemptId: z.string().uuid(),
  version: z.coerce.number().int().min(1),
});

export const correctionAttemptIdSchema = attemptDecisionSchema.shape.attemptId;

export const deleteSubmissionSchema = attemptDecisionSchema.extend({
  reason: z
    .string()
    .trim()
    .min(1, "Enter a reason for deletion.")
    .max(1000, "Use no more than 1000 characters.")
    .refine(
      (reason) => !/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u.test(reason),
      "Remove unsupported characters.",
    ),
});

export const restoreSubmissionSchema = attemptDecisionSchema;
export const deletedSubmissionsPageSchema = z.coerce.number().int().min(1).max(10000);

export const approveAttemptSchema = attemptDecisionSchema.extend({
  checkIdentity: z.literal("on", {
    errorMap: () => ({ message: "Confirm the student identity check." }),
  }),
  checkSubjectDate: z.literal("on", {
    errorMap: () => ({ message: "Confirm the subject and date check." }),
  }),
  checkResult: z.literal("on", {
    errorMap: () => ({ message: "Confirm the result check." }),
  }),
});

export const returnAttemptSchema = attemptDecisionSchema.extend({
  reason: z
    .string()
    .trim()
    .min(5, "Give a reason of at least 5 characters.")
    .max(500, "Use no more than 500 characters."),
});

export const reopenAttemptSchema = attemptDecisionSchema.extend({
  reason: z
    .string()
    .trim()
    .min(10, "Give a reason of at least 10 characters.")
    .max(500, "Use no more than 500 characters."),
});

export const resubmitAttemptSchema = attemptDecisionSchema
  .merge(
    attemptCreateSchema.pick({
      categoryCode: true,
      subjectId: true,
      attemptNo: true,
      examDate: true,
      result: true,
      score: true,
    }),
  )
  .extend({
    replacementSlip: attemptCreateSchema
      .pick({
        uploadPath: true,
        uploadFilename: true,
        uploadMimeType: true,
        uploadSize: true,
      })
      .optional(),
    correctionNote: z.string().trim().max(1000, "Use no more than 1000 characters.").default(""),
  });

export const staffResubmitAttemptSchema = resubmitAttemptSchema.extend({
  correctionNote: z.string().trim().min(5, "Describe the correction.").max(1000),
});

export const attemptListQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  month: z.string().trim().refine(isValidMonthKey, "Use the YYYY-MM format.").optional(),
  category: z.string().trim().max(16).optional(),
  status: z.enum(["all", "awaiting_verification", "verified", "returned"]).default("all"),
  result: z.enum(["all", "pass", "fail"]).default("all"),
  sort: z.enum(["exam_date", "student", "subject", "attempt", "status"]).default("exam_date"),
  dir: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});

export type AttemptListQuery = z.infer<typeof attemptListQuerySchema>;
export const RECORDS_PAGE_SIZE = 50;

export const queueTabSchema = z.enum(["awaiting", "returned", "verified"]).default("awaiting");
export type QueueTab = z.infer<typeof queueTabSchema>;
