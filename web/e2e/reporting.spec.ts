import { expect, test } from "@playwright/test";

test.describe("report exports", () => {
  test.use({ storageState: "e2e/.auth/staff.json" });

  test("streams the monthly CSV with a BOM and the fixed header", async ({ page }) => {
    const response = await page.request.get("/api/reports/monthly");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("text/csv");
    expect(response.headers()["content-disposition"]).toContain("attachment");

    const body = await response.text();
    expect(body.charCodeAt(0)).toBe(0xfeff);
    expect(body).toContain('"Report period","Student ID","Student name"');
    expect(body).toContain('"Catalogue version"');
  });

  test("rejects an invalid month filter", async ({ page }) => {
    const response = await page.request.get("/api/reports/monthly?month=2026-13");
    expect(response.status()).toBe(400);
  });

  test("streams the compliance CSV", async ({ page }) => {
    const response = await page.request.get("/api/reports/compliance?state=all");
    expect(response.status()).toBe(200);
    const body = await response.text();
    expect(body.charCodeAt(0)).toBe(0xfeff);
    expect(body).toContain('"Student ID","Student name","Registered course"');
  });
});

test.describe("report exports without a session", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("returns 401", async ({ page }) => {
    const response = await page.request.get("/api/reports/monthly");
    expect(response.status()).toBe(401);
  });
});
