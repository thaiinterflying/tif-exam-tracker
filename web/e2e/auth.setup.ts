import { mkdir } from "node:fs/promises";
import { config } from "dotenv";
import { expect, test as setup } from "@playwright/test";

config({ path: ".env.local" });
config();

const password = process.env.SEED_ADMIN_PASSWORD;
const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "sirirumppa.ara@tif.ac.th";
const staffEmail = "keerthan.kar@tif.ac.th";

if (!password) {
  throw new Error("SEED_ADMIN_PASSWORD must be set to run the Playwright setup.");
}

async function signIn(page: import("@playwright/test").Page, email: string): Promise<void> {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

setup("authenticate as staff", async ({ page }) => {
  await mkdir("e2e/.auth", { recursive: true });
  await signIn(page, staffEmail);
  await page.context().storageState({ path: "e2e/.auth/staff.json" });
});

setup("authenticate as administrator", async ({ page }) => {
  await mkdir("e2e/.auth", { recursive: true });
  await signIn(page, adminEmail);
  await page.context().storageState({ path: "e2e/.auth/admin.json" });
});
