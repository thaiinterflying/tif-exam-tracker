import { expect, test } from "@playwright/test";

test.describe("negative behaviour", () => {
  test.use({ storageState: "e2e/.auth/staff.json" });

  test("rejects an invalid result submission without a slip", async ({ page }) => {
    await page.goto("/results/new");
    await expect(page.getByRole("heading", { name: "Submit result" })).toBeVisible();

    const submit = page.getByRole("button", { name: "Save result" });
    const empty = page.getByText("No active students exist yet.");
    await expect(submit.or(empty)).toBeVisible();
    if (await submit.isVisible()) await expect(submit).toBeDisabled();
  });

  test("keeps the profile password form accessible", async ({ page }) => {
    await page.goto("/settings/profile");
    await expect(page.getByRole("heading", { name: "My profile" })).toBeVisible();
    await expect(page.getByLabel("Current password")).toBeVisible();
    await expect(page.getByLabel("New password", { exact: true })).toBeVisible();
    await expect(page.getByText("At least 12 characters.")).toBeVisible();
  });
});

test.describe("anonymous negative", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("does not reveal whether an email exists", async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByLabel("Email").fill("nobody@tif.ac.th");
    await page.getByLabel("Password", { exact: true }).fill("this-password-is-wrong");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("Email or password is incorrect.").first()).toBeVisible();
  });
});
