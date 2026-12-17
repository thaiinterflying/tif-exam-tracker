import { describe, expect, it } from "vitest";

import { buildCsv, escapeCsvCell } from "./csv";

describe("escapeCsvCell (BR-025)", () => {
  it("quotes every cell and doubles embedded quotes", () => {
    expect(escapeCsvCell("plain")).toBe('"plain"');
    expect(escapeCsvCell('He said "pass"')).toBe('"He said ""pass"""');
  });

  it("renders null and undefined as an empty quoted cell", () => {
    expect(escapeCsvCell(null)).toBe('""');
    expect(escapeCsvCell(undefined)).toBe('""');
  });

  it("prefixes formula-leading values with an apostrophe", () => {
    expect(escapeCsvCell("=SUM(A1)")).toBe(`"'=SUM(A1)"`);
    expect(escapeCsvCell("+66")).toBe(`"'+66"`);
    expect(escapeCsvCell("-5")).toBe(`"'-5"`);
    expect(escapeCsvCell("@user")).toBe(`"'@user"`);
    expect(escapeCsvCell("  =1+1")).toBe(`"'  =1+1"`);
  });

  it("does not prefix an ordinary negative-looking sentence", () => {
    expect(escapeCsvCell("2 - 1")).toBe(`"2 - 1"`);
  });
});

describe("buildCsv", () => {
  it("starts with a BOM and ends with CRLF", () => {
    const csv = buildCsv([["A", "B"], ["1", "2"]]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toBe('\uFEFF"A","B"\r\n"1","2"\r\n');
  });

  it("produces a BOM-only document for no rows", () => {
    expect(buildCsv([])).toBe("\uFEFF");
  });
});
