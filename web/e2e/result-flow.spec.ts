import { expect, test, type Browser } from "@playwright/test";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

async function pageWithState(browser: Browser, state: string) {
  const context = await browser.newContext({
    storageState: state,
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000",
    locale: "en-GB",
    timezoneId: "Asia/Bangkok",
  });
  return { context, page: await context.newPage() };
}

test.describe.serial("result capture and verification flow", () => {
  let studentNumber = "";
  const studentName = "End To End Student";

  test("administrator creates the student", async ({ browser }) => {
    const { context, page } = await pageWithState(browser, "e2e/.auth/admin.json");
    studentNumber = `S-${Date.now().toString().slice(-8)}`;

    await page.goto("/students/new");
    await page.locator("form[data-hydrated='true']").waitFor();
    await page.getByLabel("Student number").fill(studentNumber);
    await page.getByLabel("Full name").fill(studentName);
    await page.getByLabel("Email").fill(`${studentNumber.toLowerCase()}@example.com`);
    await page.getByLabel("Course").selectOption("CPL Modular");
    await page.getByLabel(/CPL\(A\)/).check();
    await page.getByLabel(/PPL\(A\)/).check();
    await page.getByRole("button", { name: "Create student profile" }).click();

    await expect(page).toHaveURL(new RegExp(`/students/${studentNumber}`));
    await context.close();
  });

  test("staff submits a result with a real slip upload", async ({ browser }) => {
    const { context, page } = await pageWithState(browser, "e2e/.auth/staff.json");

    await page.goto("/results/new");
    await page.locator("form[data-hydrated='true']").waitFor();
    await page.locator("#student").selectOption(studentNumber);
    await expect(page.locator("#student")).toHaveValue(studentNumber);
    await expect(page.locator("#category")).toBeEnabled();
    await page.locator("#category").selectOption("CPL(A)");
    await expect(page.locator("#subject")).toBeEnabled();
    await page.locator("#subject").selectOption({ index: 1 });
    await page.locator("#attemptNo").fill("1");
    await page.locator("#score").fill("82.5");

    await page.locator("#slip").setInputFiles({
      name: "official-result-slip.png",
      mimeType: "image/png",
      buffer: PNG,
    });

    await expect(page.locator("#slip-status")).toContainText("uploaded", { timeout: 20_000 });
    await page.getByRole("button", { name: "Save result" }).click();

    await expect(page).toHaveURL(new RegExp(`/students/${studentNumber}\\?submitted=1`));
    await expect(page.getByText("Result submitted for verification.")).toBeVisible();
    await context.close();
  });

  test("staff corrects a returned result and replaces its slip without changing the URL", async ({
    browser,
  }) => {
    const { context, page } = await pageWithState(browser, "e2e/.auth/staff.json");
    await page.goto(`/records?q=${studentNumber}`);
    await page.getByRole("link", { name: "Open", exact: true }).click();
    const breadcrumb = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(breadcrumb).toContainText(`${studentNumber} · Attempt 1`);
    const originalPath = new URL(page.url()).pathname;
    await page
      .getByLabel("Reason for return")
      .fill("The exam type and subject do not match the slip.");
    await page.getByRole("button", { name: "Return for correction" }).click();
    await expect(page.getByRole("heading", { name: "Correct and resubmit" })).toBeVisible();

    await page.getByLabel("Corrected exam type").selectOption("PPL(A)");
    await page.getByLabel("Corrected subject").selectOption({ index: 2 });
    await page.getByLabel("Corrected attempt number").fill("2");
    await page
      .getByLabel("Correction note")
      .fill("Updated the exam identity and provided a replacement slip.");
    await page.getByLabel("Replace Result Slip").setInputFiles({
      name: "corrected-result-slip.png",
      mimeType: "image/png",
      buffer: PNG,
    });
    await expect(page.getByText("corrected-result-slip.png uploaded")).toBeVisible({
      timeout: 20_000,
    });
    await page.getByRole("button", { name: "Resubmit for verification" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("PPL(A)");
    expect(new URL(page.url()).pathname).toBe(originalPath);
    await expect(breadcrumb).toContainText(`${studentNumber} · Attempt 2`);
    await expect(page.getByText("Awaiting verification", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("corrected-result-slip.png", { exact: true })).toBeVisible();
    await expect(page.getByText(/Previous: CPL\(A\).*Attempt 1/)).toBeVisible();
    await expect(page.getByRole("button", { name: /Open previous Result Slip/ })).toBeVisible();
    await context.close();
  });

  test("administrator approves it and progress becomes verified", async ({ browser }) => {
    const { context, page } = await pageWithState(browser, "e2e/.auth/admin.json");

    await page.goto(`/records?q=${studentNumber}`);
    await expect(page.getByRole("link", { name: "Open" }).first()).toBeVisible();
    await page.getByRole("link", { name: "Open" }).first().click();

    await expect(page.getByRole("heading", { level: 1 })).toContainText("PPL(A)");
    await page.getByLabel("The slip belongs to the recorded student").check();
    await page.getByLabel("The subject and exam date match the slip").check();
    await page.getByLabel("The recorded result matches the slip").check();
    await page.getByRole("button", { name: "Approve result" }).click();

    await expect(page.getByText("Decision recorded.")).toBeVisible();
    await expect(page.getByText("Verified", { exact: true }).first()).toBeVisible();

    await page.goto(`/students/${studentNumber}`);
    await expect(page.getByText("1 / 9 · 11%")).toBeVisible();
    await expect(page.getByText("Completed within window")).toHaveCount(0);
    await context.close();
  });
  test("administrator confirms a reason, audits the deletion and restores the verified result", async ({ browser }) => {
    const staff = await pageWithState(browser, "e2e/.auth/staff.json");
    await staff.page.goto(`/records?q=${studentNumber}`);
    await staff.page.getByRole("link", { name: "Open", exact: true }).click();
    await expect(staff.page).toHaveURL(/\/verification\/[a-f0-9-]{36}$/);
    const verificationPath = new URL(staff.page.url()).pathname;
    await expect(staff.page.getByRole("button", { name: "Delete submission" })).toHaveCount(0);
    const denied = await staff.page.goto("/deleted-submissions");
    expect(denied?.status()).toBe(403);
    await staff.context.close();

    const { context, page } = await pageWithState(browser, "e2e/.auth/admin.json");
    await page.goto(verificationPath);
    await page.getByRole("button", { name: "Delete submission" }).click();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.getByRole("button", { name: "Delete submission" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByLabel("Reason for deletion")).toHaveAttribute("required", "");
    await dialog.getByLabel("Reason for deletion").fill("Duplicate record found in the audit.");
    await dialog.getByRole("button", { name: "Confirm deletion" }).click();
    await expect(page).toHaveURL(/\/deleted-submissions\?deleted=1$/);
    const row = page.getByRole("row").filter({ hasText: studentNumber });
    await expect(row.getByText("Duplicate record found in the audit.")).toBeVisible();
    await expect(row.getByRole("button", { name: "Open result slip" })).toBeVisible();
    await row.getByRole("link", { name: "View audit trail" }).click();
    await expect(page.getByText("attempt.deleted", { exact: true })).toBeVisible();
    await page.goto(`/records?q=${studentNumber}`);
    await expect(page.getByRole("link", { name: "Open", exact: true })).toHaveCount(0);
    await page.goto("/deleted-submissions");
    await row.getByRole("button", { name: "Restore submission" }).click();
    await page.getByRole("button", { name: "Confirm restore" }).click();
    await expect(page.getByText("Submission restored.")).toBeVisible();
    await expect(page.getByText("Verified", { exact: true }).first()).toBeVisible();
    await context.close();
  });
});
