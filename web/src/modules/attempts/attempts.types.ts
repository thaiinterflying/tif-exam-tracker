import type { z } from "zod";

import type {
  approveAttemptSchema,
  attemptCreateSchema,
  reopenAttemptSchema,
  resubmitAttemptSchema,
  returnAttemptSchema,
  studentAttemptCreateSchema,
} from "./attempts.schema";

export type AttemptCreateInput = z.infer<typeof attemptCreateSchema>;
export type StudentAttemptCreateInput = z.infer<typeof studentAttemptCreateSchema>;
export type ApproveAttemptInput = z.infer<typeof approveAttemptSchema>;
export type ReturnAttemptInput = z.infer<typeof returnAttemptSchema>;
export type ReopenAttemptInput = z.infer<typeof reopenAttemptSchema>;
export type ResubmitAttemptInput = z.infer<typeof resubmitAttemptSchema>;
