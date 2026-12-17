import { expect, test } from "@playwright/test";

/**
 * Regression guard for the nonce-based CSP. A prerendered page keeps build-time script
 * tags without a nonce, and `script-src 'strict-dynamic'` then blocks every chunk, so
 * React never hydrates. These routes must stay dynamically rendered.
 */
test.describe("nonce-based CSP on public utility pages", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  for (const path of ["/forbidden", "/design"]) {
    test(`hydrates ${path} without Content Security Policy violations`, async ({ page }) => {
      const violations: string[] = [];
      const pageErrors: string[] = [];

      page.on("console", (message) => {
        if (message.type() === "error" && message.text().includes("Content Security Policy")) {
          violations.push(message.text());
        }
      });
      page.on("pageerror", (error) => pageErrors.push(error.message));

      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

      // `window.next` is installed by the client bootstrap. It stays undefined when the
      // CSP blocks the webpack runtime and app chunks.
      await expect
        .poll(() =>
          page.evaluate(() => typeof (window as unknown as { next?: unknown }).next),
        )
        .toBe("object");

      if (path === "/design") {
        await page.getByRole("button", { name: "Open dialog" }).click();
        await expect(page.getByRole("dialog")).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(page.getByRole("dialog")).toBeHidden();
      }

      expect(violations).toEqual([]);
      expect(pageErrors).toEqual([]);
    });
  }
});
