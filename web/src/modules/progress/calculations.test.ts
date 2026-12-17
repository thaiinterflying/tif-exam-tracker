import { describe, expect, it } from "vitest";

import {
  classifyWindow,
  computeCategoryProgress,
  describeRemaining,
  progressPercent,
} from "./calculations";

const base = {
  categoryCode: "CPL(A)",
  totalSubjects: 13,
  verifiedPasses: 3,
  verifiedPassesInWindow: 3,
  firstExamDate: "2026-10-20",
  deadline: "2028-04-30",
  today: "2026-11-07",
};

describe("progressPercent (BR-003)", () => {
  it("rounds to a whole percentage", () => {
    expect(progressPercent(3, 13)).toBe(23);
    expect(progressPercent(13, 13)).toBe(100);
  });

  it("guards a zero denominator", () => {
    expect(progressPercent(0, 0)).toBe(0);
  });
});

describe("classifyWindow (BR-006)", () => {
  it("returns not started without a first attempt", () => {
    expect(
      classifyWindow({
        ...base,
        firstExamDate: null,
        deadline: null,
        verifiedPassesInWindow: 0,
      }),
    ).toBe("not_started");
  });

  it("returns MER pending regardless of dates", () => {
    expect(classifyWindow({ ...base, categoryCode: "MER" })).toBe("mer_pending");
  });

  it("returns completed when every subject has an in-window verified pass", () => {
    expect(classifyWindow({ ...base, verifiedPassesInWindow: 13 })).toBe(
      "completed_within_window",
    );
  });

  it("returns overdue after the deadline", () => {
    expect(classifyWindow({ ...base, today: "2028-05-01" })).toBe("overdue");
  });

  it("treats 90 days remaining as approaching", () => {
    expect(classifyWindow({ ...base, today: "2028-01-31" })).toBe("deadline_approaching");
    expect(classifyWindow({ ...base, today: "2028-01-30" })).toBe("in_progress");
  });

  it("treats the deadline day as approaching, not overdue", () => {
    expect(classifyWindow({ ...base, today: "2028-04-30" })).toBe("deadline_approaching");
  });
});

describe("computeCategoryProgress", () => {
  it("combines the ratio, days and status", () => {
    const progress = computeCategoryProgress(base);
    expect(progress.percent).toBe(23);
    expect(progress.daysRemaining).toBe(540);
    expect(progress.windowStatus).toBe("in_progress");
    expect(progress.isComplete).toBe(false);
  });

  it("does not assert completion for MER", () => {
    const progress = computeCategoryProgress({
      ...base,
      categoryCode: "MER",
      totalSubjects: 1,
      verifiedPasses: 1,
      verifiedPassesInWindow: 1,
    });
    expect(progress.isComplete).toBe(false);
    expect(progress.windowStatus).toBe("mer_pending");
  });
});

describe("describeRemaining", () => {
  it("describes remaining and overdue days", () => {
    expect(describeRemaining(1)).toBe("1 day remaining");
    expect(describeRemaining(12)).toBe("12 days remaining");
    expect(describeRemaining(0)).toBe("Due today");
    expect(describeRemaining(-1)).toBe("1 day overdue");
    expect(describeRemaining(null)).toBe("Not applicable");
  });
});
