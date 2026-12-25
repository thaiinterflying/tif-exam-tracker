import { describe, expect, it } from "vitest";

import { isAllowedSlipMime, sanitiseFilename } from "./constants";

describe("result slip constants", () => {
  it("allows only approved MIME types", () => {
    expect(isAllowedSlipMime("application/pdf")).toBe(true);
    expect(isAllowedSlipMime("image/png")).toBe(true);
    expect(isAllowedSlipMime("image/jpeg")).toBe(true);
    expect(isAllowedSlipMime("image/webp")).toBe(true);
    expect(isAllowedSlipMime("image/gif")).toBe(true);
    expect(isAllowedSlipMime("image/svg+xml")).toBe(false);
    expect(isAllowedSlipMime("text/html")).toBe(false);
  });

  it("sanitises uploaded filenames", () => {
    expect(sanitiseFilename("../../slip<1>.pdf")).toBe("slip_1_.pdf");
    expect(sanitiseFilename("C:\\temp\\my   slip.png")).toBe("my slip.png");
  });
});
