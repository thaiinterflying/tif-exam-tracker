import { expect, test } from "@playwright/test";

function uniqueNumber(): string {
  return `S-${Date.now().toString().slice(-8)}`;
}

test.describe("student registry as administrator", () => {
  test.use({ storageState: "e2e/.auth/admin.json" });

  test("creates a student and opens the new profile", async ({ page }) => {
    const number = uniqueNumber();

    await page.goto("/students/new");
    await page.locator("form[data-hydrated='true']").waitFor();
    await page.getByLabel("Student number").fill(number);
    await page.getByLabel("Full name").fill("Playwright Student");
    await page.getByLabel("Email").fill(`${number.toLowerCase()}@example.com`);
    await page.getByLabel("Course").selectOption("CPL Modular");
    await page.getByLabel(/CPL\(A\)/).check();
    await page.getByRole("button", { name: "Create student profile" }).click();

    await expect(page).toHaveURL(new RegExp(`/students/${number}`));
    await expect(page.getByRole("heading", { level: 1, name: "Playwright Student" })).toBeVisible();
    await expect(page.getByText("Student profile created.")).toBeVisible();
    await expect(page.getByText("CPL(A)").first()).toBeVisible();
    await expect(page.getByText("0 / 13 · 0%")).toBeVisible();
  });

  test("rejects a duplicate student number with a field error", async ({ page }) => {
    const number = uniqueNumber();

    await page.goto("/students/new");
    await page.locator("form[data-hydrated='true']").waitFor();
    await page.getByLabel("Student number").fill(number);
    await page.getByLabel("Full name").fill("First Record");
    await page.getByLabel("Email").fill(`${number.toLowerCase()}@example.com`);
    await page.getByLabel("Course").selectOption("CPL Modular");
    await page.getByLabel(/CPL\(A\)/).check();
    await page.getByRole("button", { name: "Create student profile" }).click();
    await expect(page).toHaveURL(new RegExp(`/students/${number}`));

    await page.goto("/students/new");
    await page.locator("form[data-hydrated='true']").waitFor();
    await page.getByLabel("Student number").fill(number);
    await page.getByLabel("Full name").fill("Duplicate Record");
    await page.getByLabel("Email").fill(`other-${number.toLowerCase()}@example.com`);
    await page.getByLabel("Course").selectOption("CPL Modular");
    await page.getByLabel(/CPL\(A\)/).check();
    await page.getByRole("button", { name: "Create student profile" }).click();

    await expect(page.getByText("This student number is already in use.")).toBeVisible();
    await expect(page).toHaveURL(/\/students\/new/);
  });

  test("shows required-field and exam-type validation", async ({ page }) => {
    await page.goto("/students/new");
    await page.locator("form[data-hydrated='true']").waitFor();
    await page.getByRole("button", { name: "Create student profile" }).click();

    await expect(page.getByText("Enter the student's full name.")).toBeVisible();
    await expect(page.getByText("Assign at least one exam type.")).toBeVisible();
    await expect(page).toHaveURL(/\/students\/new/);
  });
});

test.describe("student registry as staff", () => {
  test.use({ storageState: "e2e/.auth/staff.json" });

  test("lists students, hides creation and searches by number", async ({ page }) => {
    await page.goto("/students");
    await expect(page.getByRole("heading", { level: 1, name: "Students" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Create student" })).toHaveCount(0);

    const number = uniqueNumber();
    await page.goto("/students/new");
    await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();

    await page.goto("/students");
    await page.getByLabel("Search").fill(number);
    await expect(page).toHaveURL(new RegExp(`q=${number}`));
    await expect(page.getByText("No students match these filters")).toBeVisible();
  });
});
