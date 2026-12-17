import { describe, expect, it } from "vitest";

import { cn } from "./utils";

describe("cn", () => {
  it("merges conditional and conflicting classes", () => {
    expect(cn("px-2", false && "hidden", "px-4")).toBe("px-4");
  });

  it("keeps unrelated classes", () => {
    expect(cn("rounded-md", "font-semibold")).toBe("rounded-md font-semibold");
  });
});
