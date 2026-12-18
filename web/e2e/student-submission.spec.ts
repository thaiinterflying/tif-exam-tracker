import { config } from "dotenv";
import { expect, test, type Browser } from "@playwright/test";

config({ path: ".env.local" });
config();

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

const TEMP_PASSWORD = "Temp-Submit-Pass-123";
const NEW_PASSWORD = "Student-New-Pass-456";

async function contextWithState(browser: Browser, state: string) {
  const context = await browser.newContext({
    storageState: state,
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000",
    locale: "en-GB",
    timezoneId: "Asia/Bangkok",
  });
  return { context, page: await context.newPage() };
}

test.describe.serial("student self-submission flow", () => {
  let studentNumber = "";
  let studentEmail = "";
  const studentName = "Self Submission Student";

  test("administrator enables self-submission and creates the student login", async ({
    browser,
  }) => {
    const { context, page } = await contextWithState(browser, "e2e/.auth/admin.json");
    studentNumber = `S-${Date.now().toString().slice(-8)}`;
    studentEmail = `${studentNumber.toLowerCase()}@example.com`;

    await page.goto("/settings/accounts");
    await expect(page.getByRole("heading", { name: "Student portal" })).toBeVisible();

    const enableSignIn = page.getByRole("button", { name: "Enable student sign-in" });
    if ((await enableSignIn.count()) > 0) {
      await enableSignIn.click();
      await expect(page.getByText("Student sign-in is now enabled.")).toBeVisible();
    }

    const enableSubmission = page.getByRole("button", { name: "Enable self-submission" });
    if ((await enableSubmission.count()) > 0) {
      await enableSubmission.click();
      await expect(page.getByText("Student self-submission is now enabled.")).toBeVisible();
    }

    await page.goto("/students/new");
    await page.locator("form[data-hydrated='true']").waitFor();
    await page.getByLabel("Student number").fill(studentNumber);
    await page.getByLabel("Full name").fill(studentName);
    await page.getByLabel("Email").fill(studentEmail);
    await page.getByLabel("Course").selectOption("CPL Modular");
    await page.getByLabel(/CPL\(A\)/).check();
    await page.getByLabel(/PPL\(A\)/).check();
    await page.getByRole("button", { name: "Create student profile" }).click();
    await expect(page).toHaveURL(new RegExp(`/students/${studentNumber}`));

    await page.locator("[data-hydrated='true']").first().waitFor();
    await page.getByRole("button", { name: "Create portal account" }).click();
    await page.getByLabel("Temporary password", { exact: true }).fill(TEMP_PASSWORD);
    await page.getByLabel("Confirm temporary password").fill(TEMP_PASSWORD);
    await page.getByRole("dialog").getByRole("button", { name: "Create portal account" }).click();

    await expect(page.getByText("Portal account created")).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: "Done" }).click();
    await expect(page.getByRole("button", { name: "Reset password" })).toBeVisible();

    await page.goto(`/settings/accounts?q=${encodeURIComponent(studentEmail)}`);
    const accountRow = page.getByRole("row").filter({ hasText: studentEmail });
    await expect(accountRow.getByText("Student", { exact: true })).toBeVisible();
    await expect(accountRow.getByRole("button", { name: /reset password/i })).toBeVisible();
    await expect(accountRow.getByRole("button", { name: /change role/i })).toHaveCount(0);

    await context.close();
  });

  test("student signs in, changes the temporary password and submits a result", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000",
      locale: "en-GB",
      timezoneId: "Asia/Bangkok",
      storageState: { cookies: [], origins: [] },
    });
    const page = await context.newPage();

    await page.goto("/sign-in?student=1");
    await page.getByLabel("Email").fill(studentEmail);
    await page.getByLabel("Password", { exact: true }).fill(TEMP_PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL(/\/settings\/profile\?force=1/);
    await expect(page.getByRole("navigation", { name: "Main navigation" })).toHaveCount(0);
    await page.goto("/my/progress");
    await expect(page).toHaveURL(/\/settings\/profile\?force=1/);
    await page.getByLabel("Current password").fill(TEMP_PASSWORD);
    await page.getByLabel("New password", { exact: true }).fill(NEW_PASSWORD);
    await page.getByLabel("Confirm new password").fill(NEW_PASSWORD);
    const changed = page.waitForResponse(
      (response) => response.request().method() === "POST" && response.status() === 200,
      { timeout: 20_000 },
    );
    await page.getByRole("button", { name: "Change password" }).click();
    await changed;

    await page.goto("/my/progress");
    await expect(page).toHaveURL(/\/my\/progress/);
    await expect(page.getByRole("link", { name: "Submit result" })).toBeVisible();
    await page.getByRole("link", { name: "Submit result" }).click();
    await expect(page).toHaveURL(/\/my\/results\/new/);
    await expect(page.getByRole("heading", { name: "Submit my result" })).toBeVisible();

    await page.locator("#category").selectOption("CPL(A)");
    await page.locator("#subject").selectOption({ index: 1 });
    await page.locator("#attemptNo").fill("1");
    await page.locator("#result").selectOption("pass");
    await page.locator("#score").fill("81.5");
    await page.locator("#studentNote").fill("Submitted for the self-service flow test.");

    await page.locator("#slip").setInputFiles({
      name: "student-result-slip.png",
      mimeType: "image/png",
      buffer: PNG,
    });
    await expect(page.locator("#slip-status")).toContainText("uploaded", { timeout: 20_000 });

    await page.getByRole("button", { name: "Submit for verification" }).click();
    await expect(page).toHaveURL(/\/my\/progress\?submitted=1/);
    await expect(page.getByText("Result submitted for verification.")).toBeVisible();
    await expect(page.getByText("Awaiting verification").first()).toBeVisible();

    await context.close();
  });

  test("student corrects and replaces the attachment on a returned result", async ({ browser }) => {
    const staff = await contextWithState(browser, "e2e/.auth/staff.json");
    await staff.page.goto(`/records?q=${studentNumber}`);
    await staff.page.getByRole("link", { name: "Open", exact: true }).click();
    await expect(staff.page).toHaveURL(/\/verification\/[a-f0-9-]{36}$/);
    const verificationPath = new URL(staff.page.url()).pathname;
    await staff.page
      .getByLabel("Reason for return")
      .fill("Please correct the exam details and attachment.");
    await staff.page.getByRole("button", { name: "Return for correction" }).click();
    await expect(staff.page.getByText("Returned", { exact: true }).first()).toBeVisible();

    const context = await browser.newContext({
      baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000",
      storageState: { cookies: [], origins: [] },
    });
    const page = await context.newPage();
    await page.goto("/student/sign-in");
    await page.getByLabel("Email").fill(studentEmail);
    await page.getByLabel("Password", { exact: true }).fill(NEW_PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/my\/progress/);
    await page.getByRole("link", { name: "Correct returned result" }).click();
    await expect(page.getByRole("heading", { name: "Correct and resubmit" })).toBeVisible();
    await expect(page.getByText("Please correct the exam details and attachment.")).toBeVisible();
    await page.getByLabel("Corrected exam type").selectOption("PPL(A)");
    await page.getByLabel("Corrected subject").selectOption({ index: 2 });
    await page.getByLabel("Corrected attempt number").fill("2");
    await page
      .getByLabel(/Replace Result Slip/)
      .setInputFiles({ name: "student-corrected-slip.png", mimeType: "image/png", buffer: PNG });
    await expect(page.getByText("student-corrected-slip.png uploaded")).toBeVisible({
      timeout: 20_000,
    });
    await page.getByRole("button", { name: "Resubmit for verification" }).click();
    await expect(page).toHaveURL(/\/my\/progress\?resubmitted=1/);
    await expect(
      page.getByText("Corrected result submitted for verification.", { exact: false }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Correct returned result" })).toHaveCount(0);

    await staff.page.goto(verificationPath);
    await expect(staff.page.getByRole("heading", { level: 1 })).toContainText("PPL(A)");
    await expect(staff.page.getByRole("navigation", { name: "Breadcrumb" })).toContainText(
      `${studentNumber} · Attempt 2`,
    );
    await expect(staff.page.getByText("student-corrected-slip.png", { exact: true })).toBeVisible();
    await expect(
      staff.page.getByText("Awaiting verification", { exact: true }).first(),
    ).toBeVisible();
    await context.close();
    await staff.context.close();
  });

  test("each sign-in page rejects the other role", async ({ browser }) => {
    const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";
    const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "sirirumppa.ara@tif.ac.th";
    const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "";

    const studentOnStaff = await browser.newContext({
      baseURL,
      storageState: { cookies: [], origins: [] },
    });
    const staffPage = await studentOnStaff.newPage();
    await staffPage.goto("/sign-in");
    await staffPage.getByLabel("Email").fill(studentEmail);
    await staffPage.getByLabel("Password", { exact: true }).fill(NEW_PASSWORD);
    await staffPage.getByRole("button", { name: "Sign in" }).click();
    await expect(
      staffPage.getByText(
        "This page is for staff and administrators. Use the student sign-in page.",
      ),
    ).toBeVisible();
    await studentOnStaff.close();

    const staffOnStudent = await browser.newContext({
      baseURL,
      storageState: { cookies: [], origins: [] },
    });
    const studentPage = await staffOnStudent.newPage();
    await studentPage.goto("/student/sign-in");
    await studentPage.getByLabel("Email").fill(adminEmail);
    await studentPage.getByLabel("Password", { exact: true }).fill(adminPassword);
    await studentPage.getByRole("button", { name: "Sign in" }).click();
    await expect(
      studentPage.getByText("This page is for students. Use the staff sign-in page."),
    ).toBeVisible();
    await staffOnStudent.close();
  });

  test("flag off blocks the page and the upload URL", async ({ browser }) => {
    const admin = await contextWithState(browser, "e2e/.auth/admin.json");
    await admin.page.goto("/settings/accounts");
    await admin.page.getByRole("heading", { name: "Student self-submission" }).waitFor();
    const disable = admin.page.getByRole("button", { name: "Disable self-submission" });
    if ((await disable.count()) > 0) {
      await disable.click();
      await expect(admin.page.getByText("Student self-submission is now disabled.")).toBeVisible();
    }
    await admin.context.close();

    const studentContext = await browser.newContext({
      baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000",
      locale: "en-GB",
      timezoneId: "Asia/Bangkok",
      storageState: { cookies: [], origins: [] },
    });
    const studentPage = await studentContext.newPage();
    await studentPage.goto("/sign-in?student=1");
    await studentPage.getByLabel("Email").fill(studentEmail);
    await studentPage.getByLabel("Password", { exact: true }).fill(NEW_PASSWORD);
    await studentPage.getByRole("button", { name: "Sign in" }).click();
    await studentPage.waitForURL(/\/my\/progress/);

    // The segment renders the 404 screen; because the authenticated shell streams, the
    // browser may receive HTTP 200 with the not-found UI rather than a 404 status.
    await studentPage.goto("/my/results/new");
    await expect(studentPage.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await expect(studentPage.getByRole("link", { name: "Submit my result" })).toHaveCount(0);

    const upload = await studentContext.request.post("/api/slips/upload-url");
    expect(upload.status()).toBe(403);

    await studentContext.close();

    const restore = await contextWithState(browser, "e2e/.auth/admin.json");
    await restore.page.goto("/settings/accounts");
    await restore.page.getByRole("heading", { name: "Student self-submission" }).waitFor();
    const enable = restore.page.getByRole("button", { name: "Enable self-submission" });
    if ((await enable.count()) > 0) {
      await enable.click();
      await expect(restore.page.getByText("Student self-submission is now enabled.")).toBeVisible();
    }
    await restore.context.close();
  });

  test("administrator approves the corrected submission and progress becomes verified", async ({
    browser,
  }) => {
    const { context, page } = await contextWithState(browser, "e2e/.auth/admin.json");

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

    await context.close();
  });
});
