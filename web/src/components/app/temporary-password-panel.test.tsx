// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TemporaryPasswordPanel } from "./temporary-password-panel";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function stubClipboard(writeText: (value: string) => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
}

describe("TemporaryPasswordPanel", () => {
  it("shows the issued password and copies it", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubClipboard(writeText);
    render(<TemporaryPasswordPanel title="Account created" password="Temp-Pass-123" />);

    expect(screen.getByText("Temp-Pass-123")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));

    await waitFor(() => expect(writeText).toHaveBeenCalledWith("Temp-Pass-123"));
    await waitFor(() => expect(screen.getByRole("button", { name: "Copied" })).toBeTruthy());
  });

  it("explains when the clipboard is unavailable", async () => {
    stubClipboard(vi.fn().mockRejectedValue(new Error("blocked")));
    render(<TemporaryPasswordPanel title="Account created" password="Temp-Pass-123" />);

    fireEvent.click(screen.getByRole("button", { name: "Copy" }));

    await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
  });
});
