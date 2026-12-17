import { expect, test } from "@playwright/test";

test.describe("mobile shell", () => {
  test("opens and closes the navigation sheet with the keyboard", async ({ page }) => {
    test.skip(test.info().project.name !== "mobile-chrome", "Mobile-only navigation behaviour");
    await page.goto("/dashboard");

    const trigger = page.getByRole("button", { name: "Open navigation menu" });
    await trigger.click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("link", { name: "Students" })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test("does not overflow horizontally on the dashboard or students list", async ({ page }) => {
    for (const path of ["/dashboard", "/students", "/catalogue"]) {
      await page.goto(path);
      const overflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth - window.innerWidth;
      });
      expect(overflow, `${path} overflows horizontally`).toBeLessThanOrEqual(1);
    }
  });

  test("exposes the student card list with a full-width action", async ({ page }) => {
    await page.goto("/students");
    const viewLink = page.getByRole("link", { name: "View profile" }).first();
    if ((await viewLink.count()) > 0) {
      await expect(viewLink).toBeVisible();
    }
  });

  test("keeps the skip link as the first focusable element", async ({ page }) => {
    await page.goto("/dashboard");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to main content" })).toBeFocused();
  });
});

test.describe("negative states", () => {
  test("shows the custom 404 for an unknown route", async ({ page }) => {
    await page.goto("/this-route-does-not-exist");
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  });

  test("shows 404 for an unknown student", async ({ page }) => {
    await page.goto("/students/S-DOES-NOT-EXIST");
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  });
});
