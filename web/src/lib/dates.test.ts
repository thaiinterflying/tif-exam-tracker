import { describe, expect, it } from "vitest";

import {
  completionDeadline,
  daysRemaining,
  formatDateDisplay,
  formatMonthDisplay,
  formatTimestampBangkok,
  isValidDateOnly,
  isValidMonthKey,
  monthKeyOf,
  monthStart,
  todayInBangkok,
  windowMonths,
} from "./dates";

describe("completionDeadline (BR-004)", () => {
  it.each([
    ["2026-10-20", "2028-04-30"],
    ["2026-01-31", "2027-07-31"],
    ["2026-12-01", "2028-06-30"],
    ["2027-08-15", "2029-02-28"],
    ["2027-11-30", "2029-05-31"],
  ])("maps %s to %s", (first, expected) => {
    expect(completionDeadline(first)).toBe(expected);
  });
});

describe("date-only validation", () => {
  it("accepts real dates", () => {
    expect(isValidDateOnly("2028-02-29")).toBe(true);
  });

  it("rejects impossible dates and malformed strings", () => {
    expect(isValidDateOnly("2027-02-29")).toBe(false);
    expect(isValidDateOnly("2026-13-01")).toBe(false);
    expect(isValidDateOnly("2026-1-1")).toBe(false);
    expect(isValidDateOnly("not-a-date")).toBe(false);
  });
});

describe("daysRemaining", () => {
  it("counts whole days", () => {
    expect(daysRemaining("2028-04-30", "2028-04-30")).toBe(0);
    expect(daysRemaining("2028-04-30", "2028-05-12")).toBe(-12);
    expect(daysRemaining("2028-04-30", "2028-04-01")).toBe(29);
  });
});

describe("display formatting", () => {
  it("formats a date-only value as dd MMM yyyy", () => {
    expect(formatDateDisplay("2028-04-30")).toBe("30 Apr 2028");
  });

  it("returns a placeholder for missing values", () => {
    expect(formatDateDisplay(null)).toBe("Not recorded");
  });

  it("formats timestamps in Bangkok", () => {
    expect(formatTimestampBangkok("2026-11-07T07:32:00.000Z")).toBe("07 Nov 2026, 14:32");
  });

  it("formats month keys", () => {
    expect(formatMonthDisplay("2026-10")).toBe("October 2026");
  });
});

describe("month helpers", () => {
  it("validates month keys", () => {
    expect(isValidMonthKey("2026-01")).toBe(true);
    expect(isValidMonthKey("2026-12")).toBe(true);
    expect(isValidMonthKey("2026-13")).toBe(false);
    expect(isValidMonthKey("2026-00")).toBe(false);
    expect(isValidMonthKey("2026-1")).toBe(false);
  });
  it("derives the month key and start", () => {
    expect(monthKeyOf("2026-10-20")).toBe("2026-10");
    expect(monthStart("2026-10", 0)).toBe("2026-10-01");
    expect(monthStart("2026-11", 0)).toBe("2026-11-01");
  });

  it("builds a 19-month window", () => {
    const months = windowMonths("2026-10-20");
    expect(months).toHaveLength(19);
    expect(months[0]).toBe("2026-10");
    expect(months[18]).toBe("2028-04");
  });
});

describe("todayInBangkok", () => {
  it("uses the Bangkok calendar date", () => {
    expect(todayInBangkok(new Date("2026-11-07T18:30:00.000Z"))).toBe("2026-11-08");
    expect(todayInBangkok(new Date("2026-11-07T16:59:00.000Z"))).toBe("2026-11-07");
  });
});
