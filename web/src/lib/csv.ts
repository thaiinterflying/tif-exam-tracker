/** BR-025: every cell is quoted; formula-leading cells are prefixed with an apostrophe. */
export function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const guarded = /^[\s]*[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${guarded.replace(/"/g, '""')}"`;
}

/** BR-025/BR-026: UTF-8 BOM and CRLF line endings. */
export function buildCsv(rows: readonly (readonly unknown[])[]): string {
  const body = rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
  return `\uFEFF${body}${body.length > 0 ? "\r\n" : ""}`;
}
