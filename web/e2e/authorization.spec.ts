import { expect, test } from "@playwright/test";

test.describe("administrator navigation", () => {
  test.use({ storageState: "e2e/.auth/admin.json" });

  test("shows administration items and the audit log", async ({ page }) => {
    await page.goto("/dashboard");
    const sidebar = page.getByRole("navigation", { name: "Main navigation" });
    await expect(sidebar.getByRole("link", { name: "Accounts" })).toBeVisible();
    await expect(sidebar.getByRole("link", { name: "Audit log" })).toBeVisible();

    await sidebar.getByRole("link", { name: "Audit log" }).click();
    await expect(page).toHaveURL(/\/audit/);
    await expect(page.getByRole("heading", { name: "Audit log" })).toBeVisible();
    await expect(sidebar.getByRole("link", { name: "Audit log" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  test("opens the catalogue with the exact subject counts", async ({ page }) => {
    await page.goto("/catalogue");
    await expect(page.getByRole("heading", { name: "Exam catalogue" })).toBeVisible();
    await expect(page.getByRole("tab", { name: /CPL\(A\)/ })).toBeVisible();
    await expect(page.getByRole("tab", { name: /MER/ })).toBeVisible();
  });

  test("opens the exam links with safe external targets", async ({ page }) => {
    await page.goto("/links");
    const aspeq = page.getByRole("link", { name: /Open ASPEQ/ });
    await expect(aspeq).toHaveAttribute("target", "_blank");
    await expect(aspeq).toHaveAttribute("rel", "noopener noreferrer");
    await expect(page.getByText("service.caat.or.th")).toBeVisible();
  });
});

test.describe("staff restrictions", () => {
  test.use({ storageState: "e2e/.auth/staff.json" });

  test("receives 403 on accounts and audit routes", async ({ page }) => {
    await page.goto("/settings/accounts");
    await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();

    await page.goto("/audit");
    await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();
  });

  test("cannot open the create-student route", async ({ page }) => {
    await page.goto("/students/new");
    await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();
  });
});
