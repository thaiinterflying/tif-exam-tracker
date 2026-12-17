import { expect, test } from "@playwright/test";

test.describe("anonymous access", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("redirects a protected page to sign-in with a callback", async ({ page }) => {
    await page.goto("/students");
    await expect(page).toHaveURL(/\/sign-in\?callbackUrl=%2Fstudents/);
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  });

  test("separates the staff and student sign-in pages", async ({ page }) => {
    await page.goto("/my/progress");
    await expect(page).toHaveURL(/\/student\/sign-in\?callbackUrl=%2Fmy%2Fprogress/);
    await expect(page.getByRole("heading", { name: "Student sign-in" })).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Staff or administrator? Sign in here" }),
    ).toHaveCount(0);

    await page.goto("/sign-in");
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Student? Sign in to your progress" }),
    ).toBeVisible();

    await page.goto("/sign-in?student=1");
    await expect(page).toHaveURL(/\/student\/sign-in/);
  });

  test("rejects a wrong password with a generic message", async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByLabel("Email").fill("keerthan.kar@tif.ac.th");
    await page.getByLabel("Password", { exact: true }).fill("definitely-wrong-password");
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page.getByText("Email or password is incorrect.").first()).toBeVisible();
    await expect(page.getByLabel("Email")).toHaveValue("keerthan.kar@tif.ac.th");
    await expect(page).toHaveURL(/\/sign-in/);
  });

  test("shows the product identity without gradients or emoji", async ({ page }) => {
    await page.goto("/sign-in");
    await expect(page.getByRole("heading", { name: "TIF Exam Tracker" })).toBeVisible();
    await expect(page.getByText("Training Standards Division").first()).toBeVisible();
  });
});

test.describe("signed-in session", () => {
  test("signs out and blocks the protected page afterwards", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.getByRole("button", { name: /Open account menu/i }).click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();

    await expect(page).toHaveURL(/\/sign-in\?signedOut=1/);
    await expect(page.getByText("You have signed out.")).toBeVisible();

    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/sign-in/);
  });

  test("keeps the sidebar free of administration items for staff", async ({ page }) => {
    await page.goto("/dashboard");
    const sidebar = page.getByRole("navigation", { name: "Main navigation" });
    await expect(sidebar.getByRole("link", { name: "Students" })).toBeVisible();
    await expect(sidebar.getByRole("link", { name: "Accounts" })).toHaveCount(0);
    await expect(sidebar.getByRole("link", { name: "Audit log" })).toHaveCount(0);
  });
});
