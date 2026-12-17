// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { PasswordInput } from "./password-input";

afterEach(cleanup);

describe("PasswordInput", () => {
  it("starts masked and exposes a show control", () => {
    const { container } = render(<PasswordInput id="password" name="password" />);
    const input = container.querySelector("input");

    expect(input?.type).toBe("password");
    expect(screen.getByRole("button", { name: "Show password" }).getAttribute("aria-pressed")).toBe(
      "false",
    );
  });

  it("reveals and re-masks the value", () => {
    const { container } = render(<PasswordInput id="password" name="password" />);
    const input = container.querySelector("input");
    const toggle = screen.getByRole("button", { name: "Show password" });

    fireEvent.click(toggle);
    expect(input?.type).toBe("text");
    expect(toggle.getAttribute("aria-label")).toBe("Hide password");
    expect(toggle.getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(toggle);
    expect(input?.type).toBe("password");
    expect(toggle.getAttribute("aria-label")).toBe("Show password");
  });

  it("reveals the value when the reveal signal changes", () => {
    const { container, rerender } = render(
      <PasswordInput id="password" name="password" revealSignal={0} />,
    );
    const input = container.querySelector("input");

    expect(input?.type).toBe("password");
    rerender(<PasswordInput id="password" name="password" revealSignal={1} />);
    expect(input?.type).toBe("text");
    expect(screen.getByRole("button", { name: "Hide password" })).toBeDefined();
  });

  it("stays masked when mounted with an existing reveal signal", () => {
    const { container } = render(
      <PasswordInput id="password" name="password" revealSignal={3} />,
    );

    expect(container.querySelector("input")?.type).toBe("password");
  });

  it("keeps the name and id used by the surrounding form and label", () => {
    render(
      <>
        <label htmlFor="currentPassword">Current password</label>
        <PasswordInput id="currentPassword" name="currentPassword" />
      </>,
    );

    const input = screen.getByLabelText("Current password");
    expect(input.getAttribute("name")).toBe("currentPassword");
  });
});
