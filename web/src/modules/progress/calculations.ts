import { daysRemaining } from "@/lib/dates";

export const APPROACHING_THRESHOLD_DAYS = 90;
export const MER_CATEGORY_CODE = "MER";

export type WindowStatus =
  | "not_started"
  | "mer_pending"
  | "completed_within_window"
  | "overdue"
  | "deadline_approaching"
  | "in_progress";

export type CategoryProgressInput = {
  categoryCode: string;
  totalSubjects: number;
  verifiedPasses: number;
  verifiedPassesInWindow: number;
  firstExamDate: string | null;
  deadline: string | null;
  today: string;
};

export type CategoryProgress = CategoryProgressInput & {
  percent: number;
  daysRemaining: number | null;
  windowStatus: WindowStatus;
  isComplete: boolean;
};

/** BR-003: whole-number percentage with the `0 / 0` guard. */
export function progressPercent(verifiedPasses: number, totalSubjects: number): number {
  if (totalSubjects <= 0) return 0;
  return Math.round((verifiedPasses / totalSubjects) * 100);
}

/**
 * BR-006 precedence: not started, MER rule pending, completed within window, overdue,
 * deadline approaching (0-90 days inclusive), in progress.
 */
export function classifyWindow(input: {
  categoryCode: string;
  firstExamDate: string | null;
  deadline: string | null;
  today: string;
  totalSubjects: number;
  verifiedPassesInWindow: number;
}): WindowStatus {
  if (!input.firstExamDate || !input.deadline) return "not_started";
  if (input.categoryCode === MER_CATEGORY_CODE) return "mer_pending";

  if (input.totalSubjects > 0 && input.verifiedPassesInWindow >= input.totalSubjects) {
    return "completed_within_window";
  }

  const remaining = daysRemaining(input.deadline, input.today);

  if (remaining < 0) return "overdue";
  if (remaining <= APPROACHING_THRESHOLD_DAYS) return "deadline_approaching";
  return "in_progress";
}

export function computeCategoryProgress(input: CategoryProgressInput): CategoryProgress {
  const remaining = input.deadline ? daysRemaining(input.deadline, input.today) : null;
  const windowStatus = classifyWindow({
    categoryCode: input.categoryCode,
    firstExamDate: input.firstExamDate,
    deadline: input.deadline,
    today: input.today,
    totalSubjects: input.totalSubjects,
    verifiedPassesInWindow: input.verifiedPassesInWindow,
  });

  return {
    ...input,
    percent: progressPercent(input.verifiedPasses, input.totalSubjects),
    daysRemaining: remaining,
    windowStatus,
    isComplete:
      input.categoryCode !== MER_CATEGORY_CODE &&
      input.totalSubjects > 0 &&
      input.verifiedPassesInWindow >= input.totalSubjects,
  };
}

export const WINDOW_STATUS_LABELS: Record<WindowStatus, string> = {
  not_started: "Not started",
  mer_pending: "Deadline rule pending",
  completed_within_window: "Completed within window",
  overdue: "Overdue",
  deadline_approaching: "Deadline approaching",
  in_progress: "In progress",
};

/** Deadline text for a window: `312 days` or `12 days overdue`. */
export function describeRemaining(days: number | null): string {
  if (days === null) return "Not applicable";
  if (days < 0) {
    const overdue = Math.abs(days);
    return `${overdue} day${overdue === 1 ? "" : "s"} overdue`;
  }
  if (days === 0) return "Due today";
  return `${days} day${days === 1 ? "" : "s"} remaining`;
}
